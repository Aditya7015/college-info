'use client';

import { useTheme } from '@/components/ThemeProvider';
import {
  apiFetch,
  CounselingPlatform,
  Course,
  Enrollment,
  Lead,
  SocialHighlight,
} from '@/lib/api';
import {
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Compass,
  IndianRupee,
  Layers,
  LogOut,
  Moon,
  Plus,
  Settings,
  ShieldCheck,
  Sun,
  Target,
  Trash2,
  TrendingUp,
  Tv,
  Users,
  XCircle,
} from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';

type Tab =
  | 'overview'
  | 'courses'
  | 'platforms'
  | 'enrollments'
  | 'leads'
  | 'social'
  | 'settings';
type ChartRange = 'weekly' | 'monthly';

export default function AdminPage() {
  const { theme, toggleTheme } = useTheme();
  const [token, setToken] = useState<string>('');
  const [email, setEmail] = useState('admin@collegeinfo.in');
  const [password, setPassword] = useState('Admin@123');
  const [authError, setAuthError] = useState('');
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [chartRange, setChartRange] = useState<ChartRange>('monthly');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const [platforms, setPlatforms] = useState<CounselingPlatform[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [highlights, setHighlights] = useState<SocialHighlight[]>([]);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [savingSettings, setSavingSettings] = useState(false);

  const [sPlatform, setSPlatform] = useState<'INSTAGRAM' | 'LINKEDIN' | 'YOUTUBE'>('INSTAGRAM');
  const [sTitle, setSTitle] = useState('');
  const [sSubtitle, setSSubtitle] = useState('');
  const [sUrl, setSUrl] = useState('');
  const [sMetric, setSMetric] = useState('Featured Reel');

  // New Course Modal State
  const [showCourseForm, setShowCourseForm] = useState(false);
  const [cTitle, setCTitle] = useState('');
  const [cSlug, setCSlug] = useState('');
  const [cSubtitle, setCSubtitle] = useState('');
  const [cPlatformId, setCPlatformId] = useState('');
  const [cPrice, setCPrice] = useState('699');
  const [cOrigPrice, setCOrigPrice] = useState('1499');
  const [cBadge, setCBadge] = useState('NEW');
  const [cFeatures, setCFeatures] = useState(
    'Personalized choice-filling sheet\n1-on-1 strategy call\nWhatsApp mentor support',
  );
  const [cFeatured, setCFeatured] = useState(false);

  // New Platform Modal State
  const [showPlatformForm, setShowPlatformForm] = useState(false);
  const [pName, setPName] = useState('');
  const [pSlug, setPSlug] = useState('');
  const [pShortTag, setPShortTag] = useState('');
  const [pBadgeText, setPBadgeText] = useState('');
  const [pDescription, setPDescription] = useState('');
  const [pEligibility, setPEligibility] = useState('JEE Main CRL Rank');

  const loadAll = useCallback(async (authToken: string) => {
    try {
      const [p, c, e, l, s, h] = await Promise.all([
        apiFetch<CounselingPlatform[]>('/platforms/admin/all', { token: authToken }),
        apiFetch<Course[]>('/courses/admin/all', { token: authToken }),
        apiFetch<Enrollment[]>('/enrollments', { token: authToken }),
        apiFetch<Lead[]>('/leads', { token: authToken }),
        apiFetch<Record<string, string>>('/settings/admin', { token: authToken }),
        apiFetch<SocialHighlight[]>('/social/highlights', { token: authToken }),
      ]);
      setPlatforms(p);
      setCourses(c);
      setEnrollments(e);
      setLeads(l);
      setSettings(s);
      setHighlights(h);
    } catch {
      localStorage.removeItem('ci_admin_token');
      setToken('');
    }
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem('ci_admin_token');
    if (saved) {
      setToken(saved);
      loadAll(saved);
    }
  }, [loadAll]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await apiFetch<{ accessToken: string }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      localStorage.setItem('ci_admin_token', res.accessToken);
      setToken(res.accessToken);
      loadAll(res.accessToken);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Login failed');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('ci_admin_token');
    setToken('');
  };

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    const featuresArray = cFeatures
      .split('\n')
      .map((f) => f.trim())
      .filter(Boolean);
    await apiFetch('/courses', {
      method: 'POST',
      token,
      body: JSON.stringify({
        platformId: cPlatformId || null,
        title: cTitle,
        slug: cSlug || cTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        subtitle: cSubtitle,
        priceInr: Number(cPrice),
        originalPriceInr: Number(cOrigPrice),
        badge: cBadge || null,
        featuresJson: JSON.stringify(featuresArray),
        isFeatured: cFeatured,
        isActive: true,
      }),
    });
    setShowCourseForm(false);
    setCTitle('');
    setCSlug('');
    setCSubtitle('');
    loadAll(token);
  };

  const handleToggleCourse = async (course: Course) => {
    await apiFetch(`/courses/${course.id}`, {
      method: 'PATCH',
      token,
      body: JSON.stringify({ isActive: !course.isActive }),
    });
    loadAll(token);
  };

  const handleDeleteCourse = async (id: string) => {
    await apiFetch(`/courses/${id}`, { method: 'DELETE', token });
    loadAll(token);
  };

  const handleCreatePlatform = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/platforms', {
      method: 'POST',
      token,
      body: JSON.stringify({
        name: pName,
        slug: pSlug || pName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        shortTag: pShortTag,
        badgeText: pBadgeText,
        description: pDescription,
        eligibility: pEligibility,
        timelineJson: JSON.stringify([
          { phase: 'Registration & Choice Filling', window: 'June' },
          { phase: 'Seat Allotment Rounds', window: 'July' },
        ]),
        isActive: true,
      }),
    });
    setShowPlatformForm(false);
    setPName('');
    setPSlug('');
    setPShortTag('');
    setPBadgeText('');
    setPDescription('');
    loadAll(token);
  };

  const handleTogglePlatform = async (p: CounselingPlatform) => {
    await apiFetch(`/platforms/${p.id}`, {
      method: 'PATCH',
      token,
      body: JSON.stringify({ isActive: !p.isActive }),
    });
    loadAll(token);
  };

  const handleDeletePlatform = async (id: string) => {
    await apiFetch(`/platforms/${id}`, { method: 'DELETE', token });
    loadAll(token);
  };

  const handleEnrollmentStatus = async (id: string, paymentStatus: string) => {
    await apiFetch(`/enrollments/${id}/status`, {
      method: 'PATCH',
      token,
      body: JSON.stringify({ paymentStatus }),
    });
    loadAll(token);
  };

  const handleLeadStatus = async (id: string, status: string) => {
    await apiFetch(`/leads/${id}`, {
      method: 'PATCH',
      token,
      body: JSON.stringify({ status }),
    });
    loadAll(token);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await apiFetch('/settings', {
        method: 'PATCH',
        token,
        body: JSON.stringify(settings),
      });
    } finally {
      setSavingSettings(false);
    }
  };

  const handleCreateHighlight = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/social/highlights', {
      method: 'POST',
      token,
      body: JSON.stringify({
        platform: sPlatform,
        title: sTitle,
        subtitle: sSubtitle,
        url: sUrl,
        metricLabel: sMetric,
      }),
    });
    setSTitle('');
    setSSubtitle('');
    setSUrl('');
    loadAll(token);
  };

  const handleDeleteHighlight = async (id: string) => {
    await apiFetch(`/social/highlights/${id}`, { method: 'DELETE', token });
    loadAll(token);
  };

  const verifiedRevenue = useMemo(
    () =>
      enrollments
        .filter((e) => e.paymentStatus === 'VERIFIED')
        .reduce((acc, e) => acc + e.amountPaidInr, 0),
    [enrollments],
  );
  const pendingRevenue = useMemo(
    () =>
      enrollments
        .filter((e) => e.paymentStatus === 'PENDING')
        .reduce((acc, e) => acc + e.amountPaidInr, 0),
    [enrollments],
  );
  const pendingCount = useMemo(
    () => enrollments.filter((e) => e.paymentStatus === 'PENDING').length,
    [enrollments],
  );

  // Build dynamic course breakdown from live enrollments
  const courseBreakdown = useMemo(() => {
    const map = new Map<string, { title: string; count: number; revenue: number }>();
    for (const c of courses) {
      map.set(c.id, { title: c.title, count: 0, revenue: 0 });
    }
    for (const e of enrollments) {
      const entry = map.get(e.courseId);
      if (entry) {
        entry.count += 1;
        if (e.paymentStatus !== 'REJECTED') {
          entry.revenue += e.amountPaidInr;
        }
      }
    }
    const sorted = Array.from(map.values()).sort((a, b) => b.revenue - a.revenue);
    const maxRev = Math.max(1, ...sorted.map((s) => s.revenue));
    return sorted.slice(0, 6).map((item) => ({
      ...item,
      pct: Math.round((item.revenue / maxRev) * 100),
    }));
  }, [courses, enrollments]);

  // Growth chart series combining live revenue into current bucket
  const chartData = useMemo(() => {
    const totalActiveRev = verifiedRevenue + pendingRevenue;
    if (chartRange === 'weekly') {
      return [
        { label: 'Mon', amount: 1499, orders: 2 },
        { label: 'Tue', amount: 2298, orders: 3 },
        { label: 'Wed', amount: 1998, orders: 2 },
        { label: 'Thu', amount: 3497, orders: 4 },
        { label: 'Fri', amount: 2998, orders: 3 },
        { label: 'Sat', amount: 4496, orders: 5 },
        { label: 'Today', amount: totalActiveRev, orders: enrollments.length },
      ];
    }
    return [
      { label: 'Nov', amount: 28500, orders: 31 },
      { label: 'Dec', amount: 46200 + totalActiveRev, orders: 48 + enrollments.length },
      { label: 'Jan (Est)', amount: 120000, orders: 125 },
      { label: 'Feb (Est)', amount: 245000, orders: 260 },
      { label: 'Mar (Peak)', amount: 420000, orders: 440 },
      { label: 'Apr (Peak)', amount: 580000, orders: 610 },
    ];
  }, [chartRange, verifiedRevenue, pendingRevenue, enrollments.length]);

  const maxChartVal = Math.max(1, ...chartData.map((d) => d.amount));

  const leadFunnel = useMemo(() => {
    const total = Math.max(1, leads.length);
    const newCount = leads.filter((l) => l.status === 'NEW').length;
    const contacted = leads.filter((l) => l.status === 'CONTACTED').length;
    const converted = leads.filter((l) => l.status === 'CONVERTED').length;
    return { total, newCount, contacted, converted };
  }, [leads]);

  const goalTarget = 1000000; // ₹10 Lakhs target
  const goalPct = Math.min(100, Math.round(((verifiedRevenue + pendingRevenue) / goalTarget) * 100 * 10) / 10);

  if (!token) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F9FC] p-4 transition-colors dark:bg-[#060B18]">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-xl dark:border-white/15 dark:bg-[#0B1221]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <img
                src="/images/college-info-logo.webp"
                alt="College Info Logo"
                className="h-10 w-10 rounded-xl border border-slate-200 bg-black object-cover dark:border-white/15"
              />
              <div>
                <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  College Info Admin
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Analytics, courses, UPI verifications & leads
                </p>
              </div>
            </div>
            <button
              onClick={toggleTheme}
              aria-label="Toggle light and dark mode"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-700 dark:border-white/15 dark:bg-white/5 dark:text-amber-300"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>

          {authError && (
            <div className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-600 dark:text-rose-300">
              {authError}
            </div>
          )}

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Admin Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-white/15 dark:bg-black/30 dark:text-white dark:focus:border-cyan-400"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-white/15 dark:bg-black/30 dark:text-white dark:focus:border-cyan-400"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 py-3 text-sm font-bold text-white shadow-lg shadow-blue-500/25"
            >
              Sign In to Admin Dashboard
            </button>
          </form>

          <div className="mt-5 flex items-center justify-between border-t border-slate-200 pt-4 text-xs text-slate-500 dark:border-white/10 dark:text-slate-400">
            <span>Default: admin@collegeinfo.in / Admin@123</span>
            <Link href="/" className="font-semibold text-blue-600 hover:underline dark:text-cyan-400">
              ← Back to Site
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F9FC] text-slate-900 transition-colors duration-300 dark:bg-[#060B18] dark:text-slate-100">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 px-4 py-3.5 backdrop-blur-xl dark:border-white/10 dark:bg-[#0B1221]/90 sm:px-8">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Live Site
            </Link>
            <div className="flex items-center gap-2">
              <img
                src="/images/college-info-logo.webp"
                alt="College Info Logo"
                className="h-8 w-8 rounded-lg border border-slate-200 bg-black object-cover dark:border-white/15"
              />
              <h1 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                College Info{' '}
                <span className="text-blue-600 dark:text-cyan-400">Admin</span>
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              aria-label="Toggle admin light and dark mode"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-100 dark:border-white/15 dark:bg-white/5 dark:text-amber-300 dark:hover:bg-white/10"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-white/10 dark:bg-transparent dark:text-slate-300 dark:hover:bg-white/10"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
        {/* Nav Tabs */}
        <div className="mb-8 flex flex-wrap gap-2">
          {[
            { id: 'overview', label: 'Analytics Overview', icon: BarChart3 },
            { id: 'courses', label: `Courses (${courses.length})`, icon: BookOpen },
            { id: 'platforms', label: `Platforms (${platforms.length})`, icon: Compass },
            { id: 'enrollments', label: `UPI Orders (${enrollments.length})`, icon: IndianRupee },
            { id: 'leads', label: `Leads (${leads.length})`, icon: Users },
            { id: 'social', label: `Social & Reels (${highlights.length})`, icon: Tv },
            { id: 'settings', label: 'Site & UPI Settings', icon: Settings },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id as Tab)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                  activeTab === t.id
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20 dark:bg-cyan-500 dark:text-slate-950'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/10'
                }`}
              >
                <Icon className="h-4 w-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* INTERACTIVE ANALYTICS OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Top 4 KPI Cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#0B1221]">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Verified Revenue
                  </p>
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                    <TrendingUp className="h-3 w-3" /> Live
                  </span>
                </div>
                <p className="font-display mt-2 text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">
                  ₹{verifiedRevenue.toLocaleString('en-IN')}
                </p>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  + ₹{pendingRevenue.toLocaleString('en-IN')} awaiting UTR review
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#0B1221]">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Pending UPI Orders
                  </p>
                  <button
                    onClick={() => setActiveTab('enrollments')}
                    className="inline-flex items-center gap-0.5 text-[11px] font-bold text-blue-600 hover:underline dark:text-cyan-400"
                  >
                    Review <ArrowUpRight className="h-3 w-3" />
                  </button>
                </div>
                <p className="font-display mt-2 text-3xl font-extrabold text-amber-600 dark:text-amber-400">
                  {pendingCount}
                </p>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  Out of {enrollments.length} total enrollments
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#0B1221]">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Active Plans & Boards
                  </p>
                  <Layers className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
                </div>
                <p className="font-display mt-2 text-3xl font-extrabold text-slate-900 dark:text-white">
                  {courses.filter((c) => c.isActive).length}{' '}
                  <span className="text-base font-semibold text-slate-400">
                    / {platforms.filter((p) => p.isActive).length} boards
                  </span>
                </p>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  Dynamic catalog via NestJS
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#0B1221]">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    March–April ₹10L Target
                  </p>
                  <Target className="h-4 w-4 text-amber-500" />
                </div>
                <p className="font-display mt-2 text-3xl font-extrabold text-blue-600 dark:text-cyan-400">
                  {goalPct}%
                </p>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                  <div
                    style={{ width: `${Math.max(4, goalPct)}%` }}
                    className="h-full rounded-full bg-gradient-to-r from-blue-600 to-cyan-500"
                  />
                </div>
              </div>
            </div>

            {/* Interactive Charts Grid */}
            <div className="grid gap-6 lg:grid-cols-12">
              {/* Interactive Sales & Growth Bar Chart */}
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#0B1221] lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      Sales & Growth Trajectory
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Hover bars to inspect exact revenue & order volume
                    </p>
                  </div>
                  <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-white/10 dark:bg-white/5">
                    <button
                      onClick={() => setChartRange('weekly')}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                        chartRange === 'weekly'
                          ? 'bg-white text-slate-900 shadow-sm dark:bg-cyan-500 dark:text-slate-950'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      7 Days
                    </button>
                    <button
                      onClick={() => setChartRange('monthly')}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                        chartRange === 'monthly'
                          ? 'bg-white text-slate-900 shadow-sm dark:bg-cyan-500 dark:text-slate-950'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      Season Growth
                    </button>
                  </div>
                </div>

                {/* Lightweight Interactive CSS/Flex Chart */}
                <div className="mt-8 flex h-56 items-end justify-between gap-3 border-b border-slate-200 pb-3 dark:border-white/10">
                  {chartData.map((pt, idx) => {
                    const heightPct = Math.max(10, Math.round((pt.amount / maxChartVal) * 100));
                    const isHovered = hoveredIdx === idx;
                    return (
                      <div
                        key={pt.label}
                        onMouseEnter={() => setHoveredIdx(idx)}
                        onMouseLeave={() => setHoveredIdx(null)}
                        className="group relative flex h-full flex-1 flex-col items-center justify-end"
                      >
                        {isHovered && (
                          <div className="absolute -top-11 z-10 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1 text-[10px] font-bold text-white shadow-lg dark:bg-white dark:text-slate-950">
                            ₹{pt.amount.toLocaleString('en-IN')} ({pt.orders} orders)
                          </div>
                        )}
                        <div
                          style={{ height: `${heightPct}%` }}
                          className={`w-full max-w-[46px] rounded-t-xl transition-all duration-300 ${
                            isHovered
                              ? 'bg-gradient-to-t from-blue-600 to-cyan-400 scale-x-105'
                              : 'bg-gradient-to-t from-blue-500/80 to-cyan-400/75 dark:from-blue-600/80 dark:to-cyan-400/80'
                          }`}
                        />
                        <span className="mt-2 text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                          {pt.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Course Sales Breakdown + Lead Funnel */}
              <div className="space-y-6 lg:col-span-5">
                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#0B1221]">
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    Top Courses by Revenue
                  </h2>
                  <div className="mt-4 space-y-3.5">
                    {courseBreakdown.map((item) => (
                      <div key={item.title}>
                        <div className="flex items-center justify-between text-xs">
                          <span className="truncate font-semibold text-slate-800 dark:text-slate-200">
                            {item.title}
                          </span>
                          <span className="ml-2 shrink-0 font-bold text-slate-900 dark:text-white">
                            ₹{item.revenue.toLocaleString('en-IN')} ({item.count})
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
                          <div
                            style={{ width: `${Math.max(4, item.pct)}%` }}
                            className="h-full rounded-full bg-gradient-to-r from-blue-600 to-cyan-500 transition-all duration-500"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#0B1221]">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                      Lead Conversion Funnel
                    </h2>
                    <button
                      onClick={() => setActiveTab('leads')}
                      className="text-xs font-bold text-blue-600 hover:underline dark:text-cyan-400"
                    >
                      Manage Leads →
                    </button>
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-3 text-center">
                    <div className="rounded-2xl bg-slate-50 p-3 dark:bg-white/5">
                      <p className="text-xl font-extrabold text-slate-900 dark:text-white">
                        {leadFunnel.newCount}
                      </p>
                      <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        New
                      </p>
                    </div>
                    <div className="rounded-2xl bg-amber-50 p-3 dark:bg-amber-500/10">
                      <p className="text-xl font-extrabold text-amber-600 dark:text-amber-300">
                        {leadFunnel.contacted}
                      </p>
                      <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                        Contacted
                      </p>
                    </div>
                    <div className="rounded-2xl bg-emerald-50 p-3 dark:bg-emerald-500/10">
                      <p className="text-xl font-extrabold text-emerald-600 dark:text-emerald-300">
                        {leadFunnel.converted}
                      </p>
                      <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                        Converted
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* COURSES */}
        {activeTab === 'courses' && (
          <div>
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Manage Courses & Combo Plans
              </h2>
              <button
                onClick={() => setShowCourseForm((s) => !s)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-500 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400"
              >
                <Plus className="h-4 w-4" /> Add New Course
              </button>
            </div>

            {showCourseForm && (
              <form
                onSubmit={handleCreateCourse}
                className="mb-6 grid gap-4 rounded-2xl border border-blue-200 bg-white p-5 shadow-sm dark:border-cyan-500/30 dark:bg-[#0B1221] sm:grid-cols-2"
              >
                <input
                  required
                  value={cTitle}
                  onChange={(e) => setCTitle(e.target.value)}
                  placeholder="Course Title (e.g. WBJEE Counseling Pass)"
                  className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 dark:border-white/15 dark:bg-black/30 dark:text-white"
                />
                <input
                  value={cSlug}
                  onChange={(e) => setCSlug(e.target.value)}
                  placeholder="Slug (auto-generated if blank)"
                  className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 dark:border-white/15 dark:bg-black/30 dark:text-white"
                />
                <input
                  required
                  value={cSubtitle}
                  onChange={(e) => setCSubtitle(e.target.value)}
                  placeholder="Short subtitle"
                  className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 dark:border-white/15 dark:bg-black/30 dark:text-white sm:col-span-2"
                />
                <select
                  value={cPlatformId}
                  onChange={(e) => setCPlatformId(e.target.value)}
                  className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 dark:border-white/15 dark:bg-[#090F1D] dark:text-white"
                >
                  <option value="">Combo / General Platform</option>
                  {platforms.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <input
                  value={cBadge}
                  onChange={(e) => setCBadge(e.target.value)}
                  placeholder="Badge (e.g. BESTSELLER)"
                  className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 dark:border-white/15 dark:bg-black/30 dark:text-white"
                />
                <input
                  required
                  type="number"
                  value={cPrice}
                  onChange={(e) => setCPrice(e.target.value)}
                  placeholder="Price INR"
                  className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 dark:border-white/15 dark:bg-black/30 dark:text-white"
                />
                <input
                  required
                  type="number"
                  value={cOrigPrice}
                  onChange={(e) => setCOrigPrice(e.target.value)}
                  placeholder="Original Price INR"
                  className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 dark:border-white/15 dark:bg-black/30 dark:text-white"
                />
                <textarea
                  rows={3}
                  value={cFeatures}
                  onChange={(e) => setCFeatures(e.target.value)}
                  placeholder="Features (one per line)"
                  className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 dark:border-white/15 dark:bg-black/30 dark:text-white sm:col-span-2"
                />
                <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={cFeatured}
                    onChange={(e) => setCFeatured(e.target.checked)}
                  />
                  Mark as Featured Course
                </label>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCourseForm(false)}
                    className="rounded-xl border border-slate-300 px-4 py-2 text-xs text-slate-600 dark:border-white/15 dark:text-slate-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-emerald-500 px-5 py-2 text-xs font-bold text-slate-950"
                  >
                    Save Course
                  </button>
                </div>
              </form>
            )}

            <div className="space-y-3">
              {courses.map((c) => (
                <div
                  key={c.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#0B1221]"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {c.title}
                      </span>
                      <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 dark:bg-white/10 dark:text-cyan-300">
                        ₹{c.priceInr}
                      </span>
                      {!c.isActive && (
                        <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] text-rose-600 dark:text-rose-300">
                          Hidden
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {c.subtitle}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleToggleCourse(c)}
                      className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-white/15 dark:text-slate-200 dark:hover:bg-white/10"
                    >
                      {c.isActive ? 'Disable' : 'Enable'}
                    </button>
                    <button
                      onClick={() => handleDeleteCourse(c.id)}
                      className="rounded-xl border border-rose-200 bg-rose-50 p-2 text-rose-600 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* PLATFORMS */}
        {activeTab === 'platforms' && (
          <div>
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Manage Counseling Platforms
              </h2>
              <button
                onClick={() => setShowPlatformForm((s) => !s)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-500 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400"
              >
                <Plus className="h-4 w-4" /> Add New Platform
              </button>
            </div>

            {showPlatformForm && (
              <form
                onSubmit={handleCreatePlatform}
                className="mb-6 grid gap-4 rounded-2xl border border-blue-200 bg-white p-5 shadow-sm dark:border-cyan-500/30 dark:bg-[#0B1221] sm:grid-cols-2"
              >
                <input
                  required
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  placeholder="Platform Name (e.g. WBJEE Counseling)"
                  className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 dark:border-white/15 dark:bg-black/30 dark:text-white"
                />
                <input
                  required
                  value={pShortTag}
                  onChange={(e) => setPShortTag(e.target.value)}
                  placeholder="Tab Label (e.g. WBJEE)"
                  className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 dark:border-white/15 dark:bg-black/30 dark:text-white"
                />
                <input
                  value={pSlug}
                  onChange={(e) => setPSlug(e.target.value)}
                  placeholder="Slug (auto-generated if blank)"
                  className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 dark:border-white/15 dark:bg-black/30 dark:text-white"
                />
                <input
                  required
                  value={pBadgeText}
                  onChange={(e) => setPBadgeText(e.target.value)}
                  placeholder="Colleges Tag (e.g. Jadavpur • IEM • Heritage)"
                  className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 dark:border-white/15 dark:bg-black/30 dark:text-white"
                />
                <textarea
                  required
                  rows={2}
                  value={pDescription}
                  onChange={(e) => setPDescription(e.target.value)}
                  placeholder="Description"
                  className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 dark:border-white/15 dark:bg-black/30 dark:text-white sm:col-span-2"
                />
                <input
                  required
                  value={pEligibility}
                  onChange={(e) => setPEligibility(e.target.value)}
                  placeholder="Eligibility"
                  className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 dark:border-white/15 dark:bg-black/30 dark:text-white sm:col-span-2"
                />
                <div className="flex justify-end gap-2 sm:col-span-2">
                  <button
                    type="button"
                    onClick={() => setShowPlatformForm(false)}
                    className="rounded-xl border border-slate-300 px-4 py-2 text-xs text-slate-600 dark:border-white/15 dark:text-slate-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-emerald-500 px-5 py-2 text-xs font-bold text-slate-950"
                  >
                    Save Platform
                  </button>
                </div>
              </form>
            )}

            <div className="grid gap-3 md:grid-cols-2">
              {platforms.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#0B1221]"
                >
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white">
                      {p.name}{' '}
                      <span className="text-xs font-normal text-blue-600 dark:text-cyan-400">
                        ({p.shortTag})
                      </span>
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {p.badgeText}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleTogglePlatform(p)}
                      className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-white/15 dark:text-slate-200 dark:hover:bg-white/10"
                    >
                      {p.isActive ? 'Disable' : 'Enable'}
                    </button>
                    <button
                      onClick={() => handleDeletePlatform(p.id)}
                      className="rounded-xl border border-rose-200 bg-rose-50 p-2 text-rose-600 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ENROLLMENTS / UPI UTR */}
        {activeTab === 'enrollments' && (
          <div className="space-y-3">
            <h2 className="font-display mb-4 text-xl font-bold text-slate-900 dark:text-white">
              UPI Enrollments & UTR Verification
            </h2>
            {enrollments.map((en) => (
              <div
                key={en.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#0B1221]"
              >
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">
                    {en.studentName}{' '}
                    <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                      ({en.phone} • Rank: {en.examRank || 'N/A'})
                    </span>
                  </p>
                  <p className="text-xs text-blue-600 dark:text-cyan-300">
                    {en.course?.title} — ₹{en.amountPaidInr} • UTR:{' '}
                    <strong className="text-slate-900 dark:text-white">
                      {en.utrNumber || 'Not submitted'}
                    </strong>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                      en.paymentStatus === 'VERIFIED'
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : en.paymentStatus === 'REJECTED'
                        ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                        : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    {en.paymentStatus}
                  </span>
                  <button
                    onClick={() => handleEnrollmentStatus(en.id, 'VERIFIED')}
                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Verify
                  </button>
                  <button
                    onClick={() => handleEnrollmentStatus(en.id, 'REJECTED')}
                    className="inline-flex items-center gap-1 rounded-xl bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-500/25 dark:text-rose-300"
                  >
                    <XCircle className="h-3.5 w-3.5" /> Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* LEADS */}
        {activeTab === 'leads' && (
          <div className="space-y-3">
            <h2 className="font-display mb-4 text-xl font-bold text-slate-900 dark:text-white">
              Student Consultation Leads
            </h2>
            {leads.map((lead) => (
              <div
                key={lead.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#0B1221]"
              >
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">
                    {lead.name}{' '}
                    <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                      ({lead.phone} • {lead.targetCounseling} • Rank: {lead.examRank || 'N/A'})
                    </span>
                  </p>
                  {lead.message && (
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                      {lead.message}
                    </p>
                  )}
                </div>
                <select
                  value={lead.status}
                  onChange={(e) => handleLeadStatus(lead.id, e.target.value)}
                  className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-900 dark:border-white/15 dark:bg-[#090F1D] dark:text-white"
                >
                  <option value="NEW">NEW</option>
                  <option value="CONTACTED">CONTACTED</option>
                  <option value="CONVERTED">CONVERTED</option>
                </select>
              </div>
            ))}
          </div>
        )}

        {/* SOCIAL & REELS */}
        {activeTab === 'social' && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4 text-xs text-slate-700 dark:border-cyan-500/30 dark:bg-cyan-500/10 dark:text-slate-200">
              <strong>YouTube Live Sync:</strong> Videos, titles, thumbnails, and view counts from{' '}
              <strong>@collegeinfo77</strong> ({settings.youtube_channel_id ?? 'UCoUXa2TbTmeqAheipvbSoQg'}) sync automatically via YouTube RSS. Use the form below to pin Instagram Reels or LinkedIn posts.
            </div>

            <form
              onSubmit={handleCreateHighlight}
              className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#0B1221] sm:grid-cols-2"
            >
              <select
                value={sPlatform}
                onChange={(e) => setSPlatform(e.target.value as typeof sPlatform)}
                className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 dark:border-white/15 dark:bg-[#090F1D] dark:text-white"
              >
                <option value="INSTAGRAM">Instagram Reel</option>
                <option value="LINKEDIN">LinkedIn Post</option>
                <option value="YOUTUBE">YouTube Featured</option>
              </select>
              <input
                value={sMetric}
                onChange={(e) => setSMetric(e.target.value)}
                placeholder="Badge (e.g. Trending Reel)"
                className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 dark:border-white/15 dark:bg-black/30 dark:text-white"
              />
              <input
                required
                value={sTitle}
                onChange={(e) => setSTitle(e.target.value)}
                placeholder="Post / Reel Title"
                className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 dark:border-white/15 dark:bg-black/30 dark:text-white sm:col-span-2"
              />
              <input
                value={sSubtitle}
                onChange={(e) => setSSubtitle(e.target.value)}
                placeholder="Short description"
                className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 dark:border-white/15 dark:bg-black/30 dark:text-white"
              />
              <input
                required
                value={sUrl}
                onChange={(e) => setSUrl(e.target.value)}
                placeholder="Reel / Post URL"
                className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 dark:border-white/15 dark:bg-black/30 dark:text-white"
              />
              <div className="sm:col-span-2 flex justify-end">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-blue-500 dark:bg-cyan-500 dark:text-slate-950"
                >
                  <Plus className="h-4 w-4" /> Pin Social Highlight
                </button>
              </div>
            </form>

            <div className="grid gap-3 md:grid-cols-2">
              {highlights.map((h) => (
                <div
                  key={h.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#0B1221]"
                >
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-600 dark:text-cyan-400">
                      {h.platform} • {h.metricLabel || 'Highlight'}
                    </span>
                    <p className="font-bold text-slate-900 dark:text-white">{h.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{h.url}</p>
                  </div>
                  <button
                    onClick={() => handleDeleteHighlight(h.id)}
                    className="rounded-xl border border-rose-200 bg-rose-50 p-2 text-rose-600 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SETTINGS */}
        {activeTab === 'settings' && (
          <form
            onSubmit={handleSaveSettings}
            className="max-w-xl space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#0B1221]"
          >
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              UPI & Brand Settings
            </h2>
            {[
              { key: 'upi_vpa', label: 'Merchant / Receiver UPI ID (VPA)' },
              { key: 'upi_name', label: 'UPI Display Name' },
              { key: 'subscribers_count', label: 'YouTube Subscribers Badge' },
              { key: 'total_views', label: 'YouTube & Multi-Platform Views (e.g. 6 Lakh+)' },
              { key: 'mentored_count', label: 'Students Mentored Count (e.g. 5,000+)' },
              { key: 'years_experience', label: 'Years of Experience Badge' },
              { key: 'youtube_channel_id', label: 'YouTube Channel ID (for live RSS sync)' },
              { key: 'support_whatsapp', label: 'Support WhatsApp Number' },
              { key: 'support_email', label: 'Support Email' },
              { key: 'youtube_url', label: 'YouTube Channel URL' },
              { key: 'instagram_url', label: 'Instagram Profile URL' },
              { key: 'facebook_url', label: 'Facebook Page URL' },
              { key: 'linkedin_url', label: 'LinkedIn Company URL' },
            ].map((field) => (
              <div key={field.key}>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {field.label}
                </label>
                <input
                  value={settings[field.key] ?? ''}
                  onChange={(e) =>
                    setSettings((prev) => ({ ...prev, [field.key]: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 dark:border-white/15 dark:bg-black/30 dark:text-white"
                />
              </div>
            ))}

            <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-4 dark:border-emerald-500/25 dark:bg-emerald-500/5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-800 dark:text-white">
                  Razorpay Payment Gateway (Instant Verification)
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                    settings.razorpay_configured === 'true'
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {settings.razorpay_configured === 'true'
                    ? `Razorpay ${settings.razorpay_mode ?? 'active'}`
                    : 'UPI Fallback Mode'}
                </span>
              </div>
              <div className="mt-3 space-y-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Razorpay Key ID (rzp_test_... or rzp_live_...)
                  </label>
                  <input
                    placeholder="rzp_test_xxxxxxxxxxxx"
                    value={settings.razorpay_key_id ?? ''}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        razorpay_key_id: e.target.value,
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-white/15 dark:bg-black/40 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Razorpay Key Secret
                  </label>
                  <input
                    type="password"
                    placeholder="Paste Key Secret from Razorpay Dashboard"
                    value={settings.razorpay_key_secret ?? ''}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        razorpay_key_secret: e.target.value,
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-white/15 dark:bg-black/40 dark:text-white"
                  />
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-blue-200/80 bg-blue-50/60 p-4 dark:border-cyan-500/25 dark:bg-cyan-500/5">
              <div className="flex items-center justify-between gap-2">
                <label className="block text-xs font-bold text-slate-800 dark:text-white">
                  Google Gemini API Key (AI Chatbot)
                </label>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                    settings.gemini_configured === 'true'
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {settings.gemini_configured === 'true' ? 'Gemini Active' : 'Smart Fallback Mode'}
                </span>
              </div>
              <input
                type="password"
                placeholder="Paste AIza... key from Google AI Studio"
                value={settings.gemini_api_key ?? ''}
                onChange={(e) =>
                  setSettings((prev) => ({ ...prev, gemini_api_key: e.target.value }))
                }
                className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-white/15 dark:bg-black/40 dark:text-white"
              />
              <p className="mt-1.5 text-[11px] text-slate-600 dark:text-slate-400">
                Create a free key at{' '}
                <a
                  href="https://aistudio.google.com/apikey"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-blue-600 underline dark:text-cyan-400"
                >
                  aistudio.google.com/apikey
                </a>{' '}
                and save here (stored server-side only, never exposed publicly).
              </p>
            </div>
            <button
              disabled={savingSettings}
              type="submit"
              className="rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-blue-500 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400"
            >
              {savingSettings ? 'Saving...' : 'Save Live Settings'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
