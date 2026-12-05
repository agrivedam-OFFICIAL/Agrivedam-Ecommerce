const nodemailer = require('nodemailer');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

function getTransporter() {
  const user = process.env.EMAIL_USER || 'therahulsharma15@gmail.com';
  const pass = (process.env.EMAIL_PASS || '').replace(/\s+/g, '');
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user,
      pass,
    },
    connectionTimeout: 10000,
    greetingTimeout: 5000,
    socketTimeout: 15000,
  });
}

/**
 * Sends a password reset OTP email using Agrivedam branded template
 * @param {string} toEmail - Recipient email
 * @param {string} otp - 6-digit OTP string
 * @param {string} userName - Optional user name
 */
async function sendPasswordResetOtpEmail(toEmail, otp, userName = 'Valued Customer') {
  try {
    const sender = process.env.EMAIL_USER || 'therahulsharma15@gmail.com';
    const transporter = getTransporter();
    const mailOptions = {
      from: `"Agrivedam Pure Organic" <${sender}>`,
      to: toEmail,
      subject: `${otp} is your Agrivedam Password Reset OTP`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: 'Helvetica Neue', Arial, sans-serif; background-color: #fcfbf7; color: #232d1e; margin: 0; padding: 20px; }
            .container { max-width: 540px; margin: 0 auto; background: #ffffff; border-radius: 16px; border: 1px solid #e8e3d5; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.05); }
            .header { background: #1e3a1e; padding: 28px 24px; text-align: center; }
            .header h1 { margin: 0; color: #d4af37; font-size: 24px; letter-spacing: 2px; text-transform: uppercase; font-weight: 700; }
            .header p { margin: 4px 0 0 0; color: #e2ede0; font-size: 12px; letter-spacing: 1px; }
            .content { padding: 32px 28px; text-align: center; }
            .greeting { font-size: 16px; font-weight: 600; color: #1e3a1e; margin-bottom: 12px; }
            .message { font-size: 14px; line-height: 1.6; color: #555e50; margin-bottom: 24px; }
            .otp-box { background: #f4f8f3; border: 2px dashed #30582f; border-radius: 12px; padding: 18px 24px; display: inline-block; margin: 12px 0 24px; }
            .otp-code { font-size: 34px; font-weight: 800; letter-spacing: 10px; color: #1e3a1e; font-family: monospace; }
            .validity { font-size: 12px; color: #b33939; font-weight: 600; }
            .footer { background: #fbf9f4; border-top: 1px solid #eee8db; padding: 18px 24px; font-size: 11px; color: #888; text-align: center; line-height: 1.5; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>AGRIVEDAM</h1>
              <p>100% Pure Organic & Vedic Store</p>
            </div>
            <div class="content">
              <div class="greeting">Hello ${userName},</div>
              <p class="message">
                We received a request to reset your password. Use the verification code below to complete your password reset:
              </p>
              <div class="otp-box">
                <div class="otp-code">${otp}</div>
              </div>
              <div class="validity">⚠️ This OTP is valid for 10 minutes only.</div>
              <p class="message" style="font-size: 12px; color: #777; margin-top: 20px;">
                If you did not request a password reset, please ignore this email or contact support immediately. Never share your OTP with anyone.
              </p>
            </div>
            <div class="footer">
              &copy; ${new Date().getFullYear()} Agrivedam. All rights reserved.<br>
              Pure, Natural & Ethically Sourced Ayurvedic & Organic Essentials
            </div>
          </div>
        </body>
        </html>
      `,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`[EmailService] OTP email sent successfully to ${toEmail}: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error(`[EmailService] Error sending OTP email to ${toEmail}:`, error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Sends a generic verification OTP email (Login, Registration, Password Reset, Deletion)
 * @param {string} toEmail - Recipient email address
 * @param {string} otp - 6-digit OTP code
 * @param {string} purpose - Purpose of OTP ('Login', 'Registration', 'Password Reset', 'Account Deletion')
 * @param {string} userName - Optional user name
 */
async function sendVerificationOtpEmail(toEmail, otp, purpose = 'Login', userName = 'Valued Customer') {
  try {
    const sender = process.env.EMAIL_USER || 'therahulsharma15@gmail.com';
    const transporter = getTransporter();
    const mailOptions = {
      from: `"Agrivedam Pure Organic" <${sender}>`,
      to: toEmail,
      subject: `${otp} is your Agrivedam ${purpose} Verification Code`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: 'Helvetica Neue', Arial, sans-serif; background-color: #fcfbf7; color: #232d1e; margin: 0; padding: 20px; }
            .container { max-width: 540px; margin: 0 auto; background: #ffffff; border-radius: 16px; border: 1px solid #e8e3d5; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.05); }
            .header { background: #01422e; padding: 28px 24px; text-align: center; }
            .header h1 { margin: 0; color: #ecac10; font-size: 24px; letter-spacing: 2px; text-transform: uppercase; font-weight: 700; }
            .header p { margin: 4px 0 0 0; color: #eedccd; font-size: 12px; letter-spacing: 1px; }
            .content { padding: 32px 28px; text-align: center; }
            .greeting { font-size: 16px; font-weight: 600; color: #01422e; margin-bottom: 12px; }
            .message { font-size: 14px; line-height: 1.6; color: #555e50; margin-bottom: 24px; }
            .otp-box { background: #f4f8f3; border: 2px dashed #01422e; border-radius: 12px; padding: 18px 24px; display: inline-block; margin: 12px 0 24px; }
            .otp-code { font-size: 34px; font-weight: 800; letter-spacing: 10px; color: #01422e; font-family: monospace; }
            .validity { font-size: 12px; color: #b33939; font-weight: 600; }
            .footer { background: #fbf9f4; border-top: 1px solid #eee8db; padding: 18px 24px; font-size: 11px; color: #888; text-align: center; line-height: 1.5; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>AGRIVEDAM</h1>
              <p>100% Pure Organic & Vedic Store</p>
            </div>
            <div class="content">
              <div class="greeting">Namaste ${userName},</div>
              <p class="message">
                Your one-time verification code for <strong>${purpose}</strong> on Agrivedam is:
              </p>
              <div class="otp-box">
                <div class="otp-code">${otp}</div>
              </div>
              <div class="validity">⚠️ This OTP is strictly confidential and valid for 10 minutes only.</div>
              <p class="message" style="font-size: 12px; color: #777; margin-top: 20px;">
                If you did not request this verification code, please ignore this email or reach out to Agrivedam support. Never share your OTP with anyone.
              </p>
            </div>
            <div class="footer">
              &copy; ${new Date().getFullYear()} Agrivedam Organic Foods. All rights reserved.<br>
              Pure, Natural & Ethically Sourced Ayurvedic & Farm Fresh Essentials
            </div>
          </div>
        </body>
        </html>
      `,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`[EmailService] ${purpose} OTP sent successfully to ${toEmail}: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error(`[EmailService] Error sending ${purpose} OTP to ${toEmail}:`, error.message);
    return { success: false, error: error.message };
  }
}

async function sendHeadNotificationEmail(toEmails, { subject, summary, actorName, actorRole, entityRef, details = {} }) {
  try {
    const recipients = Array.isArray(toEmails) ? toEmails.filter(Boolean) : [toEmails].filter(Boolean);
    if (!recipients.length || !process.env.EMAIL_PASS) {
      return { success: false, skipped: true };
    }
    const sender = process.env.EMAIL_USER || 'therahulsharma15@gmail.com';
    const transporter = getTransporter();
    const detailsJson = JSON.stringify(details, null, 2);
    const mailOptions = {
      from: `"Agrivedam Admin Governance" <${sender}>`,
      to: recipients.join(', '),
      subject: `[Agrivedam Alert] ${subject}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #dfcbba; border-radius: 12px; overflow: hidden;">
          <div style="background: #01422e; color: #ecac10; padding: 16px 20px;">
            <h2 style="margin: 0; font-size: 16px;">AGRIVEDAM MODULE 03 • SENSITIVE CHANGE NOTICE</h2>
          </div>
          <div style="padding: 20px; background: #ffffff; color: #222; font-size: 13px; line-height: 1.6;">
            <p><strong>Summary:</strong> ${summary}</p>
            <p><strong>Actor:</strong> ${actorName} (${actorRole})</p>
            ${entityRef ? `<p><strong>Reference:</strong> ${entityRef}</p>` : ''}
            <pre style="background: #f7f4ee; padding: 12px; border-radius: 8px; font-size: 11px; overflow-x: auto;">${detailsJson}</pre>
          </div>
        </div>
      `,
    };
    const info = await transporter.sendMail(mailOptions);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.warn('[EmailService] Head notification skipped/failed:', error.message);
    return { success: false, error: error.message };
  }
}

async function sendReturnStatusEmail(toEmail, { customerName = 'Customer', returnNumber, orderNumber, eventTitle, message, reason = '', refundAmount = 0, refundMethod = '' }) {
  try {
    if (!toEmail || !process.env.EMAIL_PASS || toEmail.includes('@agrivedam.com')) {
      return { success: false, skipped: true };
    }
    const sender = process.env.EMAIL_USER || 'therahulsharma15@gmail.com';
    const transporter = getTransporter();
    const mailOptions = {
      from: `"Agrivedam Returns & Care" <${sender}>`,
      to: toEmail,
      subject: `[Agrivedam] Return ${returnNumber}: ${eventTitle}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 580px; margin: 0 auto; border: 1px solid #dfcbba; border-radius: 12px; overflow: hidden;">
          <div style="background: #01422e; color: #ecac10; padding: 16px 20px;">
            <h2 style="margin: 0; font-size: 16px;">AGRIVEDAM • ${eventTitle}</h2>
          </div>
          <div style="padding: 20px; background: #ffffff; color: #222; font-size: 13px; line-height: 1.6;">
            <p>Namaste ${customerName},</p>
            <p>${message}</p>
            <p><strong>Return ID:</strong> ${returnNumber}<br><strong>Order Number:</strong> #${orderNumber}</p>
            ${reason ? `<p><strong>Recorded Note / Reason:</strong> ${reason}</p>` : ''}
            ${refundAmount > 0 ? `<p><strong>Refund Amount:</strong> ₹${refundAmount}${refundMethod ? ` (${refundMethod})` : ''}</p>` : ''}
          </div>
        </div>
      `,
    };
    const info = await transporter.sendMail(mailOptions);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.warn('[EmailService] Return status email skipped/failed:', error.message);
    return { success: false, error: error.message };
  }
}

async function sendOfficialCompanyOtpEmail(toEmail, otp, purpose = 'Head Administrator Verification', requesterName = 'Authorized Administrator') {
  try {
    if (!toEmail || !process.env.EMAIL_PASS) {
      return { success: false, skipped: true };
    }
    const sender = process.env.EMAIL_USER || 'therahulsharma15@gmail.com';
    const transporter = getTransporter();
    const mailOptions = {
      from: `"Agrivedam Security Governance" <${sender}>`,
      to: toEmail,
      subject: `[CRITICAL SECURITY] Official Company Verification Code (${purpose})`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; border: 1px solid #dfcbba; border-radius: 14px; overflow: hidden;">
          <div style="background: #01422e; color: #ecac10; padding: 18px 24px; text-align: center;">
            <h2 style="margin: 0; font-size: 18px; letter-spacing: 1px;">AGRIVEDAM • OFFICIAL GOVERNANCE OTP</h2>
          </div>
          <div style="padding: 24px; background: #ffffff; color: #232d1e; font-size: 13px; line-height: 1.6; text-align: center;">
            <p><strong>Action Requested:</strong> ${purpose}</p>
            <p><strong>Initiated By:</strong> ${requesterName}</p>
            <div style="background: #f4f8f3; border: 2px dashed #01422e; border-radius: 12px; padding: 16px 24px; display: inline-block; margin: 16px 0;">
              <div style="font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #01422e; font-family: monospace;">${otp}</div>
            </div>
            <p style="color: #b33939; font-weight: 600; font-size: 12px;">Single-use verification code valid for 10 minutes. Max 5 attempts. Never share this code.</p>
          </div>
        </div>
      `,
    };
    const info = await transporter.sendMail(mailOptions);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.warn('[EmailService] Official company OTP email skipped/failed:', error.message);
    return { success: false, error: error.message };
  }
}

async function sendStaffInvitationEmail(toEmail, { name = 'Team Member', employeeId = '', roleLabel = 'Manager', expiresText = '24 hours' }) {
  try {
    if (!toEmail || !process.env.EMAIL_PASS || toEmail.includes('@agrivedam.com')) {
      return { success: false, skipped: true };
    }
    const sender = process.env.EMAIL_USER || 'therahulsharma15@gmail.com';
    const transporter = getTransporter();
    const mailOptions = {
      from: `"Agrivedam Access Control" <${sender}>`,
      to: toEmail,
      subject: `Welcome to Agrivedam Admin Team (${roleLabel})`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; border: 1px solid #dfcbba; border-radius: 14px; overflow: hidden;">
          <div style="background: #01422e; color: #ecac10; padding: 18px 24px;">
            <h2 style="margin: 0; font-size: 17px;">AGRIVEDAM • STAFF ACCESS INVITATION</h2>
          </div>
          <div style="padding: 22px; background: #ffffff; color: #232d1e; font-size: 13px; line-height: 1.6;">
            <p>Namaste <strong>${name}</strong>,</p>
            <p>Your administrative account has been provisioned with designated duty access.</p>
            <p><strong>Role / Category:</strong> ${roleLabel}${employeeId ? `<br><strong>Employee ID:</strong> ${employeeId}` : ''}</p>
            <p style="font-size: 12px; color: #555;">Please use the login credentials / activation details shared via authorized channels. Note: ${expiresText}</p>
          </div>
        </div>
      `,
    };
    const info = await transporter.sendMail(mailOptions);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.warn('[EmailService] Staff invite email skipped/failed:', error.message);
    return { success: false, error: error.message };
  }
}

module.exports = {
  getTransporter,
  sendPasswordResetOtpEmail,
  sendVerificationOtpEmail,
  sendHeadNotificationEmail,
  sendReturnStatusEmail,
  sendOfficialCompanyOtpEmail,
  sendStaffInvitationEmail,
};
