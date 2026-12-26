'use client';

import { CounselingPlatform, Course } from '@/lib/api';
import { Check, Loader2, Sparkles, Tag, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

export interface CourseEditorPayload {
  platformId: string | null;
  title: string;
  slug: string;
  subtitle: string;
  priceInr: number;
  originalPriceInr: number;
  badge: string | null;
  featuresJson: string;
  isFeatured: boolean;
  isActive: boolean;
  sortOrder: number;
}

interface CourseEditorModalProps {
  open: boolean;
  course: Course | null; // null = Create mode, Course = Edit mode
  platforms: CounselingPlatform[];
  onClose: () => void;
  onSave: (payload: CourseEditorPayload, courseId?: string) => Promise<void>;
}

function parseFeaturesToLines(featuresJson?: string): string {
  if (!featuresJson) return '';
  try {
    const parsed = JSON.parse(featuresJson);
    if (Array.isArray(parsed)) return parsed.map(String).join('\n');
  } catch {
    // ignore malformed json
  }
  return '';
}

export function CourseEditorModal({
  open,
  course,
  platforms,
  onClose,
  onSave,
}: CourseEditorModalProps) {
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [platformId, setPlatformId] = useState('');
  const [priceInr, setPriceInr] = useState('699');
  const [originalPriceInr, setOriginalPriceInr] = useState('1499');
  const [badge, setBadge] = useState('POPULAR');
  const [sortOrder, setSortOrder] = useState('10');
  const [features, setFeatures] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (course) {
      setTitle(course.title);
      setSlug(course.slug);
      setSubtitle(course.subtitle);
      setPlatformId(course.platformId ?? '');
      setPriceInr(String(course.priceInr));
      setOriginalPriceInr(String(course.originalPriceInr));
      setBadge(course.badge ?? '');
      setSortOrder(String(course.sortOrder ?? 10));
      setFeatures(parseFeaturesToLines(course.featuresJson));
      setIsFeatured(Boolean(course.isFeatured));
      setIsActive(Boolean(course.isActive));
    } else {
      setTitle('');
      setSlug('');
      setSubtitle('');
      setPlatformId('');
      setPriceInr('699');
      setOriginalPriceInr('1499');
      setBadge('NEW');
      setSortOrder('10');
      setFeatures(
        'Personalized choice-filling sheet\n1-on-1 strategy call\nWhatsApp mentor support',
      );
      setIsFeatured(false);
      setIsActive(true);
    }
  }, [open, course]);

  const discountPct = useMemo(() => {
    const p = Number(priceInr) || 0;
    const orig = Number(originalPriceInr) || 0;
    if (orig <= p || orig <= 0) return 0;
    return Math.round(((orig - p) / orig) * 100);
  }, [priceInr, originalPriceInr]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const parsedPrice = Math.max(0, Math.round(Number(priceInr)));
    const parsedOrig = Math.max(0, Math.round(Number(originalPriceInr)));
    if (Number.isNaN(parsedPrice) || Number.isNaN(parsedOrig)) {
      setError('Please enter valid numeric prices.');
      return;
    }

    const featuresArray = features
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const safeSlug =
      slug.trim() ||
      title
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');

    setSaving(true);
    try {
      await onSave(
        {
          platformId: platformId || null,
          title: title.trim(),
          slug: safeSlug,
          subtitle: subtitle.trim(),
          priceInr: parsedPrice,
          originalPriceInr: parsedOrig,
          badge: badge.trim() || null,
          featuresJson: JSON.stringify(featuresArray),
          isFeatured,
          isActive,
          sortOrder: Math.max(0, Math.round(Number(sortOrder) || 10)),
        },
        course?.id,
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save course changes');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-white/15 dark:bg-[#0B1221]">
        {/* Modal Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white/95 px-6 py-4 backdrop-blur dark:border-white/10 dark:bg-[#0B1221]/95">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600/10 text-blue-600 dark:bg-cyan-500/15 dark:text-cyan-300">
              <Sparkles className="h-4.5 w-4.5" />
            </div>
            <div>
              <h3 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
                {course ? 'Edit Product / Course Plan' : 'Create New Counseling Plan'}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {course
                  ? `Updating "${course.title}" — changes go live immediately`
                  : 'Add a new counseling product to your live storefront'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:border-white/15 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-600 dark:text-rose-300">
              {error}
            </div>
          )}

          {/* Title & Slug */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Product / Course Title *
              </label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. JoSAA + CSAB Super Combo"
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-blue-500 dark:border-white/15 dark:bg-black/30 dark:text-white dark:focus:border-cyan-400"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                URL Slug
              </label>
              <input
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="auto-generated-from-title"
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-white/15 dark:bg-black/30 dark:text-white dark:focus:border-cyan-400"
              />
            </div>
          </div>

          {/* Subtitle */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              Short Subtitle *
            </label>
            <input
              required
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="Concise one-line description shown on course cards"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-white/15 dark:bg-black/30 dark:text-white dark:focus:border-cyan-400"
            />
          </div>

          {/* Pricing Section with Live Discount Preview */}
          <div className="rounded-2xl border border-blue-200/80 bg-blue-50/50 p-4 dark:border-cyan-500/20 dark:bg-cyan-500/5">
            <div className="mb-3 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-blue-700 dark:text-cyan-300">
                <Tag className="h-3.5 w-3.5" />
                Pricing & Offer Discount
              </span>
              {discountPct > 0 && (
                <span className="rounded-full bg-emerald-500 px-2.5 py-0.5 text-[11px] font-extrabold text-white">
                  {discountPct}% OFF Shown on Card
                </span>
              )}
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Selling Price (₹ INR) *
                </label>
                <input
                  required
                  type="number"
                  min={0}
                  value={priceInr}
                  onChange={(e) => setPriceInr(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-extrabold text-slate-900 outline-none focus:border-blue-500 dark:border-white/15 dark:bg-black/40 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Original MRP (₹ INR) *
                </label>
                <input
                  required
                  type="number"
                  min={0}
                  value={originalPriceInr}
                  onChange={(e) => setOriginalPriceInr(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-blue-500 dark:border-white/15 dark:bg-black/40 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Sort Order
                </label>
                <input
                  type="number"
                  min={0}
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-white/15 dark:bg-black/40 dark:text-white"
                />
              </div>
            </div>
          </div>

          {/* Platform & Badge */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Counseling Board / Platform
              </label>
              <select
                value={platformId}
                onChange={(e) => setPlatformId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-white/15 dark:bg-[#090F1D] dark:text-white"
              >
                <option value="">Combo / Multi-Board</option>
                {platforms.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Highlight Badge
              </label>
              <input
                value={badge}
                onChange={(e) => setBadge(e.target.value)}
                placeholder="e.g. BESTSELLER, SUPER COMBO, NEW"
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-white/15 dark:bg-black/30 dark:text-white"
              />
            </div>
          </div>

          {/* Features */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              Included Features (one per line)
            </label>
            <textarea
              rows={4}
              value={features}
              onChange={(e) => setFeatures(e.target.value)}
              placeholder="Personalized choice-filling PDF&#10;1-on-1 call with mentor&#10;Round-by-round WhatsApp updates"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-white/15 dark:bg-black/30 dark:text-white"
            />
          </div>

          {/* Toggles */}
          <div className="flex flex-wrap gap-6 rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3 dark:border-white/10 dark:bg-white/[0.03]">
            <label className="flex cursor-pointer items-center gap-2.5 text-xs font-bold text-slate-800 dark:text-slate-200">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="h-4 w-4 accent-blue-600"
              />
              Mark as Featured (Popular Tag)
            </label>
            <label className="flex cursor-pointer items-center gap-2.5 text-xs font-bold text-slate-800 dark:text-slate-200">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 accent-emerald-600"
              />
              Visible on Live Website & App
            </label>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 pt-4 dark:border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100 dark:border-white/15 dark:text-slate-300 dark:hover:bg-white/10"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-5 py-2.5 text-xs font-extrabold text-white shadow-lg shadow-blue-600/25 transition hover:brightness-110 disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Check className="h-4 w-4" />
              )}
              {saving
                ? 'Saving...'
                : course
                ? 'Save Product Changes'
                : 'Create Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
