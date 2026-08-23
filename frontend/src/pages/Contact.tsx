import React, { useState } from 'react';
import { supabase } from '../supabaseClient';
import { Mail, Phone, MapPin, Send, CheckCircle2 } from 'lucide-react';

export const Contact: React.FC = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: ''
  });
  
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({
      ...formData,
      [e.target.id]: e.target.value
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    if (!formData.name || !formData.email || !formData.subject || !formData.message) {
      setErrorMsg('Please fill in all required fields.');
      setLoading(false);
      return;
    }

    try {
      const { error } = await supabase
        .from('contact_messages')
        .insert({
          name: formData.name,
          email: formData.email,
          phone: formData.phone || null,
          subject: formData.subject,
          message: formData.message
        });

      if (error) {
        throw error;
      }

      setSubmitted(true);
      setFormData({ name: '', email: '', phone: '', subject: '', message: '' });
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-slate-50 min-h-screen py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Title */}
        <div className="text-center max-w-2xl mx-auto mb-16">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">Contact AgriGo</h1>
          <p className="text-slate-500 text-sm mt-2">
            Have questions about buying, selling, or payouts? Send us a message and our support team will respond shortly.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          
          {/* Info Panel */}
          <div className="lg:col-span-1 bg-green-700 text-white rounded-3xl p-8 space-y-8 shadow-md relative overflow-hidden">
            <div className="absolute inset-0 bg-cover bg-center opacity-5" style={{ backgroundImage: `url('https://images.unsplash.com/photo-1593113598332-cd288d649433?auto=format&fit=crop&w=600&q=80')` }} />
            
            <div className="relative space-y-2">
              <h2 className="text-2xl font-bold">Contact Information</h2>
              <p className="text-green-100 text-sm">We are here to assist you from Farm to your Door.</p>
            </div>

            <div className="relative space-y-6 text-sm">
              <div className="flex gap-4 items-start">
                <MapPin className="h-6 w-6 text-green-300 shrink-0" />
                <div>
                  <h4 className="font-bold">Our Office</h4>
                  <p className="text-green-100">Vijayawada, Krishna District, Andhra Pradesh, India</p>
                </div>
              </div>

              <div className="flex gap-4 items-center">
                <Phone className="h-6 w-6 text-green-300 shrink-0" />
                <div>
                  <h4 className="font-bold">Phone Number</h4>
                  <p className="text-green-100">+91 98765 43210</p>
                </div>
              </div>

              <div className="flex gap-4 items-center">
                <Mail className="h-6 w-6 text-green-300 shrink-0" />
                <div>
                  <h4 className="font-bold">Email Address</h4>
                  <p className="text-green-100">support@agrigo.com</p>
                </div>
              </div>
            </div>
            
            <div className="relative pt-6 border-t border-green-600/50 text-xs text-green-200">
              Support hours: Mon - Sat (9:00 AM - 6:00 PM IST)
            </div>
          </div>

          {/* Form Panel */}
          <div className="lg:col-span-2 bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-100">
            {submitted ? (
              <div className="text-center py-16 space-y-4">
                <div className="bg-green-100 text-green-700 p-4 rounded-full w-fit mx-auto">
                  <CheckCircle2 className="h-10 w-10" />
                </div>
                <h3 className="text-2xl font-bold text-slate-800">Message Sent Successfully!</h3>
                <p className="text-slate-500 text-sm max-w-sm mx-auto">
                  Thank you for reaching out. We have logged your request and will get back to you at your email address.
                </p>
                <button
                  onClick={() => setSubmitted(false)}
                  className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-6 rounded-full text-sm transition-colors"
                >
                  Send another message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                <h3 className="text-2xl font-bold text-slate-800 border-b border-slate-100 pb-3">Send a Message</h3>
                
                {errorMsg && (
                  <div className="bg-red-50 text-red-700 border border-red-200 p-4 rounded-xl text-sm font-semibold">
                    {errorMsg}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-1.5">
                    <label htmlFor="name" className="text-xs font-bold text-slate-500 uppercase">Full Name *</label>
                    <input
                      type="text"
                      id="name"
                      value={formData.name}
                      onChange={handleChange}
                      placeholder="Enter your name"
                      className="w-full border border-slate-300 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-green-600"
                      required
                    />
                  </div>
                  
                  <div className="space-y-1.5">
                    <label htmlFor="email" className="text-xs font-bold text-slate-500 uppercase">Email Address *</label>
                    <input
                      type="email"
                      id="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="Enter your email"
                      className="w-full border border-slate-300 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-green-600"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-1.5">
                    <label htmlFor="phone" className="text-xs font-bold text-slate-500 uppercase">Phone Number</label>
                    <input
                      type="tel"
                      id="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      placeholder="Enter phone number (optional)"
                      className="w-full border border-slate-300 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-green-600"
                    />
                  </div>
                  
                  <div className="space-y-1.5">
                    <label htmlFor="subject" className="text-xs font-bold text-slate-500 uppercase">Subject *</label>
                    <input
                      type="text"
                      id="subject"
                      value={formData.subject}
                      onChange={handleChange}
                      placeholder="Enter subject of message"
                      className="w-full border border-slate-300 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-green-600"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="message" className="text-xs font-bold text-slate-500 uppercase">Message *</label>
                  <textarea
                    id="message"
                    rows={5}
                    value={formData.message}
                    onChange={handleChange}
                    placeholder="Describe your inquiry in detail..."
                    className="w-full border border-slate-300 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-green-600 resize-none"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 rounded-xl transition-colors shadow flex items-center justify-center gap-2 text-sm disabled:bg-slate-300 disabled:shadow-none"
                >
                  {loading ? (
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  ) : (
                    <>
                      <Send className="h-4.5 w-4.5" />
                      <span>Send Message</span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>

        </div>
      </div>
    </div>
  );
};
export default Contact;
