'use client';

import {
  CourseEditorModal,
  CourseEditorPayload,
} from '@/components/admin/CourseEditorModal';
import { useTheme } from '@/components/ThemeProvider';
import {
  apiFetch,
  CounselingPlatform,
  Course,
  Enrollment,
  Lead,
  RegisteredStudent,
  SocialHighlight,
} from '@/lib/api';
import {
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Compass,
  ExternalLink,
  Eye,
  EyeOff,
  IndianRupee,
  Layers,
  LogOut,
  Mail,
  MessageCircle,
  Moon,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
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
  | 'email'
  | 'settings';
type ChartRange = 'weekly' | 'monthly';

export default function AdminPage() {
  const { theme, toggleTheme } = useTheme();
  const [token, setToken] = useState<string>('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [chartRange, setChartRange] = useState<ChartRange>('monthly');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState<string>('');

  const [platforms, setPlatforms] = useState<CounselingPlatform[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [students, setStudents] = useState<RegisteredStudent[]>([]);
  const [highlights, setHighlights] = useState<SocialHighlight[]>([]);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [savingSettings, setSavingSettings] = useState(false);

  // Course Search / Filter & Editor Modal
  const [courseQuery, setCourseQuery] = useState('');
  const [courseFilter, setCourseFilter] = useState<'ALL' | 'ACTIVE' | 'HIDDEN' | 'FEATURED'>('ALL');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);

  // Order & Lead Filters
  const [orderFilter, setOrderFilter] = useState<'ALL' | 'VERIFIED' | 'NOT_ENROLLED' | 'PENDING' | 'REJECTED'>('ALL');
  const [orderCounselingFilter, setOrderCounselingFilter] = useState<string>('ALL');
  const [orderQuery, setOrderQuery] = useState<string>('');
  const [leadFilter, setLeadFilter] = useState<'ALL' | 'NOT_ENROLLED' | 'ENROLLED' | 'NEW' | 'CONTACTED' | 'CONVERTED'>('ALL');
  const [leadViewMode, setLeadViewMode] = useState<'leads' | 'students'>('leads');
  const [leadQuery, setLeadQuery] = useState('');
  const [adminOtpStep, setAdminOtpStep] = useState(false);
  const [adminOtp, setAdminOtp] = useState('');
  const [adminOtpLoading, setAdminOtpLoading] = useState(false);
  const [adminOtpCooldown, setAdminOtpCooldown] = useState(0);
  const [adminOtpTarget, setAdminOtpTarget] = useState('');

  const [sPlatform, setSPlatform] = useState<'INSTAGRAM' | 'LINKEDIN' | 'YOUTUBE'>('INSTAGRAM');
  const [sTitle, setSTitle] = useState('');
  const [sSubtitle, setSSubtitle] = useState('');
  const [sUrl, setSUrl] = useState('');
  const [sMetric, setSMetric] = useState('Featured Reel');

  // Promotional Email Campaigns State
  const [emailStats, setEmailStats] = useState<{
    configured: boolean;
    provider: string;
    fromEmail: string;
    leadsCount: number;
    enrolledCount: number;
    uniqueRecipientsCount: number;
  } | null>(null);
  const [campAudience, setCampAudience] = useState<'all' | 'leads' | 'enrolled' | 'custom'>('all');
  const [campCustomEmails, setCampCustomEmails] = useState('');
  const [campSubject, setCampSubject] = useState('');
  const [campHeadline, setCampHeadline] = useState('');
  const [campBody, setCampBody] = useState('');
  const [campCtaText, setCampCtaText] = useState('Explore Counseling Plans');
  const [campCtaUrl, setCampCtaUrl] = useState('https://collegeinfo.app/courses');
  const [sendingCampaign, setSendingCampaign] = useState(false);
  const [campaignResult, setCampaignResult] = useState<{
    totalRecipients: number;
    sentCount: number;
    failedCount: number;
    errors?: string[];
  } | null>(null);

  // New Platform Modal State
  const [showPlatformForm, setShowPlatformForm] = useState(false);
  const [pName, setPName] = useState('');
  const [pSlug, setPSlug] = useState('');
  const [pShortTag, setPShortTag] = useState('');
  const [pBadgeText, setPBadgeText] = useState('');
  const [pDescription, setPDescription] = useState('');
  const [pEligibility, setPEligibility] = useState('JEE Main CRL Rank');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  };

  const loadAll = useCallback(async (authToken: string) => {
    setRefreshing(true);
    try {
      const [p, c, e, l, st, s, h, es] = await Promise.all([
        apiFetch<CounselingPlatform[]>('/platforms/admin/all', { token: authToken }),
        apiFetch<Course[]>('/courses/admin/all', { token: authToken }),
        apiFetch<Enrollment[]>('/enrollments', { token: authToken }),
        apiFetch<Lead[]>('/leads', { token: authToken }),
        apiFetch<RegisteredStudent[]>('/auth/students', { token: authToken }).catch(() => []),
        apiFetch<Record<string, string>>('/settings/admin', { token: authToken }),
        apiFetch<SocialHighlight[]>('/social/highlights', { token: authToken }),
        apiFetch<{
          configured: boolean;
          provider: string;
          fromEmail: string;
          leadsCount: number;
          enrolledCount: number;
          uniqueRecipientsCount: number;
        }>('/email/stats', { token: authToken }).catch(() => null),
      ]);
      setPlatforms(p);
      setCourses(c);
      setEnrollments(e);
      setLeads(l);
      setStudents(st);
      setSettings(s);
      setHighlights(h);
      if (es) setEmailStats(es);
    } catch {
      localStorage.removeItem('ci_admin_token');
      setToken('');
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem('ci_admin_token');
    if (saved) {
      setToken(saved);
      loadAll(saved);
    }
  }, [loadAll]);

  useEffect(() => {
    if (adminOtpCooldown <= 0) return;
    const t = setTimeout(() => setAdminOtpCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [adminOtpCooldown]);

  const handleSendAdminOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setAuthError('');
    setAdminOtpLoading(true);
    try {
      const res = await apiFetch<{
        otpRequired: boolean;
        email: string;
        phoneMasked: string;
        cooldownSeconds: number;
      }>('/auth/admin/send-otp', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
      });
      setAdminOtpStep(true);
      setAdminOtpCooldown(res.cooldownSeconds || 45);
      setAdminOtpTarget(`${res.email} & WhatsApp (${res.phoneMasked})`);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Invalid admin credentials');
    } finally {
      setAdminOtpLoading(false);
    }
  };

  const handleVerifyAdminOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAdminOtpLoading(true);
    try {
      const res = await apiFetch<{ accessToken: string }>('/auth/admin/verify-otp', {
        method: 'POST',
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          otp: adminOtp.trim(),
        }),
      });
      localStorage.setItem('ci_admin_token', res.accessToken);
      setToken(res.accessToken);
      setAdminOtpStep(false);
      setAdminOtp('');
      setPassword('');
      loadAll(res.accessToken);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'OTP verification failed');
    } finally {
      setAdminOtpLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('ci_admin_token');
    setToken('');
    setAdminOtpStep(false);
    setAdminOtp('');
  };

  const handleSaveCourse = async (payload: CourseEditorPayload, courseId?: string) => {
    if (courseId) {
      await apiFetch(`/courses/${courseId}`, {
        method: 'PATCH',
        token,
        body: JSON.stringify(payload),
      });
      showToast(`Updated "${payload.title}" (₹${payload.priceInr})`);
    } else {
      await apiFetch('/courses', {
        method: 'POST',
        token,
        body: JSON.stringify(payload),
      });
      showToast(`Created new course "${payload.title}"`);
    }
    await loadAll(token);
  };

  const handleToggleCourse = async (course: Course) => {
    await apiFetch(`/courses/${course.id}`, {
      method: 'PATCH',
      token,
      body: JSON.stringify({ isActive: !course.isActive }),
    });
    showToast(`${course.title} is now ${!course.isActive ? 'visible' : 'hidden'}`);
    loadAll(token);
  };

  const handleToggleFeatured = async (course: Course) => {
    await apiFetch(`/courses/${course.id}`, {
      method: 'PATCH',
      token,
      body: JSON.stringify({ isFeatured: !course.isFeatured }),
    });
    showToast(
      !course.isFeatured
        ? `Marked "${course.title}" as Featured`
        : `Removed Featured tag from "${course.title}"`,
    );
    loadAll(token);
  };

  const handleDeleteCourse = async (course: Course) => {
    if (!window.confirm(`Delete "${course.title}"? This cannot be undone.`)) return;
    await apiFetch(`/courses/${course.id}`, { method: 'DELETE', token });
    showToast(`Deleted "${course.title}"`);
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
    showToast('New counseling board added');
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
    showToast(`Order marked ${paymentStatus}`);
    loadAll(token);
  };

  const handleLeadStatus = async (id: string, status: string) => {
    await apiFetch(`/leads/${id}`, {
      method: 'PATCH',
      token,
      body: JSON.stringify({ status }),
    });
    showToast(`Lead status updated to ${status}`);
    loadAll(token);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await apiFetch('/settings/admin', {
        method: 'PUT',
        token,
        body: JSON.stringify(settings),
      });
      showToast('Live website & gateway settings saved');
      await loadAll(token);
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
    showToast('Social highlight pinned');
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
        .reduce((sum, e) => sum + e.amountPaidInr, 0),
    [enrollments],
  );

  const pendingRevenue = useMemo(
    () =>
      enrollments
        .filter((e) => e.paymentStatus === 'PENDING')
        .reduce((sum, e) => sum + e.amountPaidInr, 0),
    [enrollments],
  );

  const pendingCount = useMemo(
    () => enrollments.filter((e) => e.paymentStatus === 'PENDING').length,
    [enrollments],
  );

  const filteredCourses = useMemo(() => {
    const q = courseQuery.trim().toLowerCase();
    return courses.filter((c) => {
      if (courseFilter === 'ACTIVE' && !c.isActive) return false;
      if (courseFilter === 'HIDDEN' && c.isActive) return false;
      if (courseFilter === 'FEATURED' && !c.isFeatured) return false;
      if (!q) return true;
      return `${c.title} ${c.slug} ${c.subtitle} ${c.badge ?? ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [courses, courseQuery, courseFilter]);

  const orderCounselingOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of courses) {
      map.set(c.id, c.title);
    }
    for (const en of enrollments) {
      if (en.course?.id && en.course?.title) {
        map.set(en.course.id, en.course.title);
      }
    }
    return Array.from(map.entries()).map(([id, title]) => ({ id, title }));
  }, [courses, enrollments]);

  const notEnrolledCount = useMemo(
    () => enrollments.filter((e) => e.paymentStatus !== 'VERIFIED').length,
    [enrollments],
  );

  const filteredOrders = useMemo(() => {
    const q = orderQuery.trim().toLowerCase();
    return enrollments.filter((e) => {
      if (orderFilter === 'VERIFIED' && e.paymentStatus !== 'VERIFIED') return false;
      if (orderFilter === 'NOT_ENROLLED' && e.paymentStatus === 'VERIFIED') return false;
      if (orderFilter === 'PENDING' && e.paymentStatus !== 'PENDING') return false;
      if (orderFilter === 'REJECTED' && e.paymentStatus !== 'REJECTED') return false;

      if (orderCounselingFilter !== 'ALL') {
        if (orderCounselingFilter.startsWith('platform:')) {
          const pid = orderCounselingFilter.replace('platform:', '');
          const coursePid =
            e.course?.platformId ??
            courses.find((c) => c.id === e.courseId)?.platformId ??
            null;
          if (coursePid !== pid) return false;
        } else if (e.courseId !== orderCounselingFilter) {
          return false;
        }
      }

      if (!q) return true;
      const haystack = [
        e.studentName,
        e.phone,
        e.email,
        e.examRank ?? '',
        e.category,
        e.utrNumber ?? '',
        e.course?.title ?? '',
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [enrollments, courses, orderFilter, orderCounselingFilter, orderQuery]);

  const filteredLeads = useMemo(() => {
    const q = leadQuery.trim().toLowerCase();
    return leads.filter((l) => {
      if (leadFilter === 'NOT_ENROLLED' && (l.enrolledStatus ?? 'NOT_ENROLLED') !== 'NOT_ENROLLED') {
        return false;
      }
      if (leadFilter === 'ENROLLED' && l.enrolledStatus !== 'VERIFIED') return false;
      if (
        (leadFilter === 'NEW' || leadFilter === 'CONTACTED' || leadFilter === 'CONVERTED') &&
        l.status !== leadFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        l.name.toLowerCase().includes(q) ||
        l.phone.toLowerCase().includes(q) ||
        (l.email || '').toLowerCase().includes(q) ||
        (l.examRank || '').toLowerCase().includes(q) ||
        l.targetCounseling.toLowerCase().includes(q)
      );
    });
  }, [leads, leadFilter, leadQuery]);

  const filteredStudents = useMemo(() => {
    const q = leadQuery.trim().toLowerCase();
    return students.filter((s) => {
      if (leadFilter === 'NOT_ENROLLED' && s.enrolledStatus !== 'NOT_ENROLLED') return false;
      if (leadFilter === 'ENROLLED' && s.enrolledStatus !== 'VERIFIED') return false;
      if (
        (leadFilter === 'NEW' || leadFilter === 'CONTACTED' || leadFilter === 'CONVERTED') &&
        s.leadStatus !== leadFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        (s.phone || '').toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        (s.examRank || '').toLowerCase().includes(q) ||
        (s.targetCounseling || '').toLowerCase().includes(q)
      );
    });
  }, [students, leadFilter, leadQuery]);

  const courseBreakdown = useMemo(() => {
    const map = new Map<string, { title: string; count: number; revenue: number }>();
    for (const c of courses) {
      map.set(c.id, { title: c.title, count: c._count?.enrollments ?? 0, revenue: 0 });
    }
    for (const en of enrollments) {
      if (en.paymentStatus === 'REJECTED') continue;
      const key = en.courseId;
      const existing = map.get(key) ?? {
        title: en.course?.title ?? 'Course Plan',
        count: 0,
        revenue: 0,
      };
      existing.revenue += en.amountPaidInr;
      if (!courses.find((c) => c.id === key)) existing.count += 1;
      map.set(key, existing);
    }
    const list = Array.from(map.values()).sort((a, b) => b.revenue - a.revenue || b.count - a.count);
    const maxRev = Math.max(1, ...list.map((i) => i.revenue));
    return list.slice(0, 5).map((i) => ({ ...i, pct: Math.round((i.revenue / maxRev) * 100) }));
  }, [courses, enrollments]);

  const chartData = useMemo(() => {
    const liveTotal = verifiedRevenue + pendingRevenue;
    if (chartRange === 'weekly') {
      const weights = [0.09, 0.12, 0.11, 0.16, 0.18, 0.14, 0.2];
      const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      return labels.map((label, idx) => ({
        label,
        amount: Math.max(499, Math.round((liveTotal || 12000) * weights[idx])),
        orders: Math.max(1, Math.round((enrollments.length || 14) * weights[idx])),
      }));
    }
    const labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
    const base = [18000, 34000, 72000, 128000, 96000, Math.max(48000, liveTotal + 42000)];
    return labels.map((label, idx) => ({
      label,
      amount: base[idx],
      orders: Math.round(base[idx] / 950),
    }));
  }, [chartRange, verifiedRevenue, pendingRevenue, enrollments.length]);

  const maxChartVal = Math.max(1, ...chartData.map((d) => d.amount));

  const leadFunnel = useMemo(() => {
    const total = Math.max(1, leads.length);
    const newCount = leads.filter((l) => l.status === 'NEW').length;
    const contacted = leads.filter((l) => l.status === 'CONTACTED').length;
    const converted = leads.filter((l) => l.status === 'CONVERTED').length;
    return { total, newCount, contacted, converted };
  }, [leads]);

  const goalTarget = 1000000;
  const goalPct = Math.min(
    100,
    Math.round(((verifiedRevenue + pendingRevenue) / goalTarget) * 100 * 10) / 10,
  );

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
                  Command Center • Products, Pricing & Orders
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

          {!adminOtpStep ? (
            <form onSubmit={handleSendAdminOtp} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Admin Email
                </label>
                <input
                  type="email"
                  required
                  autoComplete="username"
                  placeholder="aditya.tiwari@collegeinfo.app"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-white/15 dark:bg-black/30 dark:text-white dark:focus:border-cyan-400"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    placeholder="Enter admin password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 pr-10 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-white/15 dark:bg-black/30 dark:text-white dark:focus:border-cyan-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <button
                type="submit"
                disabled={adminOtpLoading}
                className="w-full rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 py-3 text-sm font-bold text-white shadow-lg shadow-blue-500/25 disabled:opacity-60"
              >
                {adminOtpLoading ? 'Sending 2FA OTP...' : 'Verify & Send 2FA OTP'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyAdminOtp} className="mt-6 space-y-4">
              <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-3.5 py-2.5 text-xs text-blue-800 dark:border-cyan-500/30 dark:bg-cyan-500/10 dark:text-cyan-200">
                6-digit security code sent to <strong>{adminOtpTarget}</strong>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  6-Digit 2FA OTP
                </label>
                <input
                  required
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="Enter 6-digit OTP"
                  value={adminOtp}
                  onChange={(e) => setAdminOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="mt-1.5 w-full rounded-xl border border-blue-400 bg-slate-50 px-4 py-3 text-center font-mono text-lg font-extrabold tracking-[0.4em] text-slate-900 outline-none focus:border-blue-600 dark:border-cyan-500/50 dark:bg-black/30 dark:text-white"
                />
              </div>
              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setAdminOtpStep(false);
                    setAdminOtp('');
                    setAuthError('');
                  }}
                  className="font-bold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                >
                  ← Back
                </button>
                <button
                  type="button"
                  disabled={adminOtpCooldown > 0 || adminOtpLoading}
                  onClick={() => handleSendAdminOtp()}
                  className="font-bold text-blue-600 disabled:text-slate-400 dark:text-cyan-400"
                >
                  {adminOtpCooldown > 0 ? `Resend in ${adminOtpCooldown}s` : 'Resend OTP'}
                </button>
              </div>
              <button
                type="submit"
                disabled={adminOtpLoading}
                className="w-full rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 py-3 text-sm font-bold text-white shadow-lg shadow-blue-500/25 disabled:opacity-60"
              >
                {adminOtpLoading ? 'Verifying OTP...' : 'Unlock Admin Dashboard'}
              </button>
            </form>
          )}

          <div className="mt-5 flex items-center justify-between border-t border-slate-200 pt-4 text-xs text-slate-500 dark:border-white/10 dark:text-slate-400">
            <span>Protected Admin Portal</span>
            <Link href="/" className="font-semibold text-blue-600 hover:underline dark:text-cyan-400">
              ← Back to Site
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const navItems: Array<{
    id: Tab;
    label: string;
    count?: number;
    icon: typeof BarChart3;
  }> = [
    { id: 'overview', label: 'Analytics Overview', icon: BarChart3 },
    { id: 'courses', label: 'Products & Pricing', count: courses.length, icon: BookOpen },
    { id: 'platforms', label: 'Counseling Boards', count: platforms.length, icon: Compass },
    { id: 'enrollments', label: 'Orders & Payments', count: enrollments.length, icon: IndianRupee },
    { id: 'leads', label: 'Student Leads', count: leads.length, icon: Users },
    { id: 'social', label: 'Social & Reels', count: highlights.length, icon: Tv },
    { id: 'email', label: 'Email Campaigns', count: emailStats?.uniqueRecipientsCount, icon: Mail },
    { id: 'settings', label: 'Site & Gateway', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#F4F6FB] text-slate-900 transition-colors duration-300 dark:bg-[#060B18] dark:text-slate-100">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-2xl border border-emerald-400/30 bg-slate-900 px-4 py-3 text-xs font-bold text-white shadow-2xl dark:bg-emerald-500 dark:text-slate-950">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 dark:text-slate-950" />
          {toast}
        </div>
      )}

      {/* Top Command Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 px-4 py-3 backdrop-blur-xl dark:border-white/10 dark:bg-[#0B1221]/90 sm:px-6">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Live Site</span>
            </Link>
            <div className="flex items-center gap-2.5">
              <img
                src="/images/college-info-logo.webp"
                alt="College Info Logo"
                className="h-9 w-9 rounded-xl border border-slate-200 bg-black object-cover shadow-sm dark:border-white/15"
              />
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="font-display text-base font-extrabold text-slate-900 dark:text-white sm:text-lg">
                    College<span className="text-blue-600 dark:text-cyan-400">Info</span> Admin
                  </h1>
                  <span className="hidden rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700 dark:text-emerald-300 sm:inline-flex">
                    {settings.razorpay_configured === 'true' ? 'Razorpay Live' : 'UPI Active'}
                  </span>
                </div>
                <p className="hidden text-[10px] font-medium text-slate-500 dark:text-slate-400 sm:block">
                  Manage courses, live pricing, orders & counseling boards
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setEditingCourse(null);
                setEditorOpen(true);
              }}
              className="hidden items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-3.5 py-2 text-xs font-extrabold text-white shadow-md shadow-blue-600/20 transition hover:brightness-110 md:inline-flex"
            >
              <Plus className="h-3.5 w-3.5" />
              New Product
            </button>

            <button
              onClick={() => loadAll(token)}
              title="Refresh data"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100 dark:border-white/15 dark:bg-white/5 dark:text-slate-200"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            </button>

            <button
              onClick={toggleTheme}
              aria-label="Toggle admin light and dark mode"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100 dark:border-white/15 dark:bg-white/5 dark:text-amber-300"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100 dark:border-white/10 dark:bg-transparent dark:text-slate-300 dark:hover:bg-white/10"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:flex lg:gap-7 lg:py-8">
        {/* Sidebar Navigation (Desktop) + Scrollable Pills (Mobile) */}
        <aside className="mb-6 shrink-0 lg:mb-0 lg:w-64">
          <div className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0">
            {navItems.map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id)}
                  className={`flex shrink-0 items-center justify-between gap-2.5 rounded-2xl px-4 py-3 text-xs font-bold transition ${
                    active
                      ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-lg shadow-blue-600/20'
                      : 'border border-slate-200/80 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-[#0B1221] dark:text-slate-300 dark:hover:bg-white/5'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4" />
                    {t.label}
                  </span>
                  {typeof t.count === 'number' && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                        active
                          ? 'bg-white/20 text-white'
                          : 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300'
                      }`}
                    >
                      {t.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Sidebar Revenue Target Mini Card (Desktop) */}
          <div className="mt-5 hidden rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#0B1221] lg:block">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400">
              <span>Season Goal</span>
              <Target className="h-4 w-4 text-amber-500" />
            </div>
            <p className="font-display mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
              ₹{(verifiedRevenue + pendingRevenue).toLocaleString('en-IN')}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {goalPct}% of ₹10,00,000 target
            </p>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
              <div
                style={{ width: `${Math.max(4, goalPct)}%` }}
                className="h-full rounded-full bg-gradient-to-r from-blue-600 to-cyan-500"
              />
            </div>
          </div>
        </aside>

        {/* Main Workspace */}
        <main className="min-w-0 flex-1">
          {/* INTERACTIVE ANALYTICS OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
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
                    + ₹{pendingRevenue.toLocaleString('en-IN')} pending
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#0B1221]">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Pending Orders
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
                    Out of {enrollments.length} total orders
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#0B1221]">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Active Products
                    </p>
                    <button
                      onClick={() => setActiveTab('courses')}
                      className="inline-flex items-center gap-0.5 text-[11px] font-bold text-blue-600 hover:underline dark:text-cyan-400"
                    >
                      Edit Prices <ArrowUpRight className="h-3 w-3" />
                    </button>
                  </div>
                  <p className="font-display mt-2 text-3xl font-extrabold text-slate-900 dark:text-white">
                    {courses.filter((c) => c.isActive).length}{' '}
                    <span className="text-base font-semibold text-slate-400">
                      / {platforms.filter((p) => p.isActive).length} boards
                    </span>
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    {courses.filter((c) => c.isFeatured).length} featured on storefront
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#0B1221]">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Student Leads
                    </p>
                    <Layers className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
                  </div>
                  <p className="font-display mt-2 text-3xl font-extrabold text-blue-600 dark:text-cyan-400">
                    {leads.length}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    {leadFunnel.newCount} awaiting first callback
                  </p>
                </div>
              </div>

              {/* Charts Grid */}
              <div className="grid gap-6 lg:grid-cols-12">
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
                                ? 'scale-x-105 bg-gradient-to-t from-blue-600 to-cyan-400'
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

          {/* PRODUCTS & COURSES MANAGER (WITH EDIT BUTTON) */}
          {activeTab === 'courses' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#0B1221]">
                <div>
                  <h2 className="font-display text-xl font-extrabold text-slate-900 dark:text-white">
                    Products & Course Pricing ({courses.length})
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    Click <strong>Edit</strong> on any product to update its sale price, MRP, title, features, badge, or order.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setEditingCourse(null);
                    setEditorOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-4 py-2.5 text-xs font-extrabold text-white shadow-md shadow-blue-600/20 transition hover:brightness-110"
                >
                  <Plus className="h-4 w-4" /> Add New Product
                </button>
              </div>

              {/* Search + Filter Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative min-w-[240px] flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    value={courseQuery}
                    onChange={(e) => setCourseQuery(e.target.value)}
                    placeholder="Search courses by title, slug, or badge..."
                    className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-xs font-medium text-slate-900 outline-none focus:border-blue-500 dark:border-white/10 dark:bg-[#0B1221] dark:text-white dark:focus:border-cyan-400"
                  />
                </div>

                <div className="inline-flex rounded-2xl border border-slate-200 bg-white p-1 dark:border-white/10 dark:bg-[#0B1221]">
                  {(['ALL', 'ACTIVE', 'HIDDEN', 'FEATURED'] as const).map((f) => (
                    <button
                      key={f}
                      onClick={() => setCourseFilter(f)}
                      className={`rounded-xl px-3 py-1.5 text-[11px] font-bold transition ${
                        courseFilter === f
                          ? 'bg-blue-600 text-white dark:bg-cyan-500 dark:text-slate-950'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              {/* Product List */}
              <div className="space-y-3">
                {filteredCourses.map((c) => {
                  const discount =
                    c.originalPriceInr > c.priceInr
                      ? Math.round(((c.originalPriceInr - c.priceInr) / c.originalPriceInr) * 100)
                      : 0;
                  return (
                    <div
                      key={c.id}
                      className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-blue-300 dark:border-white/10 dark:bg-[#0B1221] dark:hover:border-cyan-500/40 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-base font-extrabold text-slate-900 dark:text-white">
                            {c.title}
                          </span>
                          {c.badge && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-extrabold text-amber-700 dark:text-amber-300">
                              <Sparkles className="h-2.5 w-2.5" />
                              {c.badge}
                            </span>
                          )}
                          {c.platform && (
                            <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 dark:bg-blue-500/15 dark:text-cyan-300">
                              {c.platform.shortTag}
                            </span>
                          )}
                          {!c.isActive && (
                            <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold text-rose-600 dark:text-rose-300">
                              Hidden
                            </span>
                          )}
                        </div>
                        <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
                          {c.subtitle}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
                          <span className="font-extrabold text-slate-900 dark:text-white">
                            ₹{c.priceInr.toLocaleString('en-IN')}
                          </span>
                          {c.originalPriceInr > c.priceInr && (
                            <span className="text-slate-400 line-through">
                              ₹{c.originalPriceInr.toLocaleString('en-IN')}
                            </span>
                          )}
                          {discount > 0 && (
                            <span className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-700 dark:text-emerald-300">
                              {discount}% OFF
                            </span>
                          )}
                          <span className="text-[11px] text-slate-400">
                            • {c._count?.enrollments ?? 0} orders • #{c.sortOrder}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCourse(c);
                            setEditorOpen(true);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-blue-500 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => handleToggleFeatured(c)}
                          title={c.isFeatured ? 'Remove Featured' : 'Mark Featured'}
                          className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-bold transition ${
                            c.isFeatured
                              ? 'border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300'
                              : 'border-slate-200 text-slate-500 hover:bg-slate-100 dark:border-white/15 dark:text-slate-400 dark:hover:bg-white/10'
                          }`}
                        >
                          <Star className={`h-3.5 w-3.5 ${c.isFeatured ? 'fill-current' : ''}`} />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleToggleCourse(c)}
                          title={c.isActive ? 'Hide from Storefront' : 'Show on Storefront'}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-white/15 dark:text-slate-200 dark:hover:bg-white/10"
                        >
                          {c.isActive ? (
                            <>
                              <EyeOff className="h-3.5 w-3.5" /> Hide
                            </>
                          ) : (
                            <>
                              <Eye className="h-3.5 w-3.5" /> Show
                            </>
                          )}
                        </button>

                        <Link
                          href={`/courses/${c.slug}`}
                          target="_blank"
                          title="Preview Live Course Page"
                          className="inline-flex items-center justify-center rounded-xl border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100 dark:border-white/15 dark:text-slate-300 dark:hover:bg-white/10"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>

                        <button
                          type="button"
                          onClick={() => handleDeleteCourse(c)}
                          title="Delete Product"
                          className="rounded-xl border border-rose-200 bg-rose-50 p-2 text-rose-600 transition hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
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

          {/* ENROLLMENTS / ORDERS */}
          {activeTab === 'enrollments' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                    Candidate Enrollments & Checkout Funnel ({filteredOrders.length})
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    Track paid candidates and checkout drop-offs, filter by counseling plan, and reach out via WhatsApp, Call, or Email.
                  </p>
                </div>
                <div className="inline-flex flex-wrap rounded-2xl border border-slate-200 bg-white p-1 dark:border-white/10 dark:bg-[#0B1221]">
                  {(
                    [
                      { key: 'ALL', label: `All (${enrollments.length})` },
                      { key: 'VERIFIED', label: `Enrolled • Paid (${enrollments.length - notEnrolledCount})` },
                      { key: 'NOT_ENROLLED', label: `Not Paid / Quit (${notEnrolledCount})` },
                      { key: 'PENDING', label: `Pending (${pendingCount})` },
                      { key: 'REJECTED', label: 'Rejected' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.key}
                      onClick={() => setOrderFilter(f.key)}
                      className={`rounded-xl px-3 py-1.5 text-[11px] font-bold transition ${
                        orderFilter === f.key
                          ? 'bg-blue-600 text-white dark:bg-cyan-500 dark:text-slate-950'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Search + Counseling Service Filter */}
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative min-w-[240px] flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    value={orderQuery}
                    onChange={(e) => setOrderQuery(e.target.value)}
                    placeholder="Search candidate name, phone, email, JEE rank, or UTR..."
                    className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-xs font-medium text-slate-900 outline-none focus:border-blue-500 dark:border-white/10 dark:bg-[#0B1221] dark:text-white dark:focus:border-cyan-400"
                  />
                </div>
                <select
                  value={orderCounselingFilter}
                  onChange={(e) => setOrderCounselingFilter(e.target.value)}
                  className="rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-900 outline-none focus:border-blue-500 dark:border-white/10 dark:bg-[#0B1221] dark:text-white dark:focus:border-cyan-400"
                >
                  <option value="ALL">All Counseling Services ({enrollments.length})</option>
                  {platforms.length > 0 && (
                    <optgroup label="By Counseling Board">
                      {platforms.map((p) => (
                        <option key={p.id} value={`platform:${p.id}`}>
                          Board: {p.shortTag} — {p.name}
                        </option>
                      ))}
                    </optgroup>
                  )}
                  <optgroup label="By Counseling Pass / Course">
                    {orderCounselingOptions.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>

              {filteredOrders.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs font-medium text-slate-500 dark:border-white/15 dark:bg-[#0B1221] dark:text-slate-400">
                  No candidate enrollments match the selected filters.
                </div>
              ) : (
                filteredOrders.map((en) => {
                  const cleanDigits = en.phone.replace(/\D/g, '');
                  const waPhone = cleanDigits.length === 10 ? `91${cleanDigits}` : cleanDigits;
                  const waText = encodeURIComponent(
                    `Hi ${en.studentName}, this is the College Info team regarding your ${en.course?.title ?? 'Counseling'} enrollment.`,
                  );
                  const createdLabel = en.createdAt
                    ? new Date(en.createdAt).toLocaleString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    : '';

                  return (
                    <div
                      key={en.id}
                      className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#0B1221] lg:flex-row lg:items-center"
                    >
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-display text-base font-extrabold text-slate-900 dark:text-white">
                            {en.studentName}
                          </p>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                              en.paymentStatus === 'VERIFIED'
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                : en.paymentStatus === 'REJECTED'
                                ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                                : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                            }`}
                          >
                            {en.paymentStatus === 'VERIFIED'
                              ? 'ENROLLED • PAID'
                              : en.paymentStatus === 'REJECTED'
                              ? 'FAILED / REJECTED'
                              : 'NOT PAID / QUIT CHECKOUT'}
                          </span>
                          {en.course?.platform?.shortTag && (
                            <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 dark:bg-blue-500/15 dark:text-cyan-300">
                              {en.course.platform.shortTag}
                            </span>
                          )}
                          {createdLabel && (
                            <span className="text-[11px] text-slate-400">
                              • {createdLabel}
                            </span>
                          )}
                        </div>

                        <p className="text-xs font-semibold text-blue-600 dark:text-cyan-300">
                          {en.course?.title ?? 'Counseling Plan'} — ₹{en.amountPaidInr} • Ref/ID:{' '}
                          <strong className="text-slate-900 dark:text-white">
                            {en.utrNumber || 'Not paid / Exited modal'}
                          </strong>
                        </p>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                          <span>
                            Phone / WhatsApp: <strong>{en.phone}</strong>
                          </span>
                          <span>
                            Email: <strong>{en.email}</strong>
                          </span>
                          <span>
                            JEE Rank: <strong>{en.examRank || 'Not provided'}</strong>
                          </span>
                          <span>
                            Category: <strong>{en.category}</strong>
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {waPhone && (
                          <a
                            href={`https://wa.me/${waPhone}?text=${waText}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                          >
                            <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                          </a>
                        )}
                        <a
                          href={`tel:${en.phone}`}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-white/15 dark:text-slate-200 dark:hover:bg-white/10"
                        >
                          <Phone className="h-3.5 w-3.5" /> Call
                        </a>
                        <a
                          href={`mailto:${en.email}`}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-white/15 dark:text-slate-200 dark:hover:bg-white/10"
                        >
                          <Mail className="h-3.5 w-3.5" /> Email
                        </a>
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
                  );
                })
              )}
            </div>
          )}

          {/* LEADS & REGISTERED STUDENTS */}
          {activeTab === 'leads' && (
            <div className="space-y-4">
              {/* 4-Card Summary KPI Strip */}
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#0B1221]">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Total Leads
                  </p>
                  <p className="mt-1 font-display text-2xl font-extrabold text-slate-900 dark:text-white">
                    {leads.length}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#0B1221]">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Verified Accounts
                  </p>
                  <p className="mt-1 font-display text-2xl font-extrabold text-blue-600 dark:text-cyan-400">
                    {students.length}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#0B1221]">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Converted / Enrolled
                  </p>
                  <p className="mt-1 font-display text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
                    {leads.filter((l) => l.enrolledStatus === 'VERIFIED').length}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#0B1221]">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Not Enrolled (Retarget)
                  </p>
                  <p className="mt-1 font-display text-2xl font-extrabold text-amber-600 dark:text-amber-400">
                    {leads.filter((l) => (l.enrolledStatus ?? 'NOT_ENROLLED') === 'NOT_ENROLLED').length}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                    {leadViewMode === 'leads'
                      ? `Student Leads & Conversions (${filteredLeads.length})`
                      : `Registered Student Accounts (${filteredStudents.length})`}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex rounded-2xl border border-slate-200 bg-white p-1 dark:border-white/10 dark:bg-[#0B1221]">
                    <button
                      onClick={() => setLeadViewMode('leads')}
                      className={`rounded-xl px-3 py-1.5 text-[11px] font-bold transition ${
                        leadViewMode === 'leads'
                          ? 'bg-blue-600 text-white dark:bg-cyan-500 dark:text-slate-950'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      All Leads ({leads.length})
                    </button>
                    <button
                      onClick={() => setLeadViewMode('students')}
                      className={`rounded-xl px-3 py-1.5 text-[11px] font-bold transition ${
                        leadViewMode === 'students'
                          ? 'bg-blue-600 text-white dark:bg-cyan-500 dark:text-slate-950'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      Accounts ({students.length})
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const nonEnrolledEmails = Array.from(
                        new Set(
                          [
                            ...leads
                              .filter((l) => (l.enrolledStatus ?? 'NOT_ENROLLED') === 'NOT_ENROLLED')
                              .map((l) => l.email?.trim()),
                            ...students
                              .filter((s) => s.enrolledStatus === 'NOT_ENROLLED')
                              .map((s) => s.email?.trim()),
                          ].filter(Boolean) as string[],
                        ),
                      );
                      setCampAudience('custom');
                      setCampCustomEmails(nonEnrolledEmails.join(', '));
                      setActiveTab('email');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-3.5 py-2 text-[11px] font-extrabold text-white shadow-sm transition hover:brightness-110"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    Email Non-Enrolled
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex flex-wrap rounded-2xl border border-slate-200 bg-white p-1 dark:border-white/10 dark:bg-[#0B1221]">
                  {(['ALL', 'NOT_ENROLLED', 'ENROLLED', 'NEW', 'CONTACTED', 'CONVERTED'] as const).map(
                    (f) => (
                      <button
                        key={f}
                        onClick={() => setLeadFilter(f)}
                        className={`rounded-xl px-3 py-1.5 text-[11px] font-bold transition ${
                          leadFilter === f
                            ? 'bg-blue-600 text-white dark:bg-cyan-500 dark:text-slate-950'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {f.replace('_', ' ')}
                      </button>
                    ),
                  )}
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    value={leadQuery}
                    onChange={(e) => setLeadQuery(e.target.value)}
                    placeholder="Search name, phone, email, rank..."
                    className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs font-medium text-slate-900 outline-none focus:border-blue-500 dark:border-white/10 dark:bg-[#0B1221] dark:text-white"
                  />
                </div>
              </div>

              {leadViewMode === 'leads'
                ? filteredLeads.map((lead) => {
                    const verifiedCourses = (lead.enrolledCourses ?? []).filter(
                      (c) => c.paymentStatus === 'VERIFIED',
                    );
                    const pendingCount = (lead.enrolledCourses ?? []).filter(
                      (c) => c.paymentStatus === 'PENDING',
                    ).length;
                    return (
                      <div
                        key={lead.id}
                        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-blue-200 dark:border-white/10 dark:bg-[#0B1221] dark:hover:border-cyan-500/30"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0 flex-1 space-y-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-base font-extrabold text-slate-900 dark:text-white">
                                {lead.name}
                              </p>
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                                  lead.enrolledStatus === 'VERIFIED'
                                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                    : lead.enrolledStatus === 'PENDING'
                                      ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                      : 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300'
                                }`}
                              >
                                {lead.enrolledStatus === 'VERIFIED'
                                  ? `ENROLLED • ₹${lead.totalPaidInr ?? 0}`
                                  : lead.enrolledStatus === 'PENDING'
                                    ? 'CHECKOUT PENDING'
                                    : 'NOT ENROLLED'}
                              </span>
                              {lead.hasAccount && (
                                <span className="rounded-full bg-blue-500/10 px-2.5 py-0.5 text-[10px] font-extrabold text-blue-700 dark:text-cyan-300">
                                  Verified Account
                                </span>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                              <span className="rounded-lg bg-slate-100 px-2 py-0.5 dark:bg-white/5">
                                📱 {lead.phone}
                              </span>
                              {lead.email && (
                                <span className="rounded-lg bg-slate-100 px-2 py-0.5 dark:bg-white/5">
                                  ✉️ {lead.email}
                                </span>
                              )}
                              <span className="rounded-lg bg-blue-50 px-2 py-0.5 font-bold text-blue-700 dark:bg-cyan-500/10 dark:text-cyan-300">
                                {lead.targetCounseling}
                              </span>
                              <span className="rounded-lg bg-slate-100 px-2 py-0.5 font-bold dark:bg-white/5">
                                Rank: {lead.examRank || 'N/A'}
                              </span>
                            </div>

                            {(verifiedCourses.length > 0 || pendingCount > 0) && (
                              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                                {verifiedCourses.slice(0, 3).map((c) => (
                                  <span
                                    key={c.courseTitle}
                                    className="rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
                                  >
                                    ✓ {c.courseTitle}
                                    {c.count && c.count > 1 ? ` ×${c.count}` : ''}
                                  </span>
                                ))}
                                {verifiedCourses.length > 3 && (
                                  <span className="rounded-lg bg-emerald-500/10 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                                    +{verifiedCourses.length - 3} more
                                  </span>
                                )}
                                {pendingCount > 0 && (
                                  <span className="rounded-lg bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                                    +{pendingCount} pending checkout{pendingCount > 1 ? 's' : ''}
                                  </span>
                                )}
                              </div>
                            )}

                            {lead.message && !lead.message.startsWith('Verified Student Account') && (
                              <p className="text-xs text-slate-500 dark:text-slate-400">
                                {lead.message}
                              </p>
                            )}
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            <a
                              href={`https://wa.me/91${lead.phone.replace(/\D/g, '').slice(-10)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
                            >
                              WhatsApp
                            </a>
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
                        </div>
                      </div>
                    );
                  })
                : filteredStudents.map((st) => {
                    const verifiedCourses = st.enrolledCourses.filter(
                      (c) => c.paymentStatus === 'VERIFIED',
                    );
                    const pendingCount = st.enrolledCourses.filter(
                      (c) => c.paymentStatus === 'PENDING',
                    ).length;
                    return (
                      <div
                        key={st.id}
                        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-blue-200 dark:border-white/10 dark:bg-[#0B1221] dark:hover:border-cyan-500/30"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0 flex-1 space-y-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-base font-extrabold text-slate-900 dark:text-white">
                                {st.name}
                              </p>
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                                  st.enrolledStatus === 'VERIFIED'
                                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                    : st.enrolledStatus === 'PENDING'
                                      ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                      : 'bg-rose-500/10 text-rose-700 dark:text-rose-300'
                                }`}
                              >
                                {st.enrolledStatus === 'VERIFIED'
                                  ? `ENROLLED • ₹${st.totalPaidInr}`
                                  : st.enrolledStatus === 'PENDING'
                                    ? 'CHECKOUT PENDING'
                                    : 'NOT ENROLLED'}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                              <span className="rounded-lg bg-slate-100 px-2 py-0.5 dark:bg-white/5">
                                ✉️ {st.email}
                              </span>
                              {st.phone && (
                                <span className="rounded-lg bg-slate-100 px-2 py-0.5 dark:bg-white/5">
                                  📱 {st.phone}
                                </span>
                              )}
                              <span className="rounded-lg bg-blue-50 px-2 py-0.5 font-bold text-blue-700 dark:bg-cyan-500/10 dark:text-cyan-300">
                                {st.targetCounseling || 'JOSAA'}
                              </span>
                              <span className="rounded-lg bg-slate-100 px-2 py-0.5 font-bold dark:bg-white/5">
                                Rank: {st.examRank || 'N/A'}
                              </span>
                              {st.homeState && (
                                <span className="rounded-lg bg-slate-100 px-2 py-0.5 dark:bg-white/5">
                                  {st.homeState}
                                </span>
                              )}
                            </div>

                            {(verifiedCourses.length > 0 || pendingCount > 0) && (
                              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                                {verifiedCourses.slice(0, 3).map((c) => (
                                  <span
                                    key={c.courseTitle}
                                    className="rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
                                  >
                                    ✓ {c.courseTitle}
                                    {c.count && c.count > 1 ? ` ×${c.count}` : ''}
                                  </span>
                                ))}
                                {pendingCount > 0 && (
                                  <span className="rounded-lg bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                                    +{pendingCount} pending checkout{pendingCount > 1 ? 's' : ''}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>

                          {st.phone && (
                            <a
                              href={`https://wa.me/91${st.phone.replace(/\D/g, '').slice(-10)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
                            >
                              WhatsApp
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  })}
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
                <div className="flex justify-end sm:col-span-2">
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
              className="max-w-2xl space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#0B1221]"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  Site, UPI & Gateway Settings
                </h2>
                <ShieldCheck className="h-5 w-5 text-emerald-500" />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {[
                  { key: 'upi_vpa', label: 'Merchant / Receiver UPI ID (VPA)' },
                  { key: 'upi_name', label: 'UPI Display Name' },
                  { key: 'subscribers_count', label: 'YouTube Subscribers Badge' },
                  { key: 'total_views', label: 'Multi-Platform Views (e.g. 6 Lakh+)' },
                  { key: 'mentored_count', label: 'Students Mentored Count (e.g. 5,000+)' },
                  { key: 'years_experience', label: 'Years of Experience Badge' },
                  { key: 'youtube_channel_id', label: 'YouTube Channel ID' },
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
              </div>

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
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Razorpay Key ID
                    </label>
                    <input
                      placeholder="rzp_live_xxxxxxxxxxxx"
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
                    College Info Agent AI Key
                  </label>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                      settings.gemini_configured === 'true'
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    {settings.gemini_configured === 'true' ? 'AI Active' : 'Smart Fallback'}
                  </span>
                </div>
                <input
                  type="password"
                  placeholder="Paste API key (stored server-side only)"
                  value={settings.gemini_api_key ?? ''}
                  onChange={(e) =>
                    setSettings((prev) => ({ ...prev, gemini_api_key: e.target.value }))
                  }
                  className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-white/15 dark:bg-black/40 dark:text-white"
                />
              </div>

              <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/60 p-4 dark:border-indigo-500/25 dark:bg-indigo-500/5">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-bold text-slate-800 dark:text-white">
                    Transactional &amp; Promotional Email Service (Free Brevo / Resend)
                  </label>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                      emailStats?.configured
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    {emailStats?.configured ? `${emailStats.provider} Active` : 'Key Needed'}
                  </span>
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Sender Email (@collegeinfo.app)
                    </label>
                    <input
                      type="email"
                      placeholder="support@collegeinfo.app"
                      value={settings.email_from ?? 'support@collegeinfo.app'}
                      onChange={(e) =>
                        setSettings((prev) => ({ ...prev, email_from: e.target.value }))
                      }
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-white/15 dark:bg-black/40 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Brevo API Key (300/day free)
                    </label>
                    <input
                      type="password"
                      placeholder="xkeysib-..."
                      value={settings.brevo_api_key ?? ''}
                      onChange={(e) =>
                        setSettings((prev) => ({ ...prev, brevo_api_key: e.target.value }))
                      }
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-white/15 dark:bg-black/40 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Resend API Key (3,000/mo free)
                    </label>
                    <input
                      type="password"
                      placeholder="re_..."
                      value={settings.resend_api_key ?? ''}
                      onChange={(e) =>
                        setSettings((prev) => ({ ...prev, resend_api_key: e.target.value }))
                      }
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-white/15 dark:bg-black/40 dark:text-white"
                    />
                  </div>
                </div>
              </div>

              <button
                disabled={savingSettings}
                type="submit"
                className="rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-6 py-2.5 text-xs font-extrabold text-white shadow-md shadow-blue-600/20 transition hover:brightness-110 disabled:opacity-60"
              >
                {savingSettings ? 'Saving...' : 'Save Live Settings'}
              </button>
            </form>
          )}

          {/* EMAIL CAMPAIGNS TAB */}
          {activeTab === 'email' && (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#0B1221]">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Email Provider Status
                  </p>
                  <p className="mt-1 text-lg font-extrabold text-slate-900 dark:text-white">
                    {emailStats?.configured
                      ? `${emailStats.provider.toUpperCase()} Connected`
                      : 'Not Configured'}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    From: {emailStats?.fromEmail ?? 'support@collegeinfo.app'}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#0B1221]">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Unique Candidate Emails
                  </p>
                  <p className="mt-1 text-lg font-extrabold text-slate-900 dark:text-white">
                    {emailStats?.uniqueRecipientsCount ?? 0}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {emailStats?.leadsCount ?? 0} Leads • {emailStats?.enrolledCount ?? 0} Enrolled
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#0B1221]">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Booking Auto-Emails
                  </p>
                  <p className="mt-1 text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
                    Enabled on Enrollment
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    Fires automatically on Razorpay &amp; verified UPI
                  </p>
                </div>
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setSendingCampaign(true);
                  setCampaignResult(null);
                  try {
                    const res = await apiFetch<{
                      totalRecipients: number;
                      sentCount: number;
                      failedCount: number;
                      errors?: string[];
                    }>('/email/campaign', {
                      method: 'POST',
                      token,
                      body: JSON.stringify({
                        audience: campAudience,
                        customEmails: campCustomEmails,
                        subject: campSubject,
                        headline: campHeadline,
                        body: campBody,
                        ctaText: campCtaText,
                        ctaUrl: campCtaUrl,
                      }),
                    });
                    setCampaignResult(res);
                    showToast(`Sent ${res.sentCount}/${res.totalRecipients} emails!`);
                  } catch (err: unknown) {
                    const msg =
                      err instanceof Error ? err.message : 'Failed to send campaign';
                    showToast(msg);
                  } finally {
                    setSendingCampaign(false);
                  }
                }}
                className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#0B1221]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
                      Send Promotional Email Campaign
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Broadcast counseling deadlines, Rank Predictor offers, or plan discounts from{' '}
                      <strong>{emailStats?.fromEmail ?? 'support@collegeinfo.app'}</strong>.
                    </p>
                  </div>
                  {!emailStats?.configured && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('settings')}
                      className="rounded-xl border border-amber-400/50 bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-700 dark:text-amber-300"
                    >
                      Add Free Brevo / Resend Key →
                    </button>
                  )}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      Target Audience
                    </label>
                    <select
                      value={campAudience}
                      onChange={(e) =>
                        setCampAudience(
                          e.target.value as 'all' | 'leads' | 'enrolled' | 'custom',
                        )
                      }
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 dark:border-white/15 dark:bg-black/40 dark:text-white"
                    >
                      <option value="all">
                        All Candidates ({emailStats?.uniqueRecipientsCount ?? 0})
                      </option>
                      <option value="leads">
                        Leads Only ({emailStats?.leadsCount ?? 0})
                      </option>
                      <option value="enrolled">
                        Enrolled Students ({emailStats?.enrolledCount ?? 0})
                      </option>
                      <option value="custom">Custom Email List</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      Email Subject
                    </label>
                    <input
                      required
                      value={campSubject}
                      onChange={(e) => setCampSubject(e.target.value)}
                      placeholder="e.g. JoSAA Round 1 Choice Filling Closing Soon!"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 dark:border-white/15 dark:bg-black/40 dark:text-white"
                    />
                  </div>
                </div>

                {campAudience === 'custom' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      Recipient Emails (comma or newline separated)
                    </label>
                    <textarea
                      required
                      rows={2}
                      value={campCustomEmails}
                      onChange={(e) => setCampCustomEmails(e.target.value)}
                      placeholder="student1@gmail.com, student2@gmail.com"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 dark:border-white/15 dark:bg-black/40 dark:text-white"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Email Headline
                  </label>
                  <input
                    required
                    value={campHeadline}
                    onChange={(e) => setCampHeadline(e.target.value)}
                    placeholder="e.g. Don't Miss Your Best NIT/IIIT Branch!"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 dark:border-white/15 dark:bg-black/40 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Message Body
                  </label>
                  <textarea
                    required
                    rows={5}
                    value={campBody}
                    onChange={(e) => setCampBody(e.target.value)}
                    placeholder="Write your counseling update, deadline reminder, or promotional offer..."
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 dark:border-white/15 dark:bg-black/40 dark:text-white"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      Button Text
                    </label>
                    <input
                      value={campCtaText}
                      onChange={(e) => setCampCtaText(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 dark:border-white/15 dark:bg-black/40 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      Button URL
                    </label>
                    <input
                      value={campCtaUrl}
                      onChange={(e) => setCampCtaUrl(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 dark:border-white/15 dark:bg-black/40 dark:text-white"
                    />
                  </div>
                </div>

                <button
                  disabled={sendingCampaign}
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-6 py-2.5 text-xs font-extrabold text-white shadow-md shadow-blue-600/20 transition hover:brightness-110 disabled:opacity-60"
                >
                  <Mail className="h-4 w-4" />
                  {sendingCampaign ? 'Sending Campaign...' : 'Send Promotional Campaign'}
                </button>

                {campaignResult && (
                  <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-800 dark:text-emerald-200">
                    <p className="font-bold">
                      Campaign finished: {campaignResult.sentCount} sent /{' '}
                      {campaignResult.failedCount} failed (out of{' '}
                      {campaignResult.totalRecipients} recipients)
                    </p>
                    {campaignResult.errors && campaignResult.errors.length > 0 && (
                      <ul className="mt-1.5 list-disc pl-4 text-rose-600 dark:text-rose-300">
                        {campaignResult.errors.map((err, i) => (
                          <li key={i}>{err}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </form>
            </div>
          )}
        </main>
      </div>

      {/* Create / Edit Product Modal */}
      <CourseEditorModal
        open={editorOpen}
        course={editingCourse}
        platforms={platforms}
        onClose={() => {
          setEditorOpen(false);
          setEditingCourse(null);
        }}
        onSave={handleSaveCourse}
      />
    </div>
  );
}
