import { Truck, ShoppingBag, Store } from 'lucide-react';

export function Ticker() {
  const items = [
    { text: 'توصيل سريع لجميع الولايات الـ69', icon: 'truck' as const },
    { text: 'الدفع عند الاستلام في كل الجزائر', icon: 'truck' as const },
    { text: 'منتجات حقيقية من تجار موثقين', icon: 'bag' as const },
    { text: 'سوق الجزائر الإلكتروني الأول', icon: 'store' as const },
  ];

  const display = [...items, ...items, ...items];

  return (
    <div className="bg-gradient-to-l from-teal-600 to-cyan-600 text-white py-2 overflow-hidden relative" dir="ltr">
      <div className="ticker-track items-center gap-8 text-sm font-medium">
        {display.map((item, i) => (
          <span key={i} className="flex items-center gap-2 flex-shrink-0">
            {item.icon === 'truck' ? <Truck className="w-4 h-4 flex-shrink-0" /> : item.icon === 'bag' ? <ShoppingBag className="w-4 h-4 flex-shrink-0" /> : <Store className="w-4 h-4 flex-shrink-0" />}
            <span dir="rtl">{item.text}</span>
            <span className="text-white/40 flex-shrink-0">•</span>
          </span>
        ))}
      </div>
    </div>
  );
}
