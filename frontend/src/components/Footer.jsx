export default function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-8 text-sm text-slate-500">
        <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
          <p>© {new Date().getFullYear()} Try Before You Buy · Pilot city: Bengaluru</p>
          <p>Find it online, try it in-store, then buy with confidence.</p>
        </div>
      </div>
    </footer>
  );
}
