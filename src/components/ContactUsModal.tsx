import { useEffect, useState } from 'react';
import { X, Mail, MessageCircle, Loader2 } from 'lucide-react';
import { getPlatformSettings } from '@/lib/db';

const WHATSAPP_FALLBACK = '213000000000';
const EMAIL_FALLBACK = 'contact@example.com';

export function ContactUsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [whatsapp, setWhatsapp] = useState(WHATSAPP_FALLBACK);
  const [email, setEmail] = useState(EMAIL_FALLBACK);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    getPlatformSettings().then((settings) => {
      if (settings?.whatsapp_number) setWhatsapp(settings.whatsapp_number.replace(/^\+/, ''));
      if (settings?.contact_email) setEmail(settings.contact_email);
    }).catch((error) => {
      console.error('contact settings load failed', error);
    }).finally(() => setLoading(false));
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 animate-slide-down" onClick={onClose}>
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl dark:bg-gray-800" onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="contact-title">
        <div className="mb-5 flex items-center justify-between">
          <h2 id="contact-title" className="text-lg font-bold text-gray-800 dark:text-white">تواصل معنا</h2>
          <button onClick={onClose} className="rounded-lg p-2 transition-colors hover:bg-gray-100 dark:hover:bg-gray-700" aria-label="إغلاق"><X className="h-5 w-5 text-gray-500" /></button>
        </div>
        {loading ? <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-teal-600" /></div> : <div className="space-y-3">
          <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer" className="flex w-full items-center gap-3 rounded-xl bg-emerald-600 p-4 text-white transition-colors hover:bg-emerald-700">
            <MessageCircle className="h-6 w-6" /><div className="flex-1 text-right"><p className="text-sm font-bold">واتساب</p><p className="text-xs text-white/85" dir="ltr">+{whatsapp}</p></div>
          </a>
          <a href={`mailto:${email}`} className="flex w-full items-center gap-3 rounded-xl bg-blue-600 p-4 text-white transition-colors hover:bg-blue-700">
            <Mail className="h-6 w-6" /><div className="flex-1 text-right"><p className="text-sm font-bold">البريد الإلكتروني</p><p className="text-xs text-white/85" dir="ltr">{email}</p></div>
          </a>
        </div>}
      </div>
    </div>
  );
}
