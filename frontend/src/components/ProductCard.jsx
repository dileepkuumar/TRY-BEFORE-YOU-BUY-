import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { inr } from '../utils/format.js';
import ProductImage from './ProductImage.jsx';

export default function ProductCard({ product, wishlisted = false, onWishlist }) {
  return (
    <div className="card group overflow-hidden transition hover:shadow-md">
      <Link to={`/product/${product._id}`} className="block">
        <div className="aspect-[3/4] w-full overflow-hidden bg-slate-100">
          <ProductImage product={product} />
        </div>
      </Link>
      <div className="p-3">
        <div className="flex items-start justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">{product.brand}</p>
          {onWishlist && (
            <button
              onClick={() => onWishlist(product)}
              aria-label="Toggle wishlist"
              className={`transition ${wishlisted ? 'text-red-500' : 'text-slate-300 hover:text-red-400'}`}
            >
              <Heart size={18} fill={wishlisted ? 'currentColor' : 'none'} />
            </button>
          )}
        </div>
        <Link to={`/product/${product._id}`}>
          <h3 className="mt-0.5 line-clamp-2 text-sm font-medium text-slate-800 hover:text-brand-600">
            {product.name}
          </h3>
        </Link>
        <div className="mt-2 flex items-center justify-between">
          <span className="text-base font-bold text-slate-900">{inr(product.price)}</span>
          <span className="badge bg-slate-100 text-slate-500">{product.category}</span>
        </div>
      </div>
    </div>
  );
}
