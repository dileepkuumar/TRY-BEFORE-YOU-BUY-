import { useEffect, useState } from 'react';
import { Store, Boxes, CalendarClock, Plus, Trash2, Search } from 'lucide-react';
import api from '../api/axios.js';
import Loader from '../components/Loader.jsx';
import SafeImage from '../components/SafeImage.jsx';
import { inr } from '../utils/format.js';
import { useToast } from '../components/Toast.jsx';

const AREAS = ['Koramangala', 'Indiranagar', 'Whitefield', 'HSR Layout', 'Electronic City', 'Jayanagar', 'Rajajinagar', 'Malleshwaram', 'Yelahanka', 'Marathahalli'];
const statusTone = { pending: 'bg-amber-100 text-amber-700', confirmed: 'bg-blue-100 text-blue-700', completed: 'bg-green-100 text-green-700', cancelled: 'bg-slate-200 text-slate-500' };

export default function StoreDashboard() {
  const toast = useToast();
  const [tab, setTab] = useState('store');
  const [loading, setLoading] = useState(true);
  const [store, setStore] = useState(null);
  const [inventory, setInventory] = useState([]);
  const [reservations, setReservations] = useState([]);

  const load = () => {
    setLoading(true);
    Promise.all([
      api.get('/stores/owner/me'),
      api.get('/stores/owner/inventory'),
      api.get('/reservations/store'),
    ])
      .then(([s, inv, res]) => {
        setStore(s.data);
        setInventory(inv.data);
        setReservations(res.data);
      })
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps

  const setStatus = async (id, status) => {
    try {
      await api.patch(`/reservations/${id}/status`, { status });
      toast.success(`Marked ${status}`);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const tabs = [
    { id: 'store', label: 'My store', icon: Store },
    { id: 'inventory', label: 'Inventory', icon: Boxes },
    { id: 'reservations', label: 'Reservations', icon: CalendarClock },
  ];

  if (loading) return <Loader />;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-bold text-slate-900">Store dashboard</h1>
      <p className="text-sm text-slate-500">{store ? store.storeName : 'Set up your store to start listing inventory.'}</p>

      <div className="mt-6 flex flex-wrap gap-2">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setTab(id)} className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium ${tab === id ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}`}>
            <Icon size={16} /> {label}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {tab === 'store' && <StoreForm store={store} onSaved={load} />}
        {tab === 'inventory' && (store ? <Inventory store={store} inventory={inventory} onChanged={load} /> : <NeedStore />)}
        {tab === 'reservations' && (
          reservations.length === 0 ? (
            <div className="card p-12 text-center text-slate-500">No reservations at your store yet.</div>
          ) : (
            <div className="overflow-x-auto card">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">When</th>
                    <th className="px-4 py-3">Size</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {reservations.map((r) => (
                    <tr key={r._id}>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-800">{r.userId?.name}</p>
                        <p className="text-xs text-slate-400">{r.userId?.email}{r.userId?.phone ? ` · ${r.userId.phone}` : ''}</p>
                      </td>
                      <td className="px-4 py-3">{r.productId?.name}</td>
                      <td className="px-4 py-3 whitespace-nowrap">{r.date} {r.time}</td>
                      <td className="px-4 py-3">{r.size}</td>
                      <td className="px-4 py-3"><span className={`badge capitalize ${statusTone[r.status]}`}>{r.status}</span></td>
                      <td className="px-4 py-3">
                        <div className="flex gap-1.5">
                          {r.status === 'pending' && <button onClick={() => setStatus(r._id, 'confirmed')} className="btn-ghost px-2 py-1 text-blue-600">Confirm</button>}
                          {['pending', 'confirmed'].includes(r.status) && <button onClick={() => setStatus(r._id, 'completed')} className="btn-ghost px-2 py-1 text-green-600">Complete</button>}
                          {r.status !== 'cancelled' && r.status !== 'completed' && <button onClick={() => setStatus(r._id, 'cancelled')} className="btn-ghost px-2 py-1 text-red-500">Cancel</button>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
      </div>
    </div>
  );
}

function NeedStore() {
  return <div className="card p-12 text-center text-slate-500">Create your store first (in the “My store” tab).</div>;
}

function StoreForm({ store, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState({
    storeName: store?.storeName || '', brand: store?.brand || '', address: store?.address || '',
    area: store?.area || 'Koramangala', latitude: store?.latitude ?? 12.9716, longitude: store?.longitude ?? 77.5946,
    phone: store?.phone || '', openingHours: store?.openingHours || '10:00 AM - 9:00 PM',
  });
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (store) await api.put('/stores/owner', form);
      else await api.post('/stores/owner', form);
      toast.success('Store saved');
      onSaved();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="card grid max-w-2xl gap-4 p-6 sm:grid-cols-2">
      <div className="sm:col-span-2"><label className="label">Store name</label><input required className="input" value={form.storeName} onChange={(e) => setForm({ ...form, storeName: e.target.value })} /></div>
      <div><label className="label">Primary brand</label><input className="input" value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} /></div>
      <div><label className="label">Area</label><select className="input" value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })}>{AREAS.map((a) => <option key={a}>{a}</option>)}</select></div>
      <div className="sm:col-span-2"><label className="label">Address</label><input required className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
      <div><label className="label">Latitude</label><input type="number" step="any" required className="input" value={form.latitude} onChange={(e) => setForm({ ...form, latitude: parseFloat(e.target.value) })} /></div>
      <div><label className="label">Longitude</label><input type="number" step="any" required className="input" value={form.longitude} onChange={(e) => setForm({ ...form, longitude: parseFloat(e.target.value) })} /></div>
      <div><label className="label">Phone</label><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
      <div><label className="label">Opening hours</label><input className="input" value={form.openingHours} onChange={(e) => setForm({ ...form, openingHours: e.target.value })} /></div>
      <div className="sm:col-span-2"><button disabled={busy} className="btn-primary">{busy ? 'Saving…' : store ? 'Update store' : 'Create store'}</button></div>
    </form>
  );
}

function Inventory({ inventory, onChanged }) {
  const toast = useToast();
  const [q, setQ] = useState('');
  const [results, setResults] = useState([]);
  const [picked, setPicked] = useState(null);
  const [row, setRow] = useState({ size: '', color: '', stock: 5 });

  const search = async (e) => {
    e.preventDefault();
    if (!q.trim()) return;
    try {
      const { data } = await api.get('/products', { params: { q, limit: 6 } });
      setResults(data.items);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const add = async (e) => {
    e.preventDefault();
    try {
      await api.post('/stores/owner/inventory', { productId: picked._id, ...row });
      toast.success('Inventory saved');
      setPicked(null);
      setResults([]);
      setQ('');
      onChanged();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const del = async (id) => {
    try {
      await api.delete(`/stores/owner/inventory/${id}`);
      toast.success('Removed');
      onChanged();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <NewProductForm onCreated={onChanged} />

      <div className="card p-5">
        <h3 className="mb-3 flex items-center gap-2 font-semibold text-slate-800"><Plus size={18} /> Add / update stock</h3>
        <p className="mb-3 text-sm text-slate-500">Search an existing product to stock it. To add a brand-new product, use “Create new product” above first.</p>
        <form onSubmit={search} className="flex gap-2">
          <input className="input" placeholder="Search a product to stock…" value={q} onChange={(e) => setQ(e.target.value)} />
          <button className="btn-outline"><Search size={16} /></button>
        </form>

        {results.length > 0 && !picked && (
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {results.map((p) => (
              <button key={p._id} onClick={() => { setPicked(p); setRow({ size: p.sizes?.[0] || '', color: p.colors?.[0] || '', stock: 5 }); }} className="flex items-center gap-3 rounded-lg border border-slate-200 p-2 text-left hover:border-brand-300">
                <SafeImage src={p.images?.[0]} alt="" className="h-12 w-10 rounded object-cover" />
                <div><p className="text-sm font-medium text-slate-800">{p.name}</p><p className="text-xs text-slate-400">{p.brand} · {inr(p.price)}</p></div>
              </button>
            ))}
          </div>
        )}

        {picked && (
          <form onSubmit={add} className="mt-4 grid gap-3 sm:grid-cols-4">
            <div className="sm:col-span-4 text-sm text-slate-600">Stocking: <span className="font-medium">{picked.name}</span></div>
            <div><label className="label">Size</label><select className="input" value={row.size} onChange={(e) => setRow({ ...row, size: e.target.value })}>{picked.sizes.map((s) => <option key={s}>{s}</option>)}</select></div>
            <div><label className="label">Colour</label><select className="input" value={row.color} onChange={(e) => setRow({ ...row, color: e.target.value })}>{picked.colors.map((c) => <option key={c}>{c}</option>)}</select></div>
            <div><label className="label">Stock</label><input type="number" min="0" className="input" value={row.stock} onChange={(e) => setRow({ ...row, stock: Number(e.target.value) })} /></div>
            <div className="flex items-end gap-2"><button className="btn-primary">Save</button><button type="button" onClick={() => setPicked(null)} className="btn-ghost">Cancel</button></div>
          </form>
        )}
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-slate-500">
            <tr><th className="px-4 py-3">Product</th><th className="px-4 py-3">Size</th><th className="px-4 py-3">Colour</th><th className="px-4 py-3">Stock</th><th className="px-4 py-3"></th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {inventory.length === 0 ? (
              <tr><td colSpan="5" className="px-4 py-8 text-center text-slate-400">No inventory yet.</td></tr>
            ) : inventory.map((i) => (
              <tr key={i._id}>
                <td className="px-4 py-3">{i.productId?.name || '—'}</td>
                <td className="px-4 py-3">{i.size}</td>
                <td className="px-4 py-3">{i.color}</td>
                <td className="px-4 py-3">{i.stock}</td>
                <td className="px-4 py-3 text-right"><button onClick={() => del(i._id)} className="text-red-500 hover:text-red-600"><Trash2 size={16} /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const CATEGORY_OPTIONS = ['Shirts', 'T-Shirts', 'Jeans', 'Trousers', 'Dresses', 'Kurtas', 'Jackets', 'Sneakers', 'Formal Shoes', 'Hoodies'];
const COLOR_OPTIONS = ['Black', 'White', 'Blue', 'Navy', 'Grey', 'Olive', 'Maroon', 'Beige', 'Red', 'Green', 'Pink', 'Brown'];
const SIZE_OPTIONS = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '28', '30', '32', '34', '36', '38', '6', '7', '8', '9', '10', '11'];

// Lets a store owner create a brand-new product that doesn't exist in the catalogue yet.
function NewProductForm({ onCreated }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    name: '', brand: '', category: 'T-Shirts', gender: 'unisex',
    price: '', image: '', description: '', sizes: [], colors: [],
  });

  const toggle = (field, value) =>
    setForm((f) => ({
      ...f,
      [field]: f[field].includes(value) ? f[field].filter((x) => x !== value) : [...f[field], value],
    }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.brand || !form.price) return toast.error('Name, brand and price are required');
    if (form.sizes.length === 0) return toast.error('Pick at least one size');
    if (form.colors.length === 0) return toast.error('Pick at least one colour');
    setBusy(true);
    try {
      await api.post('/products', {
        name: form.name,
        brand: form.brand,
        category: form.category,
        gender: form.gender,
        price: Number(form.price),
        description: form.description,
        images: form.image ? [form.image] : [],
        sizes: form.sizes,
        colors: form.colors,
      });
      toast.success('Product created! You can now search and stock it below.');
      setForm({ name: '', brand: '', category: 'T-Shirts', gender: 'unisex', price: '', image: '', description: '', sizes: [], colors: [] });
      setOpen(false);
      onCreated();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (!open) {
    return (
      <div className="card flex items-center justify-between p-5">
        <div>
          <h3 className="flex items-center gap-2 font-semibold text-slate-800"><Plus size={18} /> Create new product</h3>
          <p className="text-sm text-slate-500">Add a brand-new item that isn’t in the catalogue yet (e.g. a new brand or design).</p>
        </div>
        <button onClick={() => setOpen(true)} className="btn-primary">New product</button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="card space-y-4 p-6">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 font-semibold text-slate-800"><Plus size={18} /> Create new product</h3>
        <button type="button" onClick={() => setOpen(false)} className="btn-ghost">Cancel</button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">Product name *</label>
          <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Team Spirit Oversized T-Shirt" />
        </div>
        <div>
          <label className="label">Brand *</label>
          <input className="input" value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} placeholder="e.g. Team Spirit" />
        </div>
        <div>
          <label className="label">Category</label>
          <select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
            {CATEGORY_OPTIONS.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Gender</label>
          <select className="input" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
            <option value="unisex">Unisex</option>
            <option value="men">Men</option>
            <option value="women">Women</option>
          </select>
        </div>
        <div>
          <label className="label">Price (₹) *</label>
          <input type="number" min="0" className="input" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="e.g. 1499" />
        </div>
        <div>
          <label className="label">Image URL (optional)</label>
          <input className="input" value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} placeholder="https://…" />
        </div>
      </div>

      <div>
        <label className="label">Description (optional)</label>
        <input className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      </div>

      <div>
        <label className="label">Available sizes *</label>
        <div className="flex flex-wrap gap-2">
          {SIZE_OPTIONS.map((s) => (
            <button type="button" key={s} onClick={() => toggle('sizes', s)}
              className={`min-w-[3rem] rounded-lg border px-3 py-1.5 text-sm font-medium ${form.sizes.includes(s) ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-slate-300 text-slate-700 hover:bg-slate-50'}`}>
              {s}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="label">Available colours *</label>
        <div className="flex flex-wrap gap-2">
          {COLOR_OPTIONS.map((c) => (
            <button type="button" key={c} onClick={() => toggle('colors', c)}
              className={`rounded-lg border px-3 py-1.5 text-sm font-medium ${form.colors.includes(c) ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-slate-300 text-slate-700 hover:bg-slate-50'}`}>
              {c}
            </button>
          ))}
        </div>
      </div>

      <button disabled={busy} className="btn-primary">{busy ? 'Creating…' : 'Create product'}</button>
    </form>
  );
}
