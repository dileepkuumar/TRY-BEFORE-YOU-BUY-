import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import api from '../api/axios.js';
import Loader from '../components/Loader.jsx';
import ProductCard from '../components/ProductCard.jsx';
import { useToast } from '../components/Toast.jsx';

export default function Wishlist() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api
      .get('/wishlist')
      .then(({ data }) => setItems(data))
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps

  const remove = async (product) => {
    try {
      await api.delete(`/wishlist/${product._id}`);
      setItems((prev) => prev.filter((i) => i.productId._id !== product._id));
      toast.success('Removed from wishlist');
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return <Loader />;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
        <Heart className="text-red-500" /> Your wishlist
      </h1>

      {items.length === 0 ? (
        <div className="card mt-6 p-12 text-center text-slate-500">
          <p className="font-medium text-slate-700">Nothing saved yet.</p>
          <Link to="/search" className="btn-primary mt-4 inline-flex">Discover products</Link>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((i) => (
            <ProductCard key={i._id} product={i.productId} wishlisted onWishlist={remove} />
          ))}
        </div>
      )}
    </div>
  );
}
