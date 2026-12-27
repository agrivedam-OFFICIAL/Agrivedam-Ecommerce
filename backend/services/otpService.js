const OtpSession = require('../models/OtpSession');
const { getIsConnected } = require('../config/db');
const {
  extractIndianPhone10,
  isValidIndianMobile,
  maskIndianPhone,
  sendAutogenOtp,
  verifyAutogenOtp,
} = require('./smsService');

// Proposed application settings (overridable via backend .env)
function getOtpConfig() {
  const toInt = (val, fallback) => {
    const n = parseInt(val, 10);
    return Number.isFinite(n) && n > 0 ? n : fallback;
  };
  return {
    expirySeconds: toInt(process.env.OTP_EXPIRY_SECONDS, 300), // 5 minutes
    resendSeconds: toInt(process.env.OTP_RESEND_SECONDS, 30), // 30 seconds
    maxAttempts: toInt(process.env.OTP_MAX_ATTEMPTS, 5), // 5 wrong tries
    maxPerPhone15m: toInt(process.env.OTP_MAX_PER_PHONE_15M, 5), // 5 requests / 15 min
    maxPerIp15m: toInt(process.env.OTP_MAX_PER_IP_15M, 20), // 20 requests / 15 min
    blockSeconds: toInt(process.env.OTP_BLOCK_SECONDS, 900), // 15 min restriction
    dailySmsCap: toInt(process.env.OTP_DAILY_SMS_CAP, 1000), // daily spending guard
  };
}

// In-memory rate-limit, cooldown, daily-usage & offline session fallback stores
const phoneHistory = new Map(); // phone -> number[] (timestamps)
const ipHistory = new Map(); // ip -> number[] (timestamps)
const phoneBlockedUntil = new Map(); // phone -> timestamp
const ipBlockedUntil = new Map(); // ip -> timestamp
const lastSentAtMap = new Map(); // phone -> timestamp
const memSessions = new Map(); // phone -> { providerSessionId, attempts, maxAttempts, used, invalidated, expiresAt }

let dailyCounter = { dateKey: '', count: 0, warned80: false };

function pruneTimestamps(map, key, windowMs, now) {
  const list = (map.get(key) || []).filter((t) => now - t < windowMs);
  if (list.length === 0) map.delete(key);
  else map.set(key, list);
  return list;
}

function checkAndRecordDailyCap(cap) {
  const dateKey = new Date().toISOString().slice(0, 10);
  if (dailyCounter.dateKey !== dateKey) {
    dailyCounter = { dateKey, count: 0, warned80: false };
  }
  if (dailyCounter.count >= cap) {
    return { allowed: false };
  }
  dailyCounter.count += 1;
  if (!dailyCounter.warned80 && dailyCounter.count >= Math.floor(cap * 0.8)) {
    dailyCounter.warned80 = true;
    console.warn(`[OtpService] ALERT: Daily SMS OTP usage reached ${dailyCounter.count}/${cap} (80%+ threshold).`);
  }
  return { allowed: true };
}

function rollbackDailyCap() {
  if (dailyCounter.count > 0) dailyCounter.count -= 1;
}

function checkRateLimits(cleanPhone, ipAddress, cfg) {
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const ipKey = String(ipAddress || 'unknown').trim() || 'unknown';

  // Active temporary restriction check
  const pBlock = phoneBlockedUntil.get(cleanPhone) || 0;
  if (now < pBlock) {
    const mins = Math.max(1, Math.ceil((pBlock - now) / 60000));
    return {
      allowed: false,
      status: 429,
      retryAfterSeconds: Math.ceil((pBlock - now) / 1000),
      message: `Too many OTP requests for this mobile number. Please try again in ${mins} minute${mins > 1 ? 's' : ''}.`,
    };
  }

  const iBlock = ipBlockedUntil.get(ipKey) || 0;
  if (now < iBlock) {
    const mins = Math.max(1, Math.ceil((iBlock - now) / 60000));
    return {
      allowed: false,
      status: 429,
      retryAfterSeconds: Math.ceil((iBlock - now) / 1000),
      message: `Too many OTP requests from your network. Please try again in ${mins} minute${mins > 1 ? 's' : ''}.`,
    };
  }

  // Resend cooldown check
  const lastSent = lastSentAtMap.get(cleanPhone) || 0;
  const elapsedSec = Math.floor((now - lastSent) / 1000);
  if (lastSent > 0 && elapsedSec < cfg.resendSeconds) {
    const wait = cfg.resendSeconds - elapsedSec;
    return {
      allowed: false,
      status: 429,
      retryAfterSeconds: wait,
      message: `Please wait ${wait} second${wait > 1 ? 's' : ''} before requesting another OTP.`,
    };
  }

  // Per-phone 15m window
  const pList = pruneTimestamps(phoneHistory, cleanPhone, windowMs, now);
  if (pList.length >= cfg.maxPerPhone15m) {
    phoneBlockedUntil.set(cleanPhone, now + cfg.blockSeconds * 1000);
    return {
      allowed: false,
      status: 429,
      retryAfterSeconds: cfg.blockSeconds,
      message: 'Maximum OTP limit reached for this mobile number. Temporarily restricted for 15 minutes.',
    };
  }

  // Per-IP 15m window
  const iList = pruneTimestamps(ipHistory, ipKey, windowMs, now);
  if (iList.length >= cfg.maxPerIp15m) {
    ipBlockedUntil.set(ipKey, now + cfg.blockSeconds * 1000);
    return {
      allowed: false,
      status: 429,
      retryAfterSeconds: cfg.blockSeconds,
      message: 'Too many OTP requests from your network. Temporarily restricted for 15 minutes.',
    };
  }

  return { allowed: true };
}

