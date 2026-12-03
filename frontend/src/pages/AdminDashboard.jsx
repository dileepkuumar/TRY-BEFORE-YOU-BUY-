import { useEffect, useState } from 'react';
import { BarChart3, Users, Store as StoreIcon, CalendarClock, Trash2, TrendingUp } from 'lucide-react';
import api from '../api/axios.js';
import Loader from '../components/Loader.jsx';
import { useToast } from '../components/Toast.jsx';

export default function AdminDashboard() {
  const toast = useToast();
  const [tab, setTab] = useState('analytics');
  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState(null);
  const [users, setUsers] = useState([]);
  const [stores, setStores] = useState([]);
  const [reservations, setReservations] = useState([]);

  const load = () => {
    setLoading(true);
    Promise.all([
      api.get('/admin/analytics'),
      api.get('/admin/users'),
      api.get('/admin/stores'),
      api.get('/admin/reservations'),
    ])
      .then(([a, u, s, r]) => {
        setAnalytics(a.data);
        setUsers(u.data);
        setStores(s.data);
        setReservations(r.data);
      })
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps

  const delUser = async (id) => {
    if (!confirm('Delete this user?')) return;
    try { await api.delete(`/admin/users/${id}`); toast.success('User deleted'); load(); }
    catch (err) { toast.error(err.message); }
  };
  const delStore = async (id) => {
    if (!confirm('Delete this store?')) return;
    try { await api.delete(`/admin/stores/${id}`); toast.success('Store deleted'); load(); }
    catch (err) { toast.error(err.message); }
  };

  const tabs = [
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'stores', label: 'Stores', icon: StoreIcon },
    { id: 'reservations', label: 'Reservations', icon: CalendarClock },
  ];

  if (loading) return <Loader />;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-bold text-slate-900">Admin dashboard</h1>

      <div className="mt-6 flex flex-wrap gap-2">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setTab(id)} className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium ${tab === id ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}`}>
            <Icon size={16} /> {label}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {tab === 'analytics' && analytics && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <Stat label="Users" value={analytics.totals.totalUsers} />
              <Stat label="Stores" value={analytics.totals.totalStores} />
              <Stat label="Products" value={analytics.totals.totalProducts} />
              <Stat label="Reservations" value={analytics.totals.totalReservations} />
            </div>
            <div className="grid gap-4 lg:grid-cols-3">
              <RankCard title="Most searched products" icon={TrendingUp} rows={analytics.mostSearched.map((p) => ({ label: `${p.brand} ${p.name}`, value: p.searchCount }))} />
              <RankCard title="Most reserved products" rows={analytics.mostReserved.map((p) => ({ label: `${p.brand} ${p.name}`, value: p.reservedCount }))} />
              <RankCard title="Most visited stores" rows={analytics.mostVisitedStores.map((s) => ({ label: `${s.storeName}`, value: s.visitsCount }))} />
            </div>
            {analytics.topQueries?.length > 0 && (
              <RankCard title="Top search queries" rows={analytics.topQueries.map((q) => ({ label: q._id, value: q.count }))} />
            )}
          </div>
        )}

        {tab === 'users' && (
          <Table head={['Name', 'Email', 'Role', '']}>
            {users.map((u) => (
              <tr key={u._id}>
                <td className="px-4 py-3 font-medium text-slate-800">{u.name}</td>
                <td className="px-4 py-3 text-slate-500">{u.email}</td>
                <td className="px-4 py-3"><span className="badge bg-slate-100 capitalize text-slate-600">{u.role.replace('_', ' ')}</span></td>
                <td className="px-4 py-3 text-right">{u.role !== 'admin' && <button onClick={() => delUser(u._id)} className="text-red-500 hover:text-red-600"><Trash2 size={16} /></button>}</td>
              </tr>
            ))}
          </Table>
        )}

        {tab === 'stores' && (
          <Table head={['Store', 'Area', 'Owner', 'Visits', '']}>
            {stores.map((s) => (
              <tr key={s._id}>
                <td className="px-4 py-3 font-medium text-slate-800">{s.storeName}</td>
                <td className="px-4 py-3 text-slate-500">{s.area}</td>
                <td className="px-4 py-3 text-slate-500">{s.ownerId?.name || '—'}</td>
                <td className="px-4 py-3">{s.visitsCount}</td>
                <td className="px-4 py-3 text-right"><button onClick={() => delStore(s._id)} className="text-red-500 hover:text-red-600"><Trash2 size={16} /></button></td>
              </tr>
            ))}
          </Table>
        )}

        {tab === 'reservations' && (
          <Table head={['Customer', 'Product', 'Store', 'When', 'Status']}>
            {reservations.map((r) => (
              <tr key={r._id}>
                <td className="px-4 py-3 text-slate-700">{r.userId?.name || '—'}</td>
                <td className="px-4 py-3 text-slate-500">{r.productId?.name || '—'}</td>
                <td className="px-4 py-3 text-slate-500">{r.storeId?.storeName || '—'}</td>
                <td className="px-4 py-3 whitespace-nowrap text-slate-500">{r.date} {r.time}</td>
                <td className="px-4 py-3"><span className="badge bg-slate-100 capitalize text-slate-600">{r.status}</span></td>
              </tr>
            ))}
          </Table>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="card p-5">
      <p className="text-sm text-slate-400">{label}</p>
      <p className="mt-1 text-3xl font-bold text-slate-900">{value}</p>
    </div>
  );
}

function RankCard({ title, rows, icon: Icon }) {
  return (
    <div className="card p-5">
      <h3 className="mb-3 flex items-center gap-2 font-semibold text-slate-800">{Icon && <Icon size={16} className="text-brand-600" />} {title}</h3>
      <ol className="space-y-2">
        {rows.length === 0 ? <p className="text-sm text-slate-400">No data yet.</p> : rows.map((r, i) => (
          <li key={i} className="flex items-center justify-between gap-2 text-sm">
            <span className="flex items-center gap-2 truncate text-slate-600"><span className="text-xs text-slate-300">{i + 1}.</span> {r.label}</span>
            <span className="font-semibold text-slate-900">{r.value}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Table({ head, children }) {
  return (
    <div className="card overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-left text-slate-500">
          <tr>{head.map((h, i) => <th key={i} className="px-4 py-3">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-slate-100">{children}</tbody>
      </table>
    </div>
  );
}
