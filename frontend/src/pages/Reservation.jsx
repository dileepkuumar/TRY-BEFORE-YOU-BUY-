import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { CalendarCheck, ArrowLeft, MapPin } from 'lucide-react';
import api from '../api/axios.js';
import Loader from '../components/Loader.jsx';
import SafeImage from '../components/SafeImage.jsx';
import { inr } from '../utils/format.js';
import { useToast } from '../components/Toast.jsx';

const TIMES = ['10:30', '11:30', '12:30', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00'];

export default function Reservation() {
  const { productId, storeId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [product, setProduct] = useState(null);
  const [store, setStore] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const today = new Date().toISOString().slice(0, 10);
  const [form, setForm] = useState({ size: '', color: '', date: today, time: '11:30' });

  useEffect(() => {
    Promise.all([api.get(`/products/${productId}`), api.get(`/stores/${storeId}`)])
      .then(([{ data: p }, { data: s }]) => {
        setProduct(p);
        setStore(s);
        setForm((f) => ({ ...f, size: p.sizes?.[0] || '', color: p.colors?.[0] || '' }));
      })
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId, storeId]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post('/reservations', { productId, storeId, ...form });
      toast.success('Trial reserved! See it under My reservations.');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Loader />;
  if (!product || !store) return <div className="py-20 text-center text-slate-500">Unable to load reservation details.</div>;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <button onClick={() => navigate(-1)} className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800">
        <ArrowLeft size={16} /> Back
      </button>

      <h1 className="text-2xl font-bold text-slate-900">Reserve a trial</h1>

      <div className="mt-6 grid gap-6 md:grid-cols-[1fr_1.2fr]">
        {/* Summary */}
        <div className="card overflow-hidden">
          <SafeImage src={product.images?.[0]} alt={product.name} className="aspect-[4/3] w-full object-cover" />
          <div className="p-4">
            <p className="text-xs font-semibold uppercase text-brand-600">{product.brand}</p>
            <h2 className="mt-0.5 font-semibold text-slate-900">{product.name}</h2>
            <p className="mt-1 font-bold text-slate-900">{inr(product.price)}</p>
            <p className="mt-3 flex items-center gap-1.5 text-sm text-slate-500">
              <MapPin size={14} /> {store.storeName}, {store.area}
            </p>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={submit} className="card space-y-4 p-6">
          <div>
            <label className="label">Size</label>
            <div className="flex flex-wrap gap-2">
              {product.sizes.map((s) => (
                <button type="button" key={s} onClick={() => setForm({ ...form, size: s })} className={`min-w-[3rem] rounded-lg border px-3 py-2 text-sm font-medium ${form.size === s ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-slate-300 text-slate-700 hover:bg-slate-50'}`}>
                  {s}
                </button>
              ))}
            </div>
          </div>

          {product.colors?.length > 0 && (
            <div>
              <label className="label">Colour</label>
              <select className="input" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })}>
                {product.colors.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          )}

          <div>
            <label className="label">Date</label>
            <input type="date" min={today} required className="input" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </div>

          <div>
            <label className="label">Time slot</label>
            <div className="grid grid-cols-3 gap-2">
              {TIMES.map((t) => (
                <button type="button" key={t} onClick={() => setForm({ ...form, time: t })} className={`rounded-lg border px-2 py-2 text-sm font-medium ${form.time === t ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-slate-300 text-slate-700 hover:bg-slate-50'}`}>
                  {t}
                </button>
              ))}
            </div>
          </div>

          <button type="submit" disabled={busy} className="btn-primary w-full">
            <CalendarCheck size={18} /> {busy ? 'Reserving…' : 'Confirm reservation'}
          </button>
        </form>
      </div>
    </div>
  );
}
