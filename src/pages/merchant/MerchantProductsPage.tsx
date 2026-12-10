import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, X, Package, Search, ToggleLeft, ToggleRight, Truck, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { getStoreByOwner, getProducts, createProduct, updateProduct, deleteProduct, getCategories, getPlatformSettings } from '@/lib/db';
import { formatPrice } from '@/lib/formatters';
import type { Store, Product, Category, KycMode } from '@/lib/types';

export function MerchantProductsPage() {
  const { profile } = useAuth();
  const { showToast } = useToast();
  const [store, setStore] = useState<Store | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [kycMode, setKycMode] = useState<KycMode>('mandatory');
  const [modeLoading, setModeLoading] = useState(true);

  useEffect(() => {
    getPlatformSettings().then((data) => {
      setKycMode(data?.kyc_mode ?? 'mandatory');
      setModeLoading(false);
    }).catch(() => { setKycMode('mandatory'); setModeLoading(false); });
  }, []);

  const canPublish = kycMode !== 'mandatory' || profile?.kyc_status === 'approved';

  const loadData = async () => {
    if (!profile) return;
    try {
      const s = await getStoreByOwner(profile.id);
      setStore(s);
      if (s) {
        const [prods, cats] = await Promise.all([getProducts({ storeId: s.id }), getCategories(s.id)]);
        setProducts(prods);
        setCategories(cats);
      }
    } catch { /* ignore */ }
    setLoading(false);
  };

  useEffect(() => { loadData(); }, [profile]);

  const filtered = products.filter((p) => p.title.toLowerCase().includes(search.toLowerCase()));

  const handleDelete = async (id: string) => {
    if (!confirm('هل أنت متأكد من حذف هذا المنتج؟')) return;
    await deleteProduct(id);
    showToast('تم حذف المنتج', 'success');
    loadData();
  };

  if (loading) return <div className="p-12 text-center"><div className="w-8 h-8 border-4 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto" /></div>;
  if (!store) return <div className="text-center p-12 text-gray-400">أنشئ متجرك أولاً</div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white">المنتجات</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{products.length} منتج</p>
        </div>
        <button onClick={() => { setEditing(null); setShowModal(true); }} disabled={!canPublish} className="flex items-center gap-2 bg-teal-600 hover:bg-teal-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold rounded-xl px-4 py-2.5 transition-colors shadow-lg">
          <Plus className="w-5 h-5" /><span className="hidden sm:inline">إضافة منتج</span>
        </button>
      </div>

      {!modeLoading && !canPublish && (
        <div className="flex items-center gap-3 mb-6 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 p-4">
          <ShieldAlert className="w-5 h-5 flex-shrink-0 text-amber-500" />
          <p className="text-sm text-amber-700 dark:text-amber-300">
            التوثيق إجباري حالياً. <Link to="/kyc" className="font-bold underline">أكمل التحقق من الهوية</Link> لتتمكن من نشر منتجاتك.
          </p>
        </div>
      )}

      <div className="relative mb-6">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="بحث..." className="w-full rounded-xl border-2 border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-white pr-10 pl-4 py-2.5 text-sm focus:outline-none focus:border-teal-500" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((p) => (
          <div key={p.id} className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-lg transition-shadow">
            {p.images[0] && <img src={p.images[0]} alt="" className="w-full h-40 object-cover" />}
            <div className="p-4">
              <div className="flex items-start justify-between gap-2">
                <p className="font-bold text-gray-800 dark:text-white text-sm truncate">{p.title}</p>
                {p.is_free_shipping && <Truck className="w-4 h-4 text-emerald-500 flex-shrink-0" />}
              </div>
              <p className="text-lg font-bold text-teal-600 dark:text-teal-400 mt-1">{formatPrice(Number(p.price))}</p>
              <p className="text-xs text-gray-400 mt-1">المخزون: {p.stock}</p>
              <div className="flex items-center gap-2 mt-3">
                <button onClick={() => { setEditing(p); setShowModal(true); }} className="flex-1 flex items-center justify-center gap-1.5 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 text-sm font-medium rounded-lg py-2 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors">
                  <Pencil className="w-4 h-4" /> تعديل
                </button>
                <button onClick={() => handleDelete(p.id)} className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-12 text-center">
          <Package className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 dark:text-gray-400">لا توجد منتجات</p>
        </div>
      )}

      {showModal && <ProductModal storeId={store.id} product={editing} categories={categories} onClose={() => setShowModal(false)} onSaved={() => { setShowModal(false); loadData(); }} />}
    </div>
  );
}

