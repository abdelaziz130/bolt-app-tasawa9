import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Minus, Plus, Trash2, Store, ArrowLeft } from 'lucide-react';
import { useCart } from '@/contexts/CartContext';
import { formatPrice } from '@/lib/formatters';

export function CartPage() {
  const { items, updateQuantity, removeItem, subtotal, totalItems } = useCart();
  const navigate = useNavigate();

  if (items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <ShoppingCart className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h1 className="text-xl font-bold text-gray-800 dark:text-white mb-2">سلتك فارغة</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">لم تقم بإضافة أي منتجات بعد</p>
        <Link to="/" className="inline-flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl px-6 py-3 transition-colors">تصفح المنتجات</Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-6">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 mb-4">
        <ArrowLeft className="w-4 h-4 rotate-180" /> متابعة التسوق
      </button>

      <h1 className="text-2xl font-bold text-gray-800 dark:text-white mb-6">سلة التسوق ({totalItems})</h1>

      <div className="space-y-3 mb-6">
        {items.map((item) => (
          <div key={item.product.id} className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-4 flex gap-4">
            {item.product.images[0] ? (
              <img src={item.product.images[0]} alt="" className="w-20 h-20 rounded-xl object-cover flex-shrink-0" />
            ) : (
              <div className="w-20 h-20 rounded-xl bg-gray-100 dark:bg-gray-700 flex items-center justify-center flex-shrink-0"><Store className="w-8 h-8 text-gray-300" /></div>
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <Link to={`/product/${item.product.id}`} className="font-bold text-gray-800 dark:text-white text-sm truncate block hover:text-teal-600">{item.product.title}</Link>
                  {item.product.store && <p className="text-xs text-gray-400 mt-0.5">{item.product.store.name}</p>}
                </div>
                <button onClick={() => removeItem(item.product.id)} className="p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg flex-shrink-0">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="flex items-center justify-between mt-3">
                <div className="flex items-center gap-2">
                  <button onClick={() => updateQuantity(item.product.id, item.quantity - 1)} className="w-8 h-8 rounded-lg border-2 border-gray-200 dark:border-gray-700 flex items-center justify-center hover:bg-gray-100 dark:hover:bg-gray-700"><Minus className="w-3 h-3" /></button>
                  <span className="w-10 text-center font-bold text-gray-800 dark:text-white text-sm">{item.quantity}</span>
                  <button onClick={() => updateQuantity(item.product.id, item.quantity + 1)} className="w-8 h-8 rounded-lg border-2 border-gray-200 dark:border-gray-700 flex items-center justify-center hover:bg-gray-100 dark:hover:bg-gray-700"><Plus className="w-3 h-3" /></button>
                </div>
                <span className="font-bold text-teal-600 dark:text-teal-400">{formatPrice(Number(item.product.price) * item.quantity)}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-6">
        <div className="flex items-center justify-between mb-4">
          <span className="text-gray-600 dark:text-gray-400">المجموع الفرعي</span>
          <span className="text-xl font-bold text-gray-800 dark:text-white">{formatPrice(subtotal)}</span>
        </div>
        <p className="text-xs text-gray-400 mb-4">رسوم التوصيل تُحسب عند الدفع</p>
        <button onClick={() => navigate('/checkout')} className="w-full bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl py-3.5 shadow-lg transition-colors">
          متابعة الطلب
        </button>
      </div>
    </div>
  );
}
