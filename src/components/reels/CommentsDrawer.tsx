import { useEffect, useRef, useState } from 'react';
import { X, Send, Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { getReelComments, createReelComment } from '@/lib/db';
import { formatDate } from '@/lib/formatters';
import { getFriendlyErrorMessage } from '@/lib/supabase';
import type { ReelComment } from '@/lib/types';

interface CommentsDrawerProps {
  reelId: string;
  onClose: () => void;
  onCountChange: (count: number) => void;
}

export function CommentsDrawer({ reelId, onClose, onCountChange }: CommentsDrawerProps) {
  const { isAuthed } = useAuth();
  const { showToast } = useToast();
  const [comments, setComments] = useState<ReelComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let active = true;
    getReelComments(reelId)
      .then((rows) => { if (active) { setComments(rows); onCountChange(rows.length); } })
      .catch((cause) => { console.error('comments load failed', cause); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [reelId, onCountChange]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    if (!isAuthed) { showToast('سجّل الدخول للتعليق', 'info'); return; }
    setSending(true);
    try {
      await createReelComment(reelId, text.trim());
      const rows = await getReelComments(reelId);
      setComments(rows);
      onCountChange(rows.length);
      setText('');
    } catch (cause) {
      showToast(getFriendlyErrorMessage(cause), 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/60 animate-fade-in" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-t-3xl bg-white dark:bg-slate-900 shadow-2xl animate-slide-up-sheet max-h-[70dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-center justify-between border-b border-gray-200 dark:border-slate-700 p-4">
          <h2 className="font-bold text-gray-800 dark:text-white">التعليقات</h2>
          <button onClick={onClose} className="rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-slate-800" aria-label="إغلاق">
            <X className="h-5 w-5 text-gray-500" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-[120px]">
          {loading && (
            <div className="flex justify-center py-6"><Loader2 className="h-6 w-6 animate-spin text-teal-500" /></div>
          )}
          {!loading && comments.length === 0 && (
            <p className="py-6 text-center text-sm text-gray-400">لا توجد تعليقات بعد — كن أول المعلقين</p>
          )}
          {comments.map((c) => (
            <div key={c.id} className="flex gap-3">
              <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-teal-100 dark:bg-teal-900/30 text-sm font-bold text-teal-700 dark:text-teal-300">
                {c.author_name?.charAt(0) || '?'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-gray-800 dark:text-gray-200">
                  {c.author_name || 'مستخدم'}
                  <span className="mr-2 text-[10px] font-normal text-gray-400">{formatDate(c.created_at)}</span>
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-300 break-words">{c.comment}</p>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex items-center gap-2 border-t border-gray-200 dark:border-slate-700 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="modal-input flex-1"
            placeholder={isAuthed ? 'اكتب تعليقاً...' : 'سجّل الدخول للتعليق'}
            maxLength={500}
          />
          <button
            type="submit"
            disabled={sending || !text.trim() || !isAuthed}
            className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white transition hover:bg-teal-700 disabled:opacity-40"
            aria-label="إرسال"
          >
            {sending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5 -scale-x-100" />}
          </button>
        </form>
      </div>
    </div>
  );
}
