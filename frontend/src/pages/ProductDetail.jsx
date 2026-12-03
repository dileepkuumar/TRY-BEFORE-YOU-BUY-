import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Heart, MapPin, ArrowLeft, Sparkles } from 'lucide-react';
import api from '../api/axios.js';
import Loader from '../components/Loader.jsx';
import ProductImage from '../components/ProductImage.jsx';
import ProductCard from '../components/ProductCard.jsx';
import { inr } from '../utils/format.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../components/Toast.jsx';

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeImg, setActiveImg] = useState(0);
  const [size, setSize] = useState('');
  const [color, setColor] = useState('');
  const [wishlisted, setWishlisted] = useState(false);
  const [similar, setSimilar] = useState([]);

  useEffect(() => {
    setLoading(true);
    api
      .get(`/products/${id}`)
      .then(({ data }) => {
        setProduct(data);
        setSize(data.sizes?.[0] || '');
        setColor(data.colors?.[0] || '');
      })
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
    api.get(`/ai/similar/${id}`).then(({ data }) => setSimilar(data.similar || [])).catch(() => {});
    if (user) {
      api.get('/wishlist').then(({ data }) => setWishlisted(data.some((w) => w.productId._id === id))).catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, user]);

  const toggleWishlist = async () => {
    if (!user) return toast.info('Log in to save items');
    try {
      if (wishlisted) {
        await api.delete(`/wishlist/${id}`);
        setWishlisted(false);
      } else {
        await api.post('/wishlist', { productId: id });
        setWishlisted(true);
        toast.success('Saved to wishlist');
      }
    } catch (err) {
      toast.error(err.message);
    }
  };

  const findStores = () => {
    const qs = new URLSearchParams();
    if (size) qs.set('size', size);
    if (color) qs.set('color', color);
    navigate(`/product/${id}/stores?${qs.toString()}`);
  };

  const selectColor = (c) => {
    setColor(c);
    setActiveImg(0); // jump back to the first photo for the newly-selected colour
  };

  if (loading) return <Loader />;
  if (!product) return <div className="py-20 text-center text-slate-500">Product not found.</div>;

  // Show photos that match the selected colour when we have them; otherwise
  // fall back to the product's default photo set.
  const galleryImages = (color && product.colorImages?.[color]?.length > 0)
    ? product.colorImages[color]
    : product.images;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <button onClick={() => navigate(-1)} className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800">
        <ArrowLeft size={16} /> Back
      </button>

      <div className="grid gap-8 lg:grid-cols-2">
        {/* Gallery */}
        <div>
          <div className="aspect-[3/4] overflow-hidden rounded-xl bg-slate-100">
            {galleryImages?.[activeImg] ? (
              <img src={galleryImages[activeImg]} alt={`${product.name} in ${color || ''}`} className="h-full w-full object-cover" />
            ) : (
              <div className="group h-full w-full"><ProductImage product={product} /></div>
            )}
          </div>
          {galleryImages?.length > 1 && (
            <div className="mt-3 flex gap-2">
              {galleryImages.map((img, i) => (
                <button key={i} onClick={() => setActiveImg(i)} className={`h-20 w-16 overflow-hidden rounded-lg border-2 ${i === activeImg ? 'border-brand-500' : 'border-transparent'}`}>
                  <img src={img} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-brand-600">{product.brand}</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">{product.name}</h1>
          <div className="mt-2 flex items-center gap-3">
            <span className="text-2xl font-bold text-slate-900">{inr(product.price)}</span>
            <span className="badge bg-slate-100 text-slate-500">{product.category}</span>
            <span className="badge bg-slate-100 text-slate-500 capitalize">{product.gender}</span>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-slate-600">{product.description}</p>

          {/* Sizes */}
          {product.sizes?.length > 0 && (
            <div className="mt-6">
              <p className="label">Size</p>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((s) => (
                  <button key={s} onClick={() => setSize(s)} className={`min-w-[3rem] rounded-lg border px-3 py-2 text-sm font-medium ${size === s ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-slate-300 text-slate-700 hover:bg-slate-50'}`}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Colours */}
          {product.colors?.length > 0 && (
            <div className="mt-5">
              <p className="label">Colour</p>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((c) => (
                  <button key={c} onClick={() => selectColor(c)} className={`rounded-lg border px-3 py-2 text-sm font-medium ${color === c ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-slate-300 text-slate-700 hover:bg-slate-50'}`}>
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <button onClick={findStores} className="btn-primary flex-1">
              <MapPin size={18} /> Find nearby stores to try
            </button>
            <button onClick={toggleWishlist} className={`btn-outline ${wishlisted ? 'text-red-500' : ''}`}>
              <Heart size={18} fill={wishlisted ? 'currentColor' : 'none'} /> {wishlisted ? 'Saved' : 'Wishlist'}
            </button>
          </div>
        </div>
      </div>

      {/* Similar */}
      {similar.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-4 flex items-center gap-2 text-xl font-bold text-slate-900">
            <Sparkles size={20} className="text-brand-600" /> Similar products
          </h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {similar.slice(0, 4).map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
