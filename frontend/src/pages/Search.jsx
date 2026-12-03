import { useEffect, useState, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { SlidersHorizontal, Camera } from 'lucide-react';
import api from '../api/axios.js';
import ProductCard from '../components/ProductCard.jsx';
import Pagination from '../components/Pagination.jsx';
import Loader from '../components/Loader.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../components/Toast.jsx';

const BRANDS = ['H&M', 'Trends', 'Westside', 'Lifestyle', 'Pantaloons', 'Max', 'Armani Exchange', 'Zudio', "Levi's", 'Adidas'];
const CATEGORIES = ['Shirts', 'T-Shirts', 'Jeans', 'Trousers', 'Dresses', 'Kurtas', 'Jackets', 'Sneakers', 'Formal Shoes', 'Hoodies'];
const COLORS = ['Black', 'White', 'Blue', 'Navy', 'Grey', 'Olive', 'Maroon', 'Beige', 'Red', 'Green', 'Pink', 'Brown'];

export default function Search() {
  const [params, setParams] = useSearchParams();
  const { user } = useAuth();
  const toast = useToast();

  const [result, setResult] = useState({ items: [], total: 0, totalPages: 1, page: 1 });
  const [loading, setLoading] = useState(true);
  const [wishIds, setWishIds] = useState(new Set());

  const get = (k) => params.get(k) || '';
  const setParam = (k, v) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v);
    else next.delete(k);
    if (k !== 'page') next.delete('page'); // reset page on filter change
    setParams(next);
  };

  const fetchProducts = useCallback(() => {
    setLoading(true);
    const query = Object.fromEntries(params.entries());
    api
      .get('/products', { params: query })
      .then(({ data }) => setResult(data))
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [params, toast]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  // load wishlist ids to show filled hearts
  useEffect(() => {
    if (!user) return;
    api
      .get('/wishlist')
      .then(({ data }) => setWishIds(new Set(data.map((w) => w.productId._id))))
      .catch(() => {});
  }, [user]);

  const toggleWishlist = async (product) => {
    if (!user) return toast.info('Log in to save items to your wishlist');
    const id = product._id;
    try {
      if (wishIds.has(id)) {
        await api.delete(`/wishlist/${id}`);
        setWishIds((s) => { const n = new Set(s); n.delete(id); return n; });
      } else {
        await api.post('/wishlist', { productId: id });
        setWishIds((s) => new Set(s).add(id));
        toast.success('Added to wishlist');
      }
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Search products</h1>
          <p className="text-sm text-slate-500">
            {loading ? 'Searching…' : `${result.total} result${result.total === 1 ? '' : 's'}`}
            {get('q') && <> for “{get('q')}”</>}
          </p>
        </div>
        <Link to="/image-search" className="btn-outline w-fit"><Camera size={16} /> Search by image</Link>
      </div>

      {/* Keyword bar */}
      <div className="mb-5">
        <input
          className="input"
          placeholder="Search by name, brand or keyword…"
          defaultValue={get('q')}
          onKeyDown={(e) => e.key === 'Enter' && setParam('q', e.target.value.trim())}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        {/* Filters */}
        <aside className="card h-fit p-5">
          <div className="mb-4 flex items-center gap-2 font-semibold text-slate-800">
            <SlidersHorizontal size={18} /> Filters
          </div>

          <Filter label="Brand" value={get('brand')} options={BRANDS} onChange={(v) => setParam('brand', v)} />
          <Filter label="Category" value={get('category')} options={CATEGORIES} onChange={(v) => setParam('category', v)} />
          <Filter label="Colour" value={get('color')} options={COLORS} onChange={(v) => setParam('color', v)} />

          <div className="mt-4">
            <p className="label">Sort by</p>
            <select className="input" value={get('sort')} onChange={(e) => setParam('sort', e.target.value)}>
              <option value="">Relevance</option>
              <option value="price_asc">Price: low to high</option>
              <option value="price_desc">Price: high to low</option>
              <option value="newest">Newest</option>
              <option value="popular">Most popular</option>
            </select>
          </div>

          <button className="btn-ghost mt-4 w-full" onClick={() => setParams(new URLSearchParams())}>
            Clear all
          </button>
        </aside>

        {/* Results */}
        <section>
          {loading ? (
            <Loader />
          ) : result.items.length === 0 ? (
            <div className="card p-12 text-center text-slate-500">
              <p className="font-medium text-slate-700">No products matched your search.</p>
              <p className="mt-1 text-sm">Try removing a filter or searching a different term.</p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
                {result.items.map((p) => (
                  <ProductCard key={p._id} product={p} wishlisted={wishIds.has(p._id)} onWishlist={toggleWishlist} />
                ))}
              </div>
              <Pagination page={result.page} totalPages={result.totalPages} onChange={(p) => setParam('page', String(p))} />
            </>
          )}
        </section>
      </div>
    </div>
  );
}

function Filter({ label, value, options, onChange }) {
  return (
    <div className="mb-4">
      <p className="label">{label}</p>
      <select className="input" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">All</option>
        {options.map((o) => (
          <option key={o} value={o}>{o}</option>
        ))}
      </select>
    </div>
  );
}
