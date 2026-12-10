import { useEffect, useState } from 'react';
import { X, Upload, Film, Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { createReel, getProducts, uploadReelVideo } from '@/lib/db';
import { getFriendlyErrorMessage } from '@/lib/supabase';
import type { Product } from '@/lib/types';

const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
const ACCEPTED_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];
const CAPTION_MAX = 280;

interface ReelUploadModalProps {
  open: boolean;
  onClose: () => void;
  onUploaded: () => void;
}

export function ReelUploadModal({ open, onClose, onUploaded }: ReelUploadModalProps) {
  const { profile } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [caption, setCaption] = useState('');
  const [productId, setProductId] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    getProducts({ activeOnly: true })
      .then(setProducts)
      .catch((cause) => {
        console.error('products load failed', cause);
        setSubmitError(getFriendlyErrorMessage(cause));
      });
  }, [open]);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  if (!open) return null;

  const reset = () => {
    setFile(null);
    setCaption('');
    setProductId('');
    setFileError(null);
    setSubmitError(null);
  };

  const handleClose = () => {
    if (submitting) return;
    reset();
    onClose();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    setFileError(null);
    setSubmitError(null);
    if (!selected) return;
    if (!ACCEPTED_TYPES.includes(selected.type)) {
      setFile(null);
      setFileError('نوع الملف غير مدعوم. استخدم MP4 أو WebM أو MOV');
      return;
    }
    if (selected.size > MAX_VIDEO_BYTES) {
      setFile(null);
      setFileError('حجم الفيديو يتجاوز 50 ميغابايت');
      return;
    }
    setFile(selected);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !profile) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const videoUrl = await uploadReelVideo(profile.id, file);
      await createReel({
        video_url: videoUrl,
        caption: caption.trim() || undefined,
        product_id: productId || null,
      });
      reset();
      onUploaded();
    } catch (cause) {
      console.error('reel upload failed', cause);
      setSubmitError(getFriendlyErrorMessage(cause));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/60 sm:items-center sm:p-4 animate-slide-down" onClick={handleClose}>
      <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white dark:bg-gray-800 shadow-2xl" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="reel-upload-title">
        <div className="flex items-center justify-between border-b border-gray-200 dark:border-gray-700 p-5">
          <h2 id="reel-upload-title" className="text-lg font-bold text-gray-800 dark:text-white">نشر فيديو</h2>
          <button onClick={handleClose} disabled={submitting} className="rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50" aria-label="إغلاق">
            <X className="h-5 w-5 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <label className="flex aspect-video cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 transition-colors hover:border-teal-500">
            {previewUrl ? (
              <video src={previewUrl} className="h-full w-full object-cover" muted controls playsInline />
            ) : (
              <div className="flex flex-col items-center gap-2 text-gray-500 dark:text-gray-400">
                <Upload className="h-8 w-8" />
                <span className="text-sm font-semibold">اختر فيديو (حتى 50 ميغابايت)</span>
                <span className="text-xs">MP4 أو WebM أو MOV</span>
              </div>
            )}
            <input type="file" accept="video/mp4,video/webm,video/quicktime" onChange={handleFileChange} disabled={submitting} className="sr-only" />
          </label>
          {fileError && <p className="text-sm text-red-600 dark:text-red-400">{fileError}</p>}

          <div>
            <label htmlFor="reel-caption" className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">الوصف</label>
            <textarea id="reel-caption" value={caption} onChange={(e) => setCaption(e.target.value.slice(0, CAPTION_MAX))} rows={2} className="modal-input resize-none" placeholder="اكتب وصفاً قصيراً للفيديو" />
            <p className="mt-1 text-left text-xs text-gray-400" dir="ltr">{caption.length}/{CAPTION_MAX}</p>
          </div>

          <div>
            <label htmlFor="reel-product" className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">المنتج المرتبط (اختياري)</label>
            <select id="reel-product" value={productId} onChange={(e) => setProductId(e.target.value)} className="modal-input">
              <option value="">بدون منتج</option>
              {products.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
            </select>
          </div>

          {submitError && <p className="text-sm text-red-600 dark:text-red-400">{submitError}</p>}

          <button type="submit" disabled={!file || submitting} className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 py-3 font-bold text-white transition-colors hover:bg-teal-700 disabled:opacity-50">
            {submitting ? <><Loader2 className="h-5 w-5 animate-spin" /> جاري النشر...</> : <><Film className="h-5 w-5" /> نشر الفيديو</>}
          </button>
        </form>
      </div>
    </div>
  );
}
