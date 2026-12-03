import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { User, CalendarClock, Sparkles, History, MapPin, X } from 'lucide-react';
import api from '../api/axios.js';
import Loader from '../components/Loader.jsx';
import ProductCard from '../components/ProductCard.jsx';
import SafeImage from '../components/SafeImage.jsx';
import { inr } from '../utils/format.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../components/Toast.jsx';

const statusTone = {
  pending: 'bg-amber-100 text-amber-700',
  confirmed: 'bg-blue-100 text-blue-700',
  completed: 'bg-green-100 text-green-700',
  cancelled: 'bg-slate-200 text-slate-500',
};

export default function Dashboard() {
  const { user, updateProfile } = useAuth();
  const toast = useToast();
  const [tab, setTab] = useState('reservations');
  const [reservations, setReservations] = useState([]);
  const [recs, setRecs] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState({ name: user?.name || '', phone: user?.phone || '' });

  const load = () => {
    setLoading(true);
    Promise.all([
      api.get('/reservations/me'),
      api.get('/ai/recommendations'),
      api.get('/wishlist/history'),
    ])
      .then(([r, rec, h]) => {
        setReservations(r.data);
        setRecs(rec.data.products || []);
        setHistory(h.data);
      })
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps

  const cancel = async (id) => {
    try {
      await api.patch(`/reservations/${id}/cancel`);
      toast.success('Reservation cancelled');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    try {
      await updateProfile(profile);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const tabs = [
    { id: 'reservations', label: 'Reservations', icon: CalendarClock },
    { id: 'recommendations', label: 'For you', icon: Sparkles },
    { id: 'history', label: 'Search history', icon: History },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-bold text-slate-900">Hi, {user?.name?.split(' ')[0]} 👋</h1>
      <p className="text-sm text-slate-500">Manage your trials, recommendations and account.</p>

      <div className="mt-6 flex flex-wrap gap-2">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setTab(id)} className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium ${tab === id ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}`}>
            <Icon size={16} /> {label}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {loading ? (
          <Loader />
        ) : tab === 'reservations' ? (
          reservations.length === 0 ? (
            <Empty text="No reservations yet." cta="Browse products" to="/search" />
          ) : (
            <div className="space-y-3">
              {reservations.map((r) => (
                <div key={r._id} className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                  <SafeImage src={r.productId?.images?.[0]} alt="" className="h-20 w-16 rounded-lg object-cover" />
                  <div className="flex-1">
                    <p className="text-xs font-semibold uppercase text-brand-600">{r.productId?.brand}</p>
                    <h3 className="font-semibold text-slate-900">{r.productId?.name}</h3>
                    <p className="mt-0.5 flex items-center gap-1 text-sm text-slate-500">
                      <MapPin size={14} /> {r.storeId?.storeName}, {r.storeId?.area}
                    </p>
                    <p className="mt-0.5 text-sm text-slate-500">
                      {r.date} at {r.time} · size {r.size}{r.color ? ` · ${r.color}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`badge capitalize ${statusTone[r.status]}`}>{r.status}</span>
                    {['pending', 'confirmed'].includes(r.status) && (
                      <button onClick={() => cancel(r._id)} className="btn-ghost text-red-500">
                        <X size={16} /> Cancel
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )
        ) : tab === 'recommendations' ? (
          recs.length === 0 ? (
            <Empty text="Search and wishlist a few items to get recommendations." cta="Start searching" to="/search" />
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {recs.map((p) => <ProductCard key={p._id} product={p} />)}
            </div>
          )
        ) : tab === 'history' ? (
          history.length === 0 ? (
            <Empty text="No searches yet." cta="Search products" to="/search" />
          ) : (
            <div className="card divide-y divide-slate-100">
              {history.map((h) => (
                <Link key={h._id} to={`/search?q=${encodeURIComponent(h.query)}`} className="flex items-center justify-between px-4 py-3 hover:bg-slate-50">
                  <span className="text-sm text-slate-700">{h.query}</span>
                  <span className="text-xs text-slate-400">{new Date(h.createdAt).toLocaleDateString()}</span>
                </Link>
              ))}
            </div>
          )
        ) : (
          <form onSubmit={saveProfile} className="card max-w-md space-y-4 p-6">
            <div>
              <label className="label">Name</label>
              <input className="input" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
            </div>
            <div>
              <label className="label">Email</label>
              <input className="input bg-slate-50" value={user?.email} disabled />
            </div>
            <div>
              <label className="label">Phone</label>
              <input className="input" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
            </div>
            <button className="btn-primary">Save changes</button>
          </form>
        )}
      </div>
    </div>
  );
}

function Empty({ text, cta, to }) {
  return (
    <div className="card p-12 text-center text-slate-500">
      <p className="font-medium text-slate-700">{text}</p>
      <Link to={to} className="btn-primary mt-4 inline-flex">{cta}</Link>
    </div>
  );
}
