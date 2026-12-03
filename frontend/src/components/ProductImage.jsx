import { useState } from 'react';

// A deterministic, tasteful gradient derived from the brand name, so every brand
// gets a consistent look without using any copyrighted logo.
function gradientFor(text = '') {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) % 360;
  const h2 = (h + 40) % 360;
  return `linear-gradient(135deg, hsl(${h} 55% 42%), hsl(${h2} 60% 30%))`;
}

function initials(brand = '') {
  const parts = brand.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

// Shows the real product image if one is provided; otherwise a designed
// brand placeholder (initials badge + brand + category on a gradient).
export default function ProductImage({ product, className = '' }) {
  const [broken, setBroken] = useState(false);
  const realImg = product.images?.[0];

  if (realImg && !broken) {
    return (
      <img
        src={realImg}
        alt={product.name}
        loading="lazy"
        onError={() => setBroken(true)}
        className={`h-full w-full object-cover transition group-hover:scale-105 ${className}`}
      />
    );
  }

  return (
    <div
      className="relative flex h-full w-full flex-col items-center justify-center text-white transition group-hover:scale-105"
      style={{ background: gradientFor(product.brand) }}
    >
      <div className="grid h-16 w-16 place-items-center rounded-2xl bg-white/15 text-xl font-extrabold tracking-wide backdrop-blur-sm ring-1 ring-white/25">
        {initials(product.brand)}
      </div>
      <p className="mt-3 px-3 text-center text-sm font-semibold leading-tight drop-shadow-sm">{product.brand}</p>
      <p className="mt-0.5 text-[11px] uppercase tracking-widest text-white/70">{product.category}</p>
    </div>
  );
}
