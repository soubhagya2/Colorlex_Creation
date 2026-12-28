import { useState } from 'react';
import { Phone, Mail, MapPin, CheckCircle2, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '../services/api';
import { DEFAULT_FALLBACK_IMAGE, handleImageError } from '../utils/imageOptimizer';

const PHONE = '+91 77352 49873';
const PHONE_LINK = 'tel:+917735249873';
const WHATSAPP_NUMBER = '917735249873';
const EMAIL = 'colorlexcreation@gmail.com';
const ADDRESS = 'Kantabania, Genguti, Kuruda, Baleshwar, Odisha – 756056';
const MAP_LINK = 'https://maps.google.com/?q=Kantabania,Kuruda,Baleshwar,Odisha,756056';

const emptyForm = { name: '', email: '', subject: '', message: '' };

const inputClass =
  'w-full rounded-lg border border-slate-800 bg-slate-950 px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-purple-500 focus:outline-none focus:ring-1 focus:ring-purple-500';

const contactItems = [
  { icon: Phone, label: 'Call us', value: PHONE, href: PHONE_LINK },
  { icon: Mail, label: 'Email us', value: EMAIL, href: `mailto:${EMAIL}` },
  { icon: MapPin, label: 'Our location', value: ADDRESS, href: MAP_LINK, external: true },
];

export default function Contact() {
  const [form, setForm] = useState(emptyForm);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      const res = await apiFetch('/contact', {
        method: 'POST',
        body: JSON.stringify(form)
      });
      toast.success(res.message || 'Your enquiry has been sent!');
      setSent(true);
    } catch (err) {
      const msg = err.message || 'Failed to send enquiry. Please try again.';
      setError(msg);
      toast.error('Failed to send message', { description: msg });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setForm(emptyForm);
    setError('');
    setSent(false);
  };

  const whatsappUrl = () => {
    const text = encodeURIComponent(
      `Namaste ColorLex!\nName: ${form.name || 'Friend'}\nSubject: ${form.subject || 'Print inquiry'}\nMessage: ${form.message || 'I would like to talk about custom printing.'}`
    );
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${text}`;
  };

  return (
    <div className="min-h-screen bg-[#020516] px-4 py-4 text-slate-100 sm:px-6 sm:py-8 lg:px-4">
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="space-y-1 lg:col-span-5">
          <img
            src="/images/contact-panda-precise.png"
            alt="ColorLex mascot panda"
            width={420}
            height={330}
            loading="eager"
            decoding="async"
            fetchpriority="high"
            onError={(e) => handleImageError(e, DEFAULT_FALLBACK_IMAGE)}
            className="mx-auto h-auto w-full max-w-[400px] object-contain lg:mx-0"
          />

          <div className="space-y-3">
            {contactItems.map(({ icon: Icon, label, value, href, external }) => (
              <a
                key={label}
                href={href}
                {...(external && { target: '_blank', rel: 'noopener noreferrer' })}
                className="flex items-start gap-4 rounded-xl border border-slate-800 bg-slate-900/60 p-4 transition-colors hover:border-purple-500"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-purple-600 text-white">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs text-slate-400">{label}</span>
                  <span className="block break-words text-sm font-semibold text-white">{value}</span>
                </span>
              </a>
            ))}
          </div>
        </div>

        <div className="space-y-6 lg:col-span-7">
          <div>
            <h1 className="text-3xl font-black leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
              Hum aapka <br />
              <span className="relative inline-block bg-gradient-to-r from-purple-400 via-indigo-400 to-cyan-400 bg-clip-text italic text-transparent">
                dhyan rakhenge!
                <svg
                  className="absolute -bottom-2 left-0 h-3 w-full opacity-90"
                  viewBox="0 0 200 12"
                  fill="none"
                  preserveAspectRatio="none"
                >
                  <path
                    d="M2 9C50 2 150 2 198 9"
                    stroke="url(#gradient-swoosh)"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                  <defs>
                    <linearGradient id="gradient-swoosh" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#c084fc" />
                      <stop offset="50%" stopColor="#818cf8" />
                      <stop offset="100%" stopColor="#38bdf8" />
                    </linearGradient>
                  </defs>
                </svg>
              </span>
            </h1>
            <p className="mt-3 max-w-xl text-sm text-slate-300 sm:text-base">
              Design, printing ya koi bhi sawaal? Bas humse sampark kariye.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-8">
            {sent ? (
              <div className="space-y-5 py-6 text-center">
                <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-400" />
                <div className="space-y-2">
                  <h2 className="text-xl font-bold text-white">Message sent</h2>
                  <p className="mx-auto max-w-md text-sm text-slate-300">
                    Our team will get back to you soon.
                  </p>
                </div>
                <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
                  <a
                    href={whatsappUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full rounded-lg bg-[#25D366] px-6 py-3 text-sm font-semibold text-white hover:bg-[#20ba59] sm:w-auto"
                  >
                    Chat on WhatsApp
                  </a>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="w-full rounded-lg border border-slate-700 px-6 py-3 text-sm font-semibold text-slate-300 hover:border-slate-500 hover:text-white sm:w-auto"
                  >
                    Send another message
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <h2 className="text-xl font-bold text-white">Send us a message</h2>

                {error && (
                  <div className="flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={update('name')}
                    placeholder="Your name"
                    aria-label="Your name"
                    className={inputClass}
                  />
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={update('email')}
                    placeholder="Email address"
                    aria-label="Email address"
                    className={inputClass}
                  />
                </div>

                <input
                  type="text"
                  required
                  value={form.subject}
                  onChange={update('subject')}
                  placeholder="Subject"
                  aria-label="Subject"
                  className={inputClass}
                />

                <textarea
                  rows={4}
                  required
                  value={form.message}
                  onChange={update('message')}
                  placeholder="How can we help with your print job?"
                  aria-label="Message"
                  className={`${inputClass} resize-y`}
                />

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full rounded-lg bg-purple-600 px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-purple-500 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {isSubmitting ? 'Sending...' : 'Send message'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}