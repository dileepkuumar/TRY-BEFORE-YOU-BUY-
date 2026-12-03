import { useState } from 'react';
import { Camera, Upload, Sparkles } from 'lucide-react';
import api from '../api/axios.js';
import ProductCard from '../components/ProductCard.jsx';
import Loader from '../components/Loader.jsx';
import { useToast } from '../components/Toast.jsx';

const CATEGORIES = ['Shirts', 'T-Shirts', 'Jeans', 'Trousers', 'Dresses', 'Kurtas', 'Jackets', 'Sneakers', 'Formal Shoes', 'Hoodies'];
const COLORS = ['Black', 'White', 'Blue', 'Navy', 'Grey', 'Olive', 'Maroon', 'Beige', 'Red', 'Green', 'Pink', 'Brown'];

export default function ImageSearch() {
  const toast = useToast();
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [hints, setHints] = useState({ category: '', color: '', brand: '' });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const onFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!file && !hints.category && !hints.color && !hints.brand) {
      return toast.info('Upload an image or pick at least one hint.');
    }
    setLoading(true);
    try {
      const fd = new FormData();
      if (file) fd.append('image', file);
      Object.entries(hints).forEach(([k, v]) => v && fd.append(k, v));
      const { data } = await api.post('/ai/image-search', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setResult(data);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
        <Camera className="text-brand-600" /> Search by image
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        Upload a clothing or shoe photo and we’ll find similar products you can try nearby. Add hints to sharpen results.
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[360px_1fr]">
        <form onSubmit={submit} className="card h-fit space-y-4 p-5">
          <label className="flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 text-slate-400 hover:border-brand-300">
            {preview ? (
              <img src={preview} alt="preview" className="h-full w-full rounded-xl object-contain" />
            ) : (
              <>
                <Upload />
                <span className="text-sm">Click to upload an image</span>
              </>
            )}
            <input type="file" accept="image/*" className="hidden" onChange={onFile} />
          </label>

          <div>
            <label className="label">Category hint</label>
            <select className="input" value={hints.category} onChange={(e) => setHints({ ...hints, category: e.target.value })}>
              <option value="">Auto</option>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Colour hint</label>
            <select className="input" value={hints.color} onChange={(e) => setHints({ ...hints, color: e.target.value })}>
              <option value="">Auto</option>
              {COLORS.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>

          <button disabled={loading} className="btn-primary w-full"><Sparkles size={16} /> Find matches</button>
          <p className="text-xs text-slate-400">
            Note: image recognition runs server-side via a pluggable vision service. Without a configured model,
            results use your category/colour hints.
          </p>
        </form>

        <div>
          {loading ? (
            <Loader label="Analysing image…" />
          ) : result ? (
            <>
              <div className="mb-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
                Detected — category: <b>{result.detected.category || 'n/a'}</b>, brand: <b>{result.detected.brand || 'n/a'}</b>,
                colours: <b>{result.detected.colors?.join(', ') || 'n/a'}</b>
                {!result.visionModelUsed && <span className="ml-1 text-slate-400">(hint-based)</span>}
              </div>
              {result.matches.length === 0 ? (
                <p className="text-slate-500">No matches found. Try different hints.</p>
              ) : (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                  {result.matches.map((p) => <ProductCard key={p._id} product={p} />)}
                </div>
              )}
            </>
          ) : (
            <div className="card flex h-full items-center justify-center p-12 text-center text-slate-400">
              Upload an image to see matching products.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
