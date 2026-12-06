'use client';

import React, { useState, useEffect } from 'react';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import { api } from '../../lib/api';
import { Mail, Phone, MapPin, Send, CheckCircle2, Clock, ShieldCheck } from 'lucide-react';
import Link from 'next/link';

export default function ContactPage() {
  const [contactInfo, setContactInfo] = useState({
    address: 'Agrivedam Natural Organic Farmhouse, Jaipur, Rajasthan - 302001, India',
    phone: '+91 9610058300',
    email: 'care.agrivedam@gmail.com',
    hours: 'Mon - Sat: 9:00 AM - 7:00 PM IST'
  });

  useEffect(() => {
    api.getOfferSettings().then((res) => {
      if (res?.success && res.settings) {
        const s = res.settings;
        setContactInfo((prev) => ({
          address: s.footerAddress || prev.address,
          phone: s.supportPhone || s.footerPhoneText || prev.phone,
          email: s.supportEmail || s.footerEmail || prev.email,
          hours: s.supportHours || prev.hours,
        }));
      }
    }).catch(() => {});
  }, []);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: 'General Enquiry',
    message: ''
  });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [mailLinks, setMailLinks] = useState({ mailto: '', gmail: '' });

  useEffect(() => {
    if (!submitted) return;
    const t = setTimeout(() => setSubmitted(false), 5000);
    return () => clearTimeout(t);
  }, [submitted]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitting(true);

    const targetEmail = 'care.agrivedam@gmail.com';
    const mailSubject = `[Agrivedam Support] ${formData.subject || 'General Enquiry'} - ${formData.name.trim()}`;
    const mailBody = [
      'Hello Agrivedam Support Team,',
      '',
      `Full Name: ${formData.name.trim()}`,
      `Phone Number: ${formData.phone.trim()}`,
      `Email Address: ${formData.email.trim()}`,
      `Subject: ${formData.subject}`,
      '',
      'Message:',
      formData.message.trim(),
    ].join('\n');

    const mailtoUrl = `mailto:${targetEmail}?subject=${encodeURIComponent(mailSubject)}&body=${encodeURIComponent(mailBody)}`;
    const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(targetEmail)}&su=${encodeURIComponent(mailSubject)}&body=${encodeURIComponent(mailBody)}`;

    setMailLinks({ mailto: mailtoUrl, gmail: gmailUrl });

    if (typeof window !== 'undefined') {
      window.location.href = mailtoUrl;
    }

    setSubmitting(false);
    setSubmitted(true);
  };

  return (
    <>
      <Navbar />

      <main className="bg-[#fdfbf9] min-h-screen py-10 sm:py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          
          {/* Header */}
          <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-14 space-y-3">
            <span className="inline-block text-xs font-bold text-[#01422e] uppercase tracking-widest bg-agri-gold/25 px-4 py-1.5 rounded-full border border-agri-gold/30">
              Get in Touch
            </span>
            <h1 className="font-serif text-3xl sm:text-5xl font-bold text-[#01422e]">
              Contact Agrivedam
            </h1>
            <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
              Have questions about our pure Bilona Ghee, stone-milled flours, farm processes or your orders? Our team is here to assist you with warmth and devotion.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            
            {/* Left Contact Info Cards */}
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-white rounded-3xl border border-[#dfcbba] p-6 sm:p-8 shadow-xs space-y-6">
                <h3 className="font-serif text-xl font-bold text-[#01422e]">
                  Vedic Support & Farm Office
                </h3>

                <div className="space-y-4 text-xs sm:text-sm text-gray-700">
                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-2xl bg-amber-50 text-[#01422e] flex items-center justify-center flex-shrink-0 border border-amber-200">
                      <MapPin className="w-5 h-5 text-agri-gold-dark" />
                    </div>
                    <div>
                      <h4 className="font-bold text-gray-900">Farm Location &amp; Office</h4>
                      <p className="text-gray-600 mt-0.5">{contactInfo.address}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-2xl bg-amber-50 text-[#01422e] flex items-center justify-center flex-shrink-0 border border-amber-200">
                      <Phone className="w-5 h-5 text-agri-gold-dark" />
                    </div>
                    <div>
                      <h4 className="font-bold text-gray-900">Helpline &amp; WhatsApp</h4>
                      <p className="text-gray-600 mt-0.5">{contactInfo.phone}</p>
                      <p className="text-[11px] text-emerald-700 font-semibold mt-0.5">{contactInfo.hours}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-2xl bg-amber-50 text-[#01422e] flex items-center justify-center flex-shrink-0 border border-amber-200">
                      <Mail className="w-5 h-5 text-agri-gold-dark" />
                    </div>
                    <div>
                      <h4 className="font-bold text-gray-900">Email Customer Care</h4>
                      <p className="text-gray-600 mt-0.5">{contactInfo.email}</p>
                      <p className="text-[11px] text-gray-500 mt-0.5">Replies within 12 business hours</p>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-gray-100 flex items-center gap-3 text-xs text-gray-600 font-medium">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>100% Genuine Natural Purity Promise</span>
                </div>
              </div>

              {/* Quick links */}
              <div className="bg-[#f7f2ea] rounded-3xl border border-[#dfcbba] p-6 space-y-3">
                <h4 className="font-serif font-bold text-sm text-[#01422e]">Looking for Order Updates?</h4>
                <p className="text-xs text-gray-600">Track real-time consignment dispatch or request a replacement.</p>
                <div className="flex items-center gap-3 pt-1">
                  <Link
                    href="/track"
                    className="px-4 py-2 bg-[#01422e] text-white text-xs font-bold rounded-lg hover:bg-emerald-950 transition"
                  >
                    Track Order
                  </Link>
                  <Link
                    href="/cancel-order"
                    className="px-4 py-2 bg-white border border-[#dfcbba] text-[#01422e] text-xs font-bold rounded-lg hover:bg-amber-50 transition"
                  >
                    Cancel / Modify
                  </Link>
                </div>
              </div>
            </div>

            {/* Right Contact Form */}
            <div className="lg:col-span-7">
              <div className="bg-white rounded-3xl border border-[#dfcbba] p-6 sm:p-10 shadow-xs">
                {submitted ? (
                  <div className="py-12 text-center space-y-4">
                    <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                      <CheckCircle2 className="w-8 h-8" />
                    </div>
                    <h3 className="font-serif text-2xl font-bold text-[#01422e]">Ready to Send via Email!</h3>
                    <p className="text-xs sm:text-sm text-gray-600 max-w-md mx-auto">
                      Your message details are pre-filled for <strong>care.agrivedam@gmail.com</strong>. If your mail app did not open automatically, click below:
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-3">
                      {mailLinks.mailto && (
                        <a
                          href={mailLinks.mailto}
                          className="px-5 py-2.5 bg-[#01422e] text-white font-bold text-xs rounded-lg hover:bg-emerald-950 transition"
                        >
                          Open Mail App
                        </a>
                      )}
                      {mailLinks.gmail && (
                        <a
                          href={mailLinks.gmail}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-5 py-2.5 bg-white border border-[#dfcbba] text-[#01422e] font-bold text-xs rounded-lg hover:bg-amber-50 transition"
                        >
                          Open in Gmail Web
                        </a>
                      )}
                      <button
                        onClick={() => {
                          setSubmitted(false);
                          setFormData({ name: '', email: '', phone: '', subject: 'General Enquiry', message: '' });
                        }}
                        className="px-6 py-2.5 bg-agri-gold text-[#01422e] font-bold text-xs rounded-lg hover:bg-agri-gold-dark transition cursor-pointer"
                      >
                        Send Another Message
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#01422e] mb-2">
                      Send Us an Enquiry
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                          Full Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          placeholder="e.g. Ramesh Kumar"
                          className="w-full px-4 py-2.5 text-xs sm:text-sm rounded-xl border border-[#dfcbba] bg-[#fdfbf9] focus:outline-none focus:ring-2 focus:ring-agri-gold"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                          Phone Number *
                        </label>
                        <input
                          type="tel"
                          required
                          value={formData.phone}
                          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                          placeholder="+91 98765 43210"
                          className="w-full px-4 py-2.5 text-xs sm:text-sm rounded-xl border border-[#dfcbba] bg-[#fdfbf9] focus:outline-none focus:ring-2 focus:ring-agri-gold"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                          Email Address *
                        </label>
                        <input
                          type="email"
                          required
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          placeholder="name@example.com"
                          className="w-full px-4 py-2.5 text-xs sm:text-sm rounded-xl border border-[#dfcbba] bg-[#fdfbf9] focus:outline-none focus:ring-2 focus:ring-agri-gold"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                          Subject
                        </label>
                        <select
                          value={formData.subject}
                          onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                          className="w-full px-4 py-2.5 text-xs sm:text-sm rounded-xl border border-[#dfcbba] bg-[#fdfbf9] focus:outline-none focus:ring-2 focus:ring-agri-gold cursor-pointer"
                        >
                          <option value="General Enquiry">General Enquiry</option>
                          <option value="Order Tracking">Order & Delivery Status</option>
                          <option value="Product Authenticity">Product & Farm Authenticity</option>
                          <option value="Bulk & Corporate Orders">Bulk / B2B Enquiry</option>
                          <option value="Cancellation / Refund">Cancellation & Refund</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                        Your Message *
                      </label>
                      <textarea
                        rows={5}
                        required
                        value={formData.message}
                        onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                        placeholder="Write your query, feedback or requirements here..."
                        className="w-full px-4 py-2.5 text-xs sm:text-sm rounded-xl border border-[#dfcbba] bg-[#fdfbf9] focus:outline-none focus:ring-2 focus:ring-agri-gold resize-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-3.5 bg-[#01422e] hover:bg-emerald-950 text-white font-bold text-xs sm:text-sm rounded-xl transition shadow-md flex items-center justify-center gap-2 cursor-pointer active:scale-98 disabled:opacity-60"
                    >
                      <Send className="w-4 h-4 text-agri-gold" />
                      <span>{submitting ? 'Submitting Message...' : 'Submit Message'}</span>
                    </button>
                  </form>
                )}
              </div>
            </div>

          </div>

        </div>
      </main>

      <Footer />
    </>
  );
}
