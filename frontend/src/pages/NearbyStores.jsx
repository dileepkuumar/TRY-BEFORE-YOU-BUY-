import { useEffect, useState } from 'react';
import { useParams, useSearchParams, Link, useNavigate } from 'react-router-dom';
import { MapPin, Phone, Navigation, Clock, ArrowLeft, Store as StoreIcon } from 'lucide-react';
import api from '../api/axios.js';
import Loader from '../components/Loader.jsx';
import StoreMap from '../components/StoreMap.jsx';
import { getUserLocation } from '../utils/format.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../components/Toast.jsx';

export default function NearbyStores() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [loc, setLoc] = useState({ lat: 12.9716, lng: 77.5946 });
  const [product, setProduct] = useState(null);
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const userLoc = await getUserLocation();
      setLoc(userLoc);
      const query = { lat: userLoc.lat, lng: userLoc.lng };
      if (params.get('size')) query.size = params.get('size');
      if (params.get('color')) query.color = params.get('color');
      try {
        const [{ data: prod }, { data: storeData }] = await Promise.all([
          api.get(`/products/${id}`),
          api.get(`/products/${id}/stores`, { params: query }),
        ]);
        setProduct(prod);
        setStores(storeData.stores);
      } catch (err) {
        toast.error(err.message);
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const reserve = (storeId) => {
    if (!user) return navigate('/login', { state: { from: { pathname: `/reserve/${id}/${storeId}` } } });
    if (user.role !== 'customer' && user.role !== 'admin') return toast.info('Only customers can reserve trials');
    navigate(`/reserve/${id}/${storeId}`);
  };

  if (loading) return <Loader label="Finding stores near you…" />;

  const markers = stores.map((s) => ({ id: s.storeId, lat: s.latitude, lng: s.longitude, title: s.storeName }));

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <button onClick={() => navigate(-1)} className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800">
        <ArrowLeft size={16} /> Back to product
      </button>

      <h1 className="text-2xl font-bold text-slate-900">Stores near you</h1>
      {product && (
        <p className="mt-1 text-sm text-slate-500">
          Showing availability for <span className="font-medium text-slate-700">{product.name}</span>
          {params.get('size') && <> · size {params.get('size')}</>}
          {params.get('color') && <> · {params.get('color')}</>}
        </p>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_400px]">
        {/* Store list */}
        <div className="space-y-3">
          {stores.length === 0 ? (
            <div className="card p-10 text-center text-slate-500">
              <StoreIcon className="mx-auto mb-2 text-slate-300" />
              <p className="font-medium text-slate-700">No stores currently stock this exact item.</p>
              <Link to={`/product/${id}`} className="mt-3 inline-block text-sm font-medium text-brand-600 hover:underline">
                View similar products instead →
              </Link>
            </div>
          ) : (
            stores.map((s) => (
              <div key={s.storeId} className="card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-slate-900">{s.storeName}</h3>
                    <p className="mt-0.5 flex items-center gap-1 text-sm text-slate-500">
                      <MapPin size={14} /> {s.area} · {s.address}
                    </p>
                  </div>
                  <span className="badge whitespace-nowrap bg-brand-50 text-brand-700">
                    <Navigation size={12} className="mr-1" /> {s.distance} km
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                  <Info label="In stock" value={`${s.stock} pcs`} />
                  <Info label="Sizes" value={s.availableSizes.join(', ') || '—'} />
                  <Info label="Colours" value={s.availableColors.join(', ') || '—'} />
                  <Info label="Rating" value={`★ ${s.rating}`} />
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <button onClick={() => reserve(s.storeId)} className="btn-primary">Reserve a trial</button>
                  <a className="btn-outline" href={`https://www.google.com/maps/dir/?api=1&destination=${s.latitude},${s.longitude}`} target="_blank" rel="noreferrer">
                    <Navigation size={16} /> Directions
                  </a>
                  {s.phone && (
                    <a className="btn-ghost" href={`tel:${s.phone}`}>
                      <Phone size={16} /> {s.phone}
                    </a>
                  )}
                  <span className="ml-auto flex items-center gap-1 text-xs text-slate-400">
                    <Clock size={12} /> {s.openingHours}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Map */}
        <div className="lg:sticky lg:top-20 lg:self-start">
          <StoreMap center={loc} markers={markers} height={460} />
        </div>
      </div>
    </div>
  );
}

function Info({ label, value }) {
  return (
    <div className="rounded-lg bg-slate-50 px-3 py-2">
      <p className="text-xs text-slate-400">{label}</p>
      <p className="font-medium text-slate-700">{value}</p>
    </div>
  );
}
