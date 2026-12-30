// Lightweight JWT & formatting helpers

export function parseJwt(token) {
  if (!token) return null;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    return JSON.parse(atob(padded));
  } catch {
    return null;
  }
}

export function isTokenExpired(token) {
  const payload = parseJwt(token);
  if (!payload || !payload.exp) return true;
  return payload.exp * 1000 <= Date.now();
}

export function normalizeRole(rawRole) {
  if (!rawRole) return null;
  return String(rawRole).replace(/^ROLE_/, '').toUpperCase();
}

export function getHomePathForRole(role) {
  switch (normalizeRole(role)) {
    case 'ADMIN':
      return '/admin';
    case 'MERCHANT':
      return '/merchant';
    default:
      return '/';
  }
}

export function formatCurrency(amount) {
  const num = Number(amount ?? 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: num % 1 === 0 ? 0 : 2,
  }).format(num);
}

export function parseSizes(sizeString) {
  if (!sizeString) return ['FREE'];
  const tokens = String(sizeString)
    .split(/[,/|]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return tokens.length > 0 ? [...new Set(tokens)] : [String(sizeString).trim()];
}

const CATEGORY_PALETTES = [
  { bg: 'linear-gradient(145deg, #e7f3ef, #d2ebe2)', ink: '#0f5c47', label: 'ESSENTIALS' },
  { bg: 'linear-gradient(145deg, #eef1fa, #dce4f7)', ink: '#25428f', label: 'TECH & GEAR' },
  { bg: 'linear-gradient(145deg, #faf0e4, #f3dec6)', ink: '#8a4a12', label: 'APPAREL' },
  { bg: 'linear-gradient(145deg, #f3ebf7, #e5d5ee)', ink: '#5f2d7d', label: 'JEWELRY' },
  { bg: 'linear-gradient(145deg, #edf4e8, #dae9cf)', ink: '#325d22', label: 'LIFESTYLE' },
  { bg: 'linear-gradient(145deg, #f7eceb, #eed7d4)', ink: '#7d2f29', label: 'FEATURED' },
];

export function getCategoryVisual(category = '') {
  const key = category.toLowerCase();
  if (key.includes('electr') || key.includes('tech') || key.includes('phone') || key.includes('laptop')) {
    return CATEGORY_PALETTES[1];
  }
  if (key.includes('cloth') || key.includes('men') || key.includes('women') || key.includes('fashion') || key.includes('shirt')) {
    return CATEGORY_PALETTES[2];
  }
  if (key.includes('jewel') || key.includes('watch') || key.includes('access')) {
    return CATEGORY_PALETTES[3];
  }
  if (key.includes('home') || key.includes('sport') || key.includes('living')) {
    return CATEGORY_PALETTES[4];
  }
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) % CATEGORY_PALETTES.length;
  }
  return CATEGORY_PALETTES[Math.abs(hash) % CATEGORY_PALETTES.length];
}
