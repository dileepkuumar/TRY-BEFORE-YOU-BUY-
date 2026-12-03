import { useState } from 'react';
import { ImageOff } from 'lucide-react';

// Renders <img> when a src is present and loads successfully; otherwise
// shows a neutral placeholder instead of the browser's broken-image icon.
// Used anywhere we render a single product thumbnail outside of the full
// ProductImage/gradient treatment (e.g. reservation summaries, inventory
// pickers).
export default function SafeImage({ src, alt = '', className = '' }) {
  const [broken, setBroken] = useState(false);

  if (!src || broken) {
    return (
      <div className={`flex items-center justify-center bg-slate-100 text-slate-300 ${className}`}>
        <ImageOff size={18} />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setBroken(true)}
      className={className}
    />
  );
}
