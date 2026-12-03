export default function Pagination({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null;
  const go = (p) => p >= 1 && p <= totalPages && onChange(p);

  // window of pages around current
  const pages = [];
  const start = Math.max(1, page - 2);
  const end = Math.min(totalPages, start + 4);
  for (let i = start; i <= end; i++) pages.push(i);

  return (
    <div className="mt-8 flex items-center justify-center gap-1.5">
      <button className="btn-outline px-3 py-1.5" onClick={() => go(page - 1)} disabled={page === 1}>
        Prev
      </button>
      {start > 1 && <span className="px-1 text-slate-400">…</span>}
      {pages.map((p) => (
        <button
          key={p}
          onClick={() => go(p)}
          className={`h-9 w-9 rounded-lg text-sm font-medium ${
            p === page ? 'bg-brand-600 text-white' : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          {p}
        </button>
      ))}
      {end < totalPages && <span className="px-1 text-slate-400">…</span>}
      <button className="btn-outline px-3 py-1.5" onClick={() => go(page + 1)} disabled={page === totalPages}>
        Next
      </button>
    </div>
  );
}
