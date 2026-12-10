import { Link } from 'react-router-dom';
import { ShoppingCart, Store, Truck } from 'lucide-react';
import type { Product } from '@/lib/types';
import { formatPrice } from '@/lib/formatters';
import { useCart } from '@/contexts/CartContext';
import { useToast } from '@/contexts/ToastContext';

export function ProductCard({ product }: { product: Product }) {
  const { addItem } = useCart();
  const { showToast } = useToast();

  const outOfStock = product.stock <= 0;
  const imageUrl = product.images[0] || '';

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (outOfStock) {
      showToast('هذا المنتج غير متوفر حالياً', 'error');
      return;
    }
    addItem(product, 1);
    showToast('تمت إضافة المنتج إلى السلة', 'success');
  };

  return (
    <Link
      to={`/product/${product.id}`}
      className="group relative flex flex-col rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
    >
      <div className="relative aspect-square overflow-hidden bg-gray-100 dark:bg-gray-900">
        {imageUrl ? (
          <img src={imageUrl} alt={product.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" loading="lazy" />
        ) : (
          <div className="w-full h-full flex items-center justify-center"><Store className="w-12 h-12 text-gray-300" /></div>
        )}
        <div className="absolute top-3 right-3 flex flex-col gap-1.5">
          {product.is_free_shipping && (
            <span className="bg-emerald-500 text-white text-xs font-bold px-2.5 py-1 rounded-full shadow-md">توصيل مجاني</span>
          )}
          {outOfStock && (
            <span className="bg-gray-700 text-white text-xs font-bold px-2.5 py-1 rounded-full shadow-md">نفذت الكمية</span>
          )}
        </div>
      </div>

      <div className="flex flex-col flex-1 p-4 gap-2">
        {product.store && (
          <p className="text-xs text-gray-400 flex items-center gap-1"><Store className="w-3 h-3" /> {product.store.name}</p>
        )}
        <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-100 line-clamp-2 group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors">
          {product.title}
        </h3>
        <div className="flex items-baseline gap-2 mt-auto">
          <span className="text-lg font-bold text-teal-600 dark:text-teal-400">{formatPrice(Number(product.price))}</span>
        </div>
        <button
          onClick={handleAddToCart}
          disabled={outOfStock}
          className="mt-2 flex items-center justify-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:bg-gray-300 disabled:dark:bg-gray-700 disabled:cursor-not-allowed text-white text-sm font-semibold py-2.5 transition-colors"
        >
          <ShoppingCart className="w-4 h-4" />
          {outOfStock ? 'غير متوفر' : 'أضف إلى السلة'}
        </button>
      </div>
    </Link>
  );
}
