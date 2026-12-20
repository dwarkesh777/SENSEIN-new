'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, X, Star, ArrowRight } from 'lucide-react';
import { fetchProducts } from '@/lib/api';

const FALLBACK_PRODUCT_IMAGE =
  'https://pub-1e34f7c8ad04488b887db702362a42a9.r2.dev/sensein/products/bxsjmi3kfmsq7jigqkfv.png';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SearchModal({ isOpen, onClose }: SearchModalProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    const focusTimer = setTimeout(() => {
      inputRef.current?.focus();
    }, 10);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setLoading(false);
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    const timer = setTimeout(async () => {
      try {
        const data = await fetchProducts({ search: trimmed });
        if (!cancelled) {
          setResults(data.products || []);
        }
      } catch (err: any) {
        if (!cancelled) {
          setResults([]);
          setError(err?.message || 'Unable to search formulations right now.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    onClose();
    router.push(`/shop?search=${encodeURIComponent(trimmed)}`);
  };

  if (!isOpen) return null;

  const popularSearches = ['Shampoo', 'Hair Mask', 'Hair Serum', 'Face Wash', "Man's Grooming", 'Hair Perfume', 'Hair Wax', 'Combo'];

  return (
    <div className="fixed inset-0 z-[110] overflow-y-auto p-4 sm:p-6 md:p-20">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Modal Dialog */}
      <div className="relative mx-auto max-w-2xl bg-white rounded-sm border border-border shadow-2xl overflow-hidden z-10 animate-in fade-in zoom-in-95 duration-200">
        {/* Search Input Bar */}
        <form onSubmit={handleSubmit} className="relative flex items-center border-b border-border px-4 py-3 bg-[#FAF7F5]">
          <Search className="w-5 h-5 text-plum flex-shrink-0" />
          <input
            ref={inputRef}
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search luxury formulations, actives, or concerns..."
            className="w-full bg-transparent px-3 py-2 text-sm text-charcoal placeholder-charcoal-muted focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="p-1 text-charcoal-muted hover:text-charcoal cursor-pointer"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </form>

        {/* Suggestions / Results */}
        <div className="p-6 max-h-[60vh] overflow-y-auto">
          {!query.trim() ? (
            <div>
              <p className="text-[11px] uppercase tracking-widest font-semibold text-charcoal-muted mb-3">
                Trending Searches
              </p>
              <div className="flex flex-wrap gap-2">
                {popularSearches.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setQuery(tag)}
                    className="px-3 py-1.5 rounded-full bg-alabaster border border-border text-xs text-charcoal hover:border-plum hover:text-plum transition cursor-pointer"
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          ) : loading ? (
            <div className="py-8 text-center text-xs text-charcoal-muted">
              Searching SENSEIN archives...
            </div>
          ) : error ? (
            <div className="py-8 text-center text-xs text-red-600">
              {error}
            </div>
          ) : results.length === 0 ? (
            <div className="py-8 text-center text-xs text-charcoal-muted">
              No matching formulation found for &ldquo;{query.trim()}&rdquo;.
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 mb-2">
                <p className="text-[11px] uppercase tracking-widest font-semibold text-charcoal-muted">
                  Found {results.length} Formulations
                </p>
                <Link
                  href={`/shop?search=${encodeURIComponent(query.trim())}`}
                  onClick={onClose}
                  className="text-[11px] font-semibold uppercase tracking-wider text-plum hover:underline"
                >
                  View all in Shop
                </Link>
              </div>
              {results.map((product) => (
                <Link
                  key={product.id || product._id || product.slug}
                  href={`/product/${encodeURIComponent(product.slug || product.id || product._id)}`}
                  onClick={onClose}
                  className="flex items-center gap-4 p-2.5 rounded hover:bg-alabaster transition group border border-transparent hover:border-border"
                >
                  <div className="w-12 h-12 bg-white rounded flex-shrink-0 p-1 border border-border">
                    <img
                      src={product.images?.[0] || FALLBACK_PRODUCT_IMAGE}
                      alt={product.name || 'SENSEIN formulation'}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-[9px] uppercase tracking-widest text-plum font-semibold block">
                      {product.category}
                    </span>
                    <h4 className="font-sans text-sm font-semibold text-charcoal group-hover:text-plum transition-colors truncate tracking-tight">
                      {product.name}
                    </h4>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs font-bold text-charcoal">
                        ₹{(Number(product.price) || 0).toLocaleString('en-IN')}
                      </span>
                      {product.rating !== undefined && product.rating !== null && (
                        <div className="flex items-center text-gold text-[11px]">
                          <Star className="w-3 h-3 fill-gold" />
                          <span className="ml-0.5 text-charcoal font-medium">{product.rating}</span>
                        </div>
                      )}
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-charcoal-muted group-hover:text-plum group-hover:translate-x-1 transition-transform" />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
