import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, MapPin, Sparkles, Camera, Store, ArrowRight } from 'lucide-react';
import api from '../api/axios.js';
import ProductCard from '../components/ProductCard.jsx';
import Loader from '../components/Loader.jsx';

export default function Home() {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/products/featured')
      .then(({ data }) => setData(data))
      .catch(() => setData({ products: [], brands: [], categories: [] }))
      .finally(() => setLoading(false));
  }, []);

  const submit = (e) => {
    e.preventDefault();
    navigate(`/search?q=${encodeURIComponent(q.trim())}`);
  };

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-700 via-brand-600 to-indigo-500 text-white">
        <div className="mx-auto max-w-7xl px-4 py-20 text-center">
          <p className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium">
            <MapPin size={14} /> Now live in Bengaluru
          </p>
          <h1 className="mx-auto max-w-3xl text-4xl font-extrabold leading-tight sm:text-5xl">
            Find it online. Try it in-store. Buy with confidence.
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-white/85">
            Discover where to physically try clothes and shoes near you — check size, fit, fabric and colour
            before you spend a rupee.
          </p>

          <form onSubmit={submit} className="mx-auto mt-8 flex max-w-2xl items-center gap-2 rounded-2xl bg-white p-2 shadow-lg">
            <Search className="ml-2 text-slate-400" size={20} />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Try ‘black shirt’, ‘white sneakers’, ‘Armani slim fit shirt’"
              className="flex-1 bg-transparent px-1 text-sm text-slate-800 outline-none"
            />
            <button type="submit" className="btn-primary">Search</button>
          </form>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-sm">
            <Link to="/image-search" className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-2 hover:bg-white/25">
              <Camera size={16} /> Search by image
            </Link>
            <Link to="/search?category=Sneakers" className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-2 hover:bg-white/25">
              <Sparkles size={16} /> Trending sneakers
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4">
        {/* Value props */}
        <section className="grid gap-4 py-12 sm:grid-cols-3">
          {[
            { icon: Search, title: 'Search any product', text: 'By name, brand, category, colour or size across top fashion brands.' },
            { icon: MapPin, title: 'See nearby stores', text: 'Real-time availability and distance to stores that stock your pick.' },
            { icon: Store, title: 'Reserve a trial', text: 'Book a date and time to walk in and try before you buy.' },
          ].map(({ icon: Icon, title, text }) => (
            <div key={title} className="card p-5">
              <span className="grid h-10 w-10 place-items-center rounded-lg bg-brand-50 text-brand-600">
                <Icon size={20} />
              </span>
              <h3 className="mt-3 font-semibold text-slate-900">{title}</h3>
              <p className="mt-1 text-sm text-slate-500">{text}</p>
            </div>
          ))}
        </section>

        {loading ? (
          <Loader />
        ) : (
          <>
            {/* Featured brands */}
            <section className="py-6">
              <h2 className="mb-4 text-xl font-bold text-slate-900">Featured brands</h2>
              <div className="flex flex-wrap gap-2.5">
                {(data?.brands || []).map((b) => (
                  <Link
                    key={b}
                    to={`/search?brand=${encodeURIComponent(b)}`}
                    className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm hover:border-brand-300 hover:text-brand-600"
                  >
                    {b}
                  </Link>
                ))}
              </div>
            </section>

            {/* Categories */}
            <section className="py-6">
              <h2 className="mb-4 text-xl font-bold text-slate-900">Shop by category</h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {(data?.categories || []).map((c) => (
                  <Link
                    key={c}
                    to={`/search?category=${encodeURIComponent(c)}`}
                    className="card flex items-center justify-between p-4 hover:border-brand-300"
                  >
                    <span className="text-sm font-medium text-slate-700">{c}</span>
                    <ArrowRight size={16} className="text-slate-400" />
                  </Link>
                ))}
              </div>
            </section>

            {/* Featured products */}
            <section className="py-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-xl font-bold text-slate-900">Popular right now</h2>
                <Link to="/search" className="text-sm font-medium text-brand-600 hover:underline">View all</Link>
              </div>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {(data?.products || []).map((p) => (
                  <ProductCard key={p._id} product={p} />
                ))}
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
