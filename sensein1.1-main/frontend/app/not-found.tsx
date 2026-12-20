import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-20 bg-[#FAF7F5]">
      <div className="max-w-md w-full text-center space-y-5 bg-white border border-border rounded-xl p-10 shadow-xs">
        <span className="text-[11px] font-bold uppercase tracking-[0.25em] text-plum">
          404 • Archive Not Found
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-charcoal">
          Page Not Found
        </h1>
        <p className="text-xs sm:text-sm text-charcoal-muted leading-relaxed">
          The formulation or collection page you requested may have been moved or is no longer active.
        </p>
        <div className="pt-2 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="px-6 py-3 bg-plum hover:bg-plum-dark text-white text-xs font-bold uppercase tracking-widest rounded-sm transition"
          >
            Return Home
          </Link>
          <Link
            href="/shop"
            className="px-6 py-3 bg-white border border-border hover:border-plum text-charcoal text-xs font-bold uppercase tracking-widest rounded-sm transition"
          >
            Explore Shop
          </Link>
        </div>
      </div>
    </div>
  );
}
