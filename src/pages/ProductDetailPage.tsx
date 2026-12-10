import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Store, Truck, ArrowLeft, Minus, Plus, MapPin, Package } from 'lucide-react';
import { getProductById } from '@/lib/db';
import { formatPrice } from '@/lib/formatters';
import { useCart } from '@/contexts/CartContext';
import { useToast } from '@/contexts/ToastContext';
import type { Product } from '@/lib/types';

export function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const { showToast } = useToast();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState(0);

  useEffect(() => {
    if (!id) return;
    getProductById(id).then((p) => {
      setProduct(p);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="flex items-center justify-center py-24"><div className="w-8 h-8 border-4 border-teal-600 border-t-transparent rounded-full animate-spin" /></div>;

  if (!product) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <Package className="w-12 h-12 text-gray-300 mx-auto mb-3" />
        <p className="text-gray-500 mb-4">المنتج غير موجود</p>
        <Link to="/" className="text-teal-600 font-bold">العودة للرئيسية</Link>
      </div>
    );
  }

  const outOfStock = product.stock <= 0;
  const images = product.images.length > 0 ? product.images : [''];

  const handleAddToCart = () => {
    if (outOfStock) return showToast('المنتج غير متوفر', 'error');
    addItem(product, quantity);
    showToast('تمت الإضافة إلى السلة', 'success');
  };

  const handleBuyNow = () => {
    if (outOfStock) return showToast('المنتج غير متوفر', 'error');
    addItem(product, quantity);
    navigate('/checkout');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-6">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 mb-4">
        <ArrowLeft className="w-4 h-4 rotate-180" /> رجوع
      </button>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Images */}
        <div>
          <div className="rounded-2xl overflow-hidden bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 aspect-square">
            {images[activeImage] ? <img src={images[activeImage]} alt={product.title} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center"><Package className="w-16 h-16 text-gray-300" /></div>}
          </div>
          {images.length > 1 && (
            <div className="flex gap-2 mt-3 overflow-x-auto">
              {images.map((img, i) => (
                <button key={i} onClick={() => setActiveImage(i)} className={`w-16 h-16 rounded-xl overflow-hidden border-2 flex-shrink-0 ${activeImage === i ? 'border-teal-600' : 'border-gray-200 dark:border-gray-700'}`}>
                  {img && <img src={img} alt="" className="w-full h-full object-cover" />}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div className="space-y-4">
          {product.store && (
            <Link to={`/store/${product.store.slug}`} className="flex items-center gap-2 p-3 rounded-xl bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
              {product.store.logo_url ? <img src={product.store.logo_url} alt="" className="w-10 h-10 rounded-lg object-cover" /> : <div className="w-10 h-10 rounded-lg bg-teal-100 dark:bg-teal-900/30 flex items-center justify-center"><Store className="w-5 h-5 text-teal-600" /></div>}
              <div>
                <p className="text-sm font-bold text-gray-800 dark:text-white">{product.store.name}</p>
                <p className="text-xs text-gray-400 flex items-center gap-1"><MapPin className="w-3 h-3" /> {product.store.wilaya}</p>
              </div>
            </Link>
          )}

          <h1 className="text-xl md:text-2xl font-bold text-gray-800 dark:text-white">{product.title}</h1>

          <div className="flex items-baseline gap-3">
            <span className="text-3xl font-bold text-teal-600 dark:text-teal-400">{formatPrice(Number(product.price))}</span>
            {product.is_free_shipping && <span className="bg-emerald-100 text-emerald-700 text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1"><Truck className="w-3 h-3" /> توصيل مجاني</span>}
          </div>

          {product.description && (
            <div className="pt-2">
              <h3 className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">الوصف</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed whitespace-pre-wrap">{product.description}</p>
            </div>
          )}

          <div className="flex items-center gap-2 text-sm text-gray-500">
            <Package className="w-4 h-4" />
            <span>المخزون: {product.stock > 0 ? `${product.stock} قطعة` : 'نفذت الكمية'}</span>
          </div>

          {/* Quantity */}
          {!outOfStock && (
            <div className="flex items-center gap-3">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">الكمية</span>
              <div className="flex items-center gap-2">
                <button onClick={() => setQuantity(Math.max(1, quantity - 1))} className="w-9 h-9 rounded-lg border-2 border-gray-200 dark:border-gray-700 flex items-center justify-center hover:bg-gray-100 dark:hover:bg-gray-700"><Minus className="w-4 h-4" /></button>
                <span className="w-12 text-center font-bold text-gray-800 dark:text-white">{quantity}</span>
                <button onClick={() => setQuantity(Math.min(product.stock, quantity + 1))} className="w-9 h-9 rounded-lg border-2 border-gray-200 dark:border-gray-700 flex items-center justify-center hover:bg-gray-100 dark:hover:bg-gray-700"><Plus className="w-4 h-4" /></button>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button onClick={handleAddToCart} disabled={outOfStock} className="flex-1 flex items-center justify-center gap-2 border-2 border-teal-600 text-teal-600 dark:text-teal-400 font-bold rounded-xl py-3 hover:bg-teal-50 dark:hover:bg-teal-900/20 disabled:opacity-50 transition-colors">
              <ShoppingCart className="w-5 h-5" /> أضف للسلة
            </button>
            <button onClick={handleBuyNow} disabled={outOfStock} className="flex-1 flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-bold rounded-xl py-3 shadow-lg transition-colors">
              اشترِ الآن
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