function ProductModal({ storeId, product, categories, onClose, onSaved }: { storeId: string; product: Product | null; categories: Category[]; onClose: () => void; onSaved: () => void }) {
  const { showToast } = useToast();
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState(product?.title || '');
  const [description, setDescription] = useState(product?.description || '');
  const [price, setPrice] = useState(product?.price?.toString() || '');
  const [stock, setStock] = useState(product?.stock?.toString() || '0');
  const [images, setImages] = useState<string[]>(product?.images || []);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [categoryId, setCategoryId] = useState(product?.category_id || '');
  const [isFreeShipping, setIsFreeShipping] = useState(product?.is_free_shipping || false);
  const [isActive, setIsActive] = useState(product?.is_active ?? true);

  const addImage = () => {
    if (!newImageUrl.trim()) return;
    setImages([...images, newImageUrl.trim()]);
    setNewImageUrl('');
  };

  const handleSave = async () => {
    if (!title.trim()) return showToast('أدخل اسم المنتج', 'error');
    if (!price || parseFloat(price) <= 0) return showToast('أدخل سعراً صحيحاً', 'error');
    if (images.length === 0) return showToast('أضف صورة واحدة على الأقل', 'error');

    setSaving(true);
    try {
      const data = {
        title: title.trim(), description: description.trim() || undefined,
        price: parseFloat(price), stock: parseInt(stock) || 0,
        images, category_id: categoryId || null,
        is_free_shipping: isFreeShipping, is_active: isActive,
      };
      if (product) { await updateProduct(product.id, data); showToast('تم تحديث المنتج', 'success'); }
      else { await createProduct({ store_id: storeId, ...data }); showToast('تمت إضافة المنتج', 'success'); }
      onSaved();
    } catch { showToast('حدث خطأ', 'error'); }
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={onClose}>
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-gray-800 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700 sticky top-0 bg-white dark:bg-gray-800 z-10">
          <h2 className="text-lg font-bold text-gray-800 dark:text-white">{product ? 'تعديل المنتج' : 'إضافة منتج'}</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"><X className="w-5 h-5 text-gray-500" /></button>
        </div>
        <div className="p-6 space-y-4">
          <div><label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">اسم المنتج</label><input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="modal-input" /></div>
          <div><label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">الوصف</label><textarea value={description} onChange={(e) => setDescription(e.target.value)} className="modal-input resize-none" rows={3} /></div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">السعر (DA)</label><input type="number" value={price} onChange={(e) => setPrice(e.target.value)} className="modal-input" dir="ltr" /></div>
            <div><label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">المخزون</label><input type="number" value={stock} onChange={(e) => setStock(e.target.value)} className="modal-input" dir="ltr" /></div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">الصور</label>
            {images.length > 0 && <div className="flex flex-wrap gap-2 mb-2">{images.map((img, i) => (
              <div key={i} className="relative"><img src={img} alt="" className="w-20 h-20 rounded-xl object-cover border border-gray-200 dark:border-gray-700" /><button onClick={() => setImages(images.filter((_, idx) => idx !== i))} className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center text-xs"><X className="w-3 h-3" /></button></div>
            ))}</div>}
            <div className="flex gap-2">
              <input type="text" value={newImageUrl} onChange={(e) => setNewImageUrl(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addImage())} className="modal-input flex-1" placeholder="رابط الصورة" dir="ltr" />
              <button onClick={addImage} className="bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl px-4 py-2.5 text-sm whitespace-nowrap">إضافة</button>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">الفئة</label>
            <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="modal-input"><option value="">بدون فئة</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          </div>
          <div className="space-y-2">
            <button type="button" onClick={() => setIsFreeShipping(!isFreeShipping)} className="flex items-center justify-between w-full p-3 rounded-xl border-2 border-gray-200 dark:border-gray-700">
              <span className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300"><Truck className="w-4 h-4" /> توصيل مجاني</span>
              {isFreeShipping ? <ToggleRight className="w-6 h-6 text-teal-600" /> : <ToggleLeft className="w-6 h-6 text-gray-400" />}
            </button>
            <button type="button" onClick={() => setIsActive(!isActive)} className="flex items-center justify-between w-full p-3 rounded-xl border-2 border-gray-200 dark:border-gray-700">
              <span className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300"><Package className="w-4 h-4" /> منتج نشط</span>
              {isActive ? <ToggleRight className="w-6 h-6 text-teal-600" /> : <ToggleLeft className="w-6 h-6 text-gray-400" />}
            </button>
          </div>
        </div>
        <div className="flex gap-3 p-6 border-t border-gray-200 dark:border-gray-700 sticky bottom-0 bg-white dark:bg-gray-800">
          <button onClick={onClose} className="flex-1 border-2 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 font-bold rounded-xl py-3 hover:bg-gray-50 dark:hover:bg-gray-700">إلغاء</button>
          <button onClick={handleSave} disabled={saving} className="flex-1 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-bold rounded-xl py-3 shadow-lg">{saving ? 'جاري...' : 'حفظ'}</button>
        </div>
      </div>
    </div>
  );
}