function recordRequestAttempt(cleanPhone, ipAddress) {
  const now = Date.now();
  const ipKey = String(ipAddress || 'unknown').trim() || 'unknown';
  phoneHistory.set(cleanPhone, [...(phoneHistory.get(cleanPhone) || []), now]);
  ipHistory.set(ipKey, [...(ipHistory.get(ipKey) || []), now]);
  lastSentAtMap.set(cleanPhone, now);
}

async function invalidatePreviousSessions(cleanPhone) {
  memSessions.delete(cleanPhone);
  if (getIsConnected()) {
    try {
      await OtpSession.updateMany(
        { phone: cleanPhone, used: false, invalidated: false },
        { $set: { invalidated: true } }
      );
    } catch (err) {
      console.warn('[OtpService] Failed to invalidate previous Mongo OTP sessions:', err.message);
    }
  }
}

async function storeSession({ cleanPhone, providerSessionId, maxAttempts, expirySeconds, ipAddress }) {
  const expiresAt = new Date(Date.now() + expirySeconds * 1000);
  if (getIsConnected()) {
    try {
      await OtpSession.create({
        phone: cleanPhone,
        provider: '2factor',
        providerSessionId,
        attempts: 0,
        maxAttempts,
        used: false,
        invalidated: false,
        ipAddress: String(ipAddress || ''),
        expiresAt,
      });
      return;
    } catch (err) {
      console.warn('[OtpService] Mongo OTP store failed, using memory fallback:', err.message);
    }
  }
  memSessions.set(cleanPhone, {
    providerSessionId,
    attempts: 0,
    maxAttempts,
    used: false,
    invalidated: false,
    expiresAt: expiresAt.getTime(),
  });
}

async function requestOtp({ phone, ipAddress = '' }) {
  const cfg = getOtpConfig();
  const cleanPhone = extractIndianPhone10(phone);

  if (!isValidIndianMobile(cleanPhone)) {
    return {
      success: false,
      status: 400,
      message: 'Please enter a valid 10-digit Indian mobile number.',
    };
  }

  const limit = checkRateLimits(cleanPhone, ipAddress, cfg);
  if (!limit.allowed) {
    return {
      success: false,
      status: limit.status,
      retryAfterSeconds: limit.retryAfterSeconds,
      message: limit.message,
    };
  }

  const capCheck = checkAndRecordDailyCap(cfg.dailySmsCap);
  if (!capCheck.allowed) {
    return {
      success: false,
      status: 503,
      message: 'Daily SMS OTP limit reached. Please continue with Email or try again tomorrow.',
    };
  }

  // Record attempt timestamp right before dispatch to prevent burst races
  recordRequestAttempt(cleanPhone, ipAddress);

  // Invalidate any previously issued OTP before sending a fresh one
  await invalidatePreviousSessions(cleanPhone);

  const smsRes = await sendAutogenOtp(cleanPhone);
  if (!smsRes.success || !smsRes.sessionId) {
    rollbackDailyCap();
    return {
      success: false,
      status: smsRes.code === 'SMS_NOT_CONFIGURED' || smsRes.code === 'INSUFFICIENT_BALANCE' ? 503 : 502,
      message: smsRes.error || 'Could not send OTP right now. Please try again.',
    };
  }

  await storeSession({
    cleanPhone,
    providerSessionId: smsRes.sessionId,
    maxAttempts: cfg.maxAttempts,
    expirySeconds: cfg.expirySeconds,
    ipAddress,
  });

  const maskedPhone = maskIndianPhone(cleanPhone);
  return {
    success: true,
    status: 200,
    maskedPhone,
    maskedDestination: maskedPhone,
    resendInSeconds: cfg.resendSeconds,
    expiresInSeconds: cfg.expirySeconds,
    message: `We've sent a 6-digit SMS OTP to ${maskedPhone}.`,
  };
}

