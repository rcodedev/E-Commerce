import { Laptop, Shirt, Gem, Home, Package } from 'lucide-react';
import { getCategoryVisual } from '../lib/format';

export function CategoryIcon({ category = '', size = 40, color }) {
  const key = category.toLowerCase();
  if (key.includes('electr') || key.includes('tech') || key.includes('phone') || key.includes('laptop')) {
    return <Laptop size={size} strokeWidth={1.6} color={color} aria-hidden="true" />;
  }
  if (key.includes('cloth') || key.includes('men') || key.includes('women') || key.includes('fashion') || key.includes('shirt')) {
    return <Shirt size={size} strokeWidth={1.6} color={color} aria-hidden="true" />;
  }
  if (key.includes('jewel') || key.includes('watch') || key.includes('access')) {
    return <Gem size={size} strokeWidth={1.6} color={color} aria-hidden="true" />;
  }
  if (key.includes('home') || key.includes('sport') || key.includes('living')) {
    return <Home size={size} strokeWidth={1.6} color={color} aria-hidden="true" />;
  }
  return <Package size={size} strokeWidth={1.6} color={color} aria-hidden="true" />;
}

export function getVisualStyle(category) {
  const v = getCategoryVisual(category);
  return { background: v.bg, color: v.ink, label: v.label };
}