async function verifyOtp({ phone, otp }) {
  const cleanPhone = extractIndianPhone10(phone);
  const cleanOtp = String(otp || '').replace(/\D/g, '').trim();

  if (!isValidIndianMobile(cleanPhone)) {
    return { success: false, status: 400, message: 'Please enter a valid 10-digit Indian mobile number.' };
  }
  if (cleanOtp.length !== 6) {
    return { success: false, status: 400, message: 'Please enter the complete 6-digit OTP.' };
  }

  // Check MongoDB first when connected
  if (getIsConnected()) {
    try {
      const session = await OtpSession.findOne({
        phone: cleanPhone,
        used: false,
        invalidated: false,
      }).sort({ createdAt: -1 });

      if (session) {
        if (new Date() > new Date(session.expiresAt)) {
          session.invalidated = true;
          await session.save();
          return { success: false, status: 400, message: 'OTP has expired. Please request a new OTP.' };
        }
        if (session.attempts >= session.maxAttempts) {
          session.invalidated = true;
          await session.save();
          return {
            success: false,
            status: 429,
            message: 'Maximum verification attempts reached. Please request a new OTP.',
          };
        }

        // Increment attempts atomically before calling 2Factor to prevent concurrent brute-force
        session.attempts += 1;
        await session.save();

        const verifyRes = await verifyAutogenOtp(session.providerSessionId, cleanOtp);
        if (!verifyRes.success) {
          const remaining = Math.max(0, session.maxAttempts - session.attempts);
          if (verifyRes.expired || remaining === 0) {
            session.invalidated = true;
            await session.save();
          }
          return {
            success: false,
            status: remaining === 0 ? 429 : 400,
            attemptsRemaining: remaining,
            message: verifyRes.expired
              ? 'OTP has expired. Please request a new OTP.'
              : remaining === 0
              ? 'Too many incorrect attempts. Please request a new OTP.'
              : `Incorrect OTP. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
          };
        }

        // Mark single-use OTP session consumed atomically (replay rejected)
        const consumed = await OtpSession.findOneAndUpdate(
          { _id: session._id, used: false, invalidated: false },
          { $set: { used: true } },
          { new: true }
        );
        if (!consumed) {
          return { success: false, status: 400, message: 'This OTP has already been used. Please request a new OTP.' };
        }

        return { success: true, status: 200, phone: cleanPhone };
      }
    } catch (err) {
      console.warn('[OtpService] Mongo verify fallback to memory:', err.message);
    }
  }

  // Memory fallback (offline dev / JSON mode)
  const mem = memSessions.get(cleanPhone);
  if (!mem || mem.used || mem.invalidated) {
    return { success: false, status: 400, message: 'No active OTP found. Please request a new OTP.' };
  }
  if (Date.now() > mem.expiresAt) {
    mem.invalidated = true;
    memSessions.delete(cleanPhone);
    return { success: false, status: 400, message: 'OTP has expired. Please request a new OTP.' };
  }
  if (mem.attempts >= mem.maxAttempts) {
    mem.invalidated = true;
    memSessions.delete(cleanPhone);
    return { success: false, status: 429, message: 'Maximum verification attempts reached. Please request a new OTP.' };
  }

  mem.attempts += 1;
  const verifyRes = await verifyAutogenOtp(mem.providerSessionId, cleanOtp);
  if (!verifyRes.success) {
    const remaining = Math.max(0, mem.maxAttempts - mem.attempts);
    if (verifyRes.expired || remaining === 0) {
      mem.invalidated = true;
      memSessions.delete(cleanPhone);
    }
    return {
      success: false,
      status: remaining === 0 ? 429 : 400,
      attemptsRemaining: remaining,
      message: verifyRes.expired
        ? 'OTP has expired. Please request a new OTP.'
        : remaining === 0
        ? 'Too many incorrect attempts. Please request a new OTP.'
        : `Incorrect OTP. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
    };
  }

  mem.used = true;
  memSessions.delete(cleanPhone);
  return { success: true, status: 200, phone: cleanPhone };
}

module.exports = {
  getOtpConfig,
  requestOtp,
  verifyOtp,
  extractIndianPhone10,
  isValidIndianMobile,
  maskIndianPhone,
};
