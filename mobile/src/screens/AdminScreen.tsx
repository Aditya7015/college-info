import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { ComponentRef, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { apiFetch, Course, Enrollment, Lead } from '../lib/api';
import { useTheme } from '../lib/theme';
import { useKeyboardScroll } from '../lib/useKeyboardScroll';

interface AdminModalProps {
  visible: boolean;
  onClose: () => void;
  onCourseAdded: () => void;
}

const TOKEN_KEY = 'ci_admin_token';

export function AdminModal({ visible, onClose, onCourseAdded }: AdminModalProps) {
  const { colors } = useTheme();
  const [token, setToken] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [adminOtpStep, setAdminOtpStep] = useState(false);
  const [adminOtp, setAdminOtp] = useState('');
  const [adminOtpTarget, setAdminOtpTarget] = useState('');
  const [authError, setAuthError] = useState('');
  const [dataError, setDataError] = useState('');
  const [loading, setLoading] = useState(false);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const { kbHeight, contentPaddingBottom, scrollProps, handleInputFocus } =
    useKeyboardScroll(48);
  const [tab, setTab] = useState<'overview' | 'leads' | 'create'>('overview');
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [orderFilter, setOrderFilter] = useState<'ALL' | 'VERIFIED' | 'NOT_ENROLLED'>('ALL');
  const [counselingFilter, setCounselingFilter] = useState<string>('ALL');
  const [orderQuery, setOrderQuery] = useState('');

  // New Course fields
  const [newTitle, setNewTitle] = useState('');
  const [newSlug, setNewSlug] = useState('');
  const [newSubtitle, setNewSubtitle] = useState('');
  const [newPrice, setNewPrice] = useState('799');
  const [newOriginal, setNewOriginal] = useState('1499');
  const [newFeatures, setNewFeatures] = useState(
    'Complete choice-filling roadmap\nRound-by-round freeze/float strategy\nDirect WhatsApp mentor access',
  );

  const loadAdminData = useCallback(async (authToken: string) => {
    setLoading(true);
    setDataError('');
    try {
      const [enr, lds, crs] = await Promise.all([
        apiFetch<Enrollment[]>('/enrollments', { token: authToken, timeoutMs: 35000 }),
        apiFetch<Lead[]>('/leads', { token: authToken, timeoutMs: 35000 }),
        apiFetch<Course[]>('/courses', { timeoutMs: 35000 }).catch(() => [] as Course[]),
      ]);
      setEnrollments(enr);
      setLeads(lds);
      setCourses(crs);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to load dashboard';
      if (/401|unauthorized|invalid token|jwt/i.test(msg)) {
        setToken(null);
        AsyncStorage.removeItem(TOKEN_KEY).catch(() => {});
        setAuthError('Session expired. Please sign in again.');
      } else {
        setDataError(msg);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!visible) return;
    setAuthError('');
    AsyncStorage.getItem(TOKEN_KEY)
      .then((t) => {
        if (t) {
          setToken(t);
          loadAdminData(t);
        }
      })
      .catch(() => {});
  }, [visible, loadAdminData]);

  const handleSendAdminOtp = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      setAuthError('Please enter your admin email and password.');
      return;
    }
    setAuthError('');
    setLoading(true);
    try {
      const res = await apiFetch<{
        otpRequired: boolean;
        email: string;
        phoneMasked: string;
      }>('/auth/admin/send-otp', {
        method: 'POST',
        timeoutMs: 35000,
        body: JSON.stringify({ email: cleanEmail, password }),
      });
      setEmail(cleanEmail);
      setAdminOtpTarget(`${res.email} & WhatsApp (${res.phoneMasked})`);
      setAdminOtpStep(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Check credentials';
      setAuthError(msg);
      Alert.alert('Login Failed', msg);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyAdminOtp = async () => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanOtp = adminOtp.trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      setAuthError('Please enter the 6-digit 2FA OTP.');
      return;
    }
    setAuthError('');
    setLoading(true);
    try {
      const res = await apiFetch<{ accessToken?: string; access_token?: string; token?: string }>(
        '/auth/admin/verify-otp',
        {
          method: 'POST',
          timeoutMs: 35000,
          body: JSON.stringify({ email: cleanEmail, otp: cleanOtp }),
        },
      );
      const t = res.accessToken ?? res.access_token ?? res.token;
      if (!t) throw new Error('Invalid token response');
      await AsyncStorage.setItem(TOKEN_KEY, t);
      setToken(t);
      setPassword('');
      setAdminOtp('');
      setAdminOtpStep(false);
      loadAdminData(t);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Invalid OTP';
      setAuthError(msg);
      Alert.alert('Verification Failed', msg);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCourse = async () => {
    if (!token || !newTitle.trim() || !newSlug.trim() || !newSubtitle.trim()) {
      Alert.alert('Missing Fields', 'Fill title, slug, and subtitle.');
      return;
    }
    setLoading(true);
    try {
      const feats = newFeatures
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      await apiFetch('/courses', {
        method: 'POST',
        token,
        body: JSON.stringify({
          title: newTitle.trim(),
          slug: newSlug.trim().toLowerCase().replace(/\s+/g, '-'),
          subtitle: newSubtitle.trim(),
          priceInr: Number(newPrice) || 799,
          originalPriceInr: Number(newOriginal) || 1499,
          featuresJson: JSON.stringify(feats),
          isFeatured: true,
          isActive: true,
        }),
      });
      setNewTitle('');
      setNewSlug('');
      setNewSubtitle('');
      onCourseAdded();
      Alert.alert('Published!', 'New counseling plan is now live across web and mobile.');
      setTab('overview');
    } catch (err) {
      Alert.alert('Create Failed', err instanceof Error ? err.message : 'Error');
    } finally {
      setLoading(false);
    }
  };

  const verifiedCount = enrollments.filter((e) => e.paymentStatus === 'VERIFIED').length;
  const notEnrolledCount = enrollments.length - verifiedCount;
  const revenueInr = enrollments
    .filter((e) => e.paymentStatus === 'VERIFIED')
    .reduce((sum, e) => sum + e.amountPaidInr, 0);

  const counselingFilterOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of courses) {
      map.set(c.id, c.platform?.shortTag ? `${c.platform.shortTag} • ${c.title}` : c.title);
    }
    for (const en of enrollments) {
      if (en.course?.id && !map.has(en.course.id)) {
        map.set(
          en.course.id,
          en.course.platform?.shortTag ? `${en.course.platform.shortTag} • ${en.course.title}` : en.course.title,
        );
      }
    }
    return Array.from(map.entries()).map(([id, label]) => ({ id, label }));
  }, [courses, enrollments]);

  const filteredEnrollments = useMemo(() => {
    const q = orderQuery.trim().toLowerCase();
    return enrollments.filter((en) => {
      if (orderFilter === 'VERIFIED' && en.paymentStatus !== 'VERIFIED') return false;
      if (orderFilter === 'NOT_ENROLLED' && en.paymentStatus === 'VERIFIED') return false;
      if (counselingFilter !== 'ALL' && en.courseId !== counselingFilter) return false;
      if (!q) return true;
      const hay = [
        en.studentName,
        en.phone,
        en.email,
        en.examRank ?? '',
        en.category,
        en.utrNumber ?? '',
        en.course?.title ?? '',
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [enrollments, orderFilter, counselingFilter, orderQuery]);

  const handleMarkPaid = async (enId: string, status: 'VERIFIED' | 'REJECTED') => {
    if (!token) return;
    setLoading(true);
    try {
      await apiFetch(`/enrollments/${enId}/status`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ paymentStatus: status }),
      });
      await loadAdminData(token);
    } catch (err) {
      Alert.alert('Update Failed', err instanceof Error ? err.message : 'Unable to update status');
    } finally {
      setLoading(false);
    }
  };

  const openWhatsApp = (phoneRaw: string, msg: string) => {
    const digits = phoneRaw.replace(/\D/g, '');
    const waPhone = digits.length === 10 ? `91${digits}` : digits;
    if (!waPhone) return;
    Linking.openURL(`https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`).catch(() => {});
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[
          styles.container,
          { backgroundColor: colors.bg },
          Platform.OS === 'android' && kbHeight > 0 ? { paddingBottom: kbHeight } : null,
        ]}
      >
        <View style={[styles.topBar, { borderBottomColor: colors.border, backgroundColor: colors.card }]}>
          <Text style={[styles.topTitle, { color: colors.text }]}>
            Admin Command Center
          </Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {token && (
              <TouchableOpacity
                onPress={() => {
                  AsyncStorage.removeItem(TOKEN_KEY).catch(() => {});
                  setToken(null);
                }}
                style={[styles.pillBtn, { backgroundColor: colors.roseSoft }]}
              >
                <Text style={{ color: colors.rose, fontSize: 12, fontWeight: '700' }}>
                  Logout
                </Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              onPress={onClose}
              style={[styles.pillBtn, { backgroundColor: colors.cardAlt }]}
            >
              <Ionicons name="close" size={18} color={colors.text} />
            </TouchableOpacity>
          </View>
        </View>

        {!token ? (
          <ScrollView
            {...scrollProps}
            contentContainerStyle={[styles.loginBox, { paddingBottom: contentPaddingBottom }]}
          >
            <Text style={[styles.loginTitle, { color: colors.text }]}>
              Sign In to Admin Panel
            </Text>
            <Text style={{ color: colors.textMuted, fontSize: 13, marginBottom: 16 }}>
              Enter your registered College Info administrator credentials.
            </Text>

            {!!authError && (
              <View style={[styles.errorBanner, { backgroundColor: colors.roseSoft, borderColor: colors.rose }]}>
                <Ionicons name="alert-circle" size={16} color={colors.rose} />
                <Text style={{ color: colors.rose, fontSize: 12.5, fontWeight: '700', flex: 1 }}>
                  {authError}
                </Text>
              </View>
            )}

            {adminOtpStep ? (
              <>
                <Text style={{ color: colors.primary, fontSize: 12.5, fontWeight: '700', marginBottom: 10 }}>
                  2FA OTP sent to {adminOtpTarget}
                </Text>
                <TextInput
                  value={adminOtp}
                  onChangeText={(t) => setAdminOtp(t.replace(/\D/g, '').slice(0, 6))}
                  keyboardType="numeric"
                  maxLength={6}
                  placeholder="Enter 6-digit 2FA OTP"
                  placeholderTextColor={colors.textSubtle}
                  style={[
                    styles.input,
                    {
                      color: colors.text,
                      borderColor: colors.primary,
                      backgroundColor: colors.card,
                      textAlign: 'center',
                      fontSize: 18,
                      fontWeight: '900',
                      letterSpacing: 6,
                    },
                  ]}
                />
                <TouchableOpacity
                  onPress={handleVerifyAdminOtp}
                  disabled={loading}
                  style={[styles.submitBtn, { backgroundColor: colors.primary }]}
                >
                  {loading ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.submitBtnText}>Verify 2FA &amp; Unlock</Text>
                  )}
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    setAdminOtpStep(false);
                    setAdminOtp('');
                    setAuthError('');
                  }}
                  style={{ alignItems: 'center', marginTop: 12 }}
                >
                  <Text style={{ color: colors.textMuted, fontSize: 12.5, fontWeight: '700' }}>
                    ← Back to Credentials
                  </Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <TextInput
                  value={email}
                  onChangeText={(val) => {
                    setEmail(val);
                    if (authError) setAuthError('');
                  }}
                  onFocus={handleInputFocus}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  textContentType="emailAddress"
                  returnKeyType="next"
                  onSubmitEditing={() => passwordRef.current?.focus()}
                  placeholder="aditya.tiwari@collegeinfo.app"
                  placeholderTextColor={colors.textSubtle}
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.card }]}
                />
                <View style={[styles.passwordRow, { borderColor: colors.border, backgroundColor: colors.card }]}>
                  <TextInput
                    ref={passwordRef}
                    value={password}
                    onChangeText={(val) => {
                      setPassword(val);
                      if (authError) setAuthError('');
                    }}
                    onFocus={handleInputFocus}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                    textContentType="password"
                    returnKeyType="go"
                    onSubmitEditing={handleSendAdminOtp}
                    placeholder="Password"
                    placeholderTextColor={colors.textSubtle}
                    style={[styles.passwordInput, { color: colors.text }]}
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword((prev) => !prev)}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    style={styles.eyeBtn}
                  >
                    <Ionicons
                      name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                      size={20}
                      color={colors.textSubtle}
                    />
                  </TouchableOpacity>
                </View>
                <TouchableOpacity
                  onPress={handleSendAdminOtp}
                  disabled={loading}
                  style={[styles.submitBtn, { backgroundColor: colors.primary }]}
                >
                  {loading ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.submitBtnText}>Verify &amp; Send 2FA OTP</Text>
                  )}
                </TouchableOpacity>
              </>
            )}
          </ScrollView>
        ) : (
          <>
            <View style={styles.tabBar}>
              {(['overview', 'leads', 'create'] as const).map((t) => (
                <TouchableOpacity
                  key={t}
                  onPress={() => setTab(t)}
                  style={[
                    styles.tabBtn,
                    {
                      backgroundColor: tab === t ? colors.primary : colors.card,
                      borderColor: tab === t ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: tab === t ? '#FFFFFF' : colors.textMuted,
                      fontWeight: '700',
                      fontSize: 12.5,
                    }}
                  >
                    {t === 'overview'
                      ? 'Sales & Orders'
                      : t === 'leads'
                      ? `Leads (${leads.length})`
                      : '+ Add Plan'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <ScrollView
              {...scrollProps}
              contentContainerStyle={{ padding: 16, paddingBottom: contentPaddingBottom }}
            >
              {loading && <ActivityIndicator color={colors.primary} style={{ marginBottom: 12 }} />}
              {!!dataError && (
                <TouchableOpacity
                  onPress={() => token && loadAdminData(token)}
                  style={[styles.errorBanner, { backgroundColor: colors.roseSoft, borderColor: colors.rose }]}
                >
                  <Ionicons name="refresh" size={16} color={colors.rose} />
                  <Text style={{ color: colors.rose, fontSize: 12.5, fontWeight: '700', flex: 1 }}>
                    {dataError} — Tap to retry
                  </Text>
                </TouchableOpacity>
              )}

              {tab === 'overview' && (
                <>
                  <View style={styles.kpiRow}>
                    <View style={[styles.kpiCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                      <Text style={{ color: colors.textSubtle, fontSize: 11.5 }}>Verified Revenue</Text>
                      <Text style={{ color: colors.emerald, fontSize: 22, fontWeight: '900', marginTop: 4 }}>
                        ₹{revenueInr.toLocaleString('en-IN')}
                      </Text>
                    </View>
                    <View style={[styles.kpiCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                      <Text style={{ color: colors.textSubtle, fontSize: 11.5 }}>Paid vs Quit</Text>
                      <Text style={{ color: colors.primary, fontSize: 20, fontWeight: '900', marginTop: 4 }}>
                        {verifiedCount} Paid • {notEnrolledCount} Quit
                      </Text>
                    </View>
                  </View>

                  <TextInput
                    value={orderQuery}
                    onChangeText={setOrderQuery}
                    onFocus={handleInputFocus}
                    placeholder="Search candidate name, phone, email, rank..."
                    placeholderTextColor={colors.textSubtle}
                    style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.card }]}
                  />

                  {/* Enrollment Status Filter: All / Enrolled / Quit Checkout */}
                  <View style={styles.filterRow}>
                    {(
                      [
                        { key: 'ALL', label: `All (${enrollments.length})` },
                        { key: 'VERIFIED', label: `Enrolled (${verifiedCount})` },
                        { key: 'NOT_ENROLLED', label: `Quit / Unpaid (${notEnrolledCount})` },
                      ] as const
                    ).map((f) => {
                      const active = orderFilter === f.key;
                      return (
                        <TouchableOpacity
                          key={f.key}
                          onPress={() => setOrderFilter(f.key)}
                          style={[
                            styles.filterChip,
                            {
                              backgroundColor: active ? colors.primary : colors.card,
                              borderColor: active ? colors.primary : colors.border,
                            },
                          ]}
                        >
                          <Text
                            style={{
                              color: active ? '#FFFFFF' : colors.textMuted,
                              fontSize: 11.5,
                              fontWeight: '800',
                            }}
                          >
                            {f.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  {/* Counseling Service Filter */}
                  {counselingFilterOptions.length > 0 && (
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.counselingChipRow}
                    >
                      <TouchableOpacity
                        onPress={() => setCounselingFilter('ALL')}
                        style={[
                          styles.boardChip,
                          {
                            backgroundColor: counselingFilter === 'ALL' ? colors.primarySoft : colors.card,
                            borderColor: counselingFilter === 'ALL' ? colors.primary : colors.border,
                          },
                        ]}
                      >
                        <Text
                          style={{
                            color: counselingFilter === 'ALL' ? colors.primary : colors.textMuted,
                            fontSize: 11.5,
                            fontWeight: '800',
                          }}
                        >
                          All Services
                        </Text>
                      </TouchableOpacity>
                      {counselingFilterOptions.map((opt) => {
                        const active = counselingFilter === opt.id;
                        return (
                          <TouchableOpacity
                            key={opt.id}
                            onPress={() => setCounselingFilter(opt.id)}
                            style={[
                              styles.boardChip,
                              {
                                backgroundColor: active ? colors.primarySoft : colors.card,
                                borderColor: active ? colors.primary : colors.border,
                              },
                            ]}
                          >
                            <Text
                              numberOfLines={1}
                              style={{
                                color: active ? colors.primary : colors.textMuted,
                                fontSize: 11.5,
                                fontWeight: '700',
                                maxWidth: 180,
                              }}
                            >
                              {opt.label}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                  )}

                  <Text style={[styles.subTitle, { color: colors.text }]}>
                    Candidates ({filteredEnrollments.length})
                  </Text>
                  {filteredEnrollments.length === 0 ? (
                    <View style={[styles.rowCard, { backgroundColor: colors.card, borderColor: colors.border, alignItems: 'center', padding: 20 }]}>
                      <Text style={{ color: colors.textMuted, fontSize: 13 }}>
                        No candidates match this filter.
                      </Text>
                    </View>
                  ) : (
                    filteredEnrollments.map((en) => {
                      const isPaid = en.paymentStatus === 'VERIFIED';
                      const statusColor = isPaid
                        ? colors.emerald
                        : en.paymentStatus === 'REJECTED'
                        ? colors.rose
                        : colors.amber;
                      const statusLabel = isPaid
                        ? 'ENROLLED • PAID'
                        : en.paymentStatus === 'REJECTED'
                        ? 'FAILED / REJECTED'
                        : 'QUIT / NOT PAID';
                      const dateLabel = en.createdAt
                        ? new Date(en.createdAt).toLocaleString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : '';

                      return (
                        <View
                          key={en.id}
                          style={[styles.rowCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                        >
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                            <Text style={{ color: colors.text, fontWeight: '900', fontSize: 14.5, flex: 1 }}>
                              {en.studentName}
                            </Text>
                            <View style={{ backgroundColor: isPaid ? colors.emeraldSoft : en.paymentStatus === 'REJECTED' ? colors.roseSoft : colors.amberSoft, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 }}>
                              <Text style={{ color: statusColor, fontWeight: '800', fontSize: 10 }}>
                                {statusLabel} • ₹{en.amountPaidInr}
                              </Text>
                            </View>
                          </View>

                          <Text style={{ color: colors.primary, fontSize: 12.5, fontWeight: '700', marginTop: 4 }}>
                            {en.course?.platform?.shortTag ? `[${en.course.platform.shortTag}] ` : ''}
                            {en.course?.title ?? en.courseId}
                          </Text>

                          <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 4 }}>
                            Phone: {en.phone} • Rank: {en.examRank || 'N/A'} • {en.category}
                          </Text>
                          <Text style={{ color: colors.textSubtle, fontSize: 11.5, marginTop: 2 }}>
                            Email: {en.email}{dateLabel ? ` • ${dateLabel}` : ''}
                          </Text>
                          <Text style={{ color: colors.textSubtle, fontSize: 11, marginTop: 2 }}>
                            Ref: {en.utrNumber || 'Exited before completing payment'}
                          </Text>

                          <View style={styles.actionRow}>
                            <TouchableOpacity
                              onPress={() =>
                                openWhatsApp(
                                  en.phone,
                                  `Hi ${en.studentName}, this is College Info regarding your ${en.course?.title ?? 'counseling'} request.`,
                                )
                              }
                              style={[styles.actionBtn, { backgroundColor: '#10B981' }]}
                            >
                              <Ionicons name="logo-whatsapp" size={13} color="#FFFFFF" />
                              <Text style={styles.actionBtnTextLight}>WhatsApp</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              onPress={() => Linking.openURL(`tel:${en.phone}`).catch(() => {})}
                              style={[styles.actionBtn, { backgroundColor: colors.cardAlt, borderColor: colors.border, borderWidth: 1 }]}
                            >
                              <Ionicons name="call" size={13} color={colors.text} />
                              <Text style={{ color: colors.text, fontSize: 11.5, fontWeight: '700' }}>Call</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              onPress={() => Linking.openURL(`mailto:${en.email}`).catch(() => {})}
                              style={[styles.actionBtn, { backgroundColor: colors.cardAlt, borderColor: colors.border, borderWidth: 1 }]}
                            >
                              <Ionicons name="mail" size={13} color={colors.text} />
                              <Text style={{ color: colors.text, fontSize: 11.5, fontWeight: '700' }}>Email</Text>
                            </TouchableOpacity>
                            {!isPaid && (
                              <TouchableOpacity
                                onPress={() => handleMarkPaid(en.id, 'VERIFIED')}
                                style={[styles.actionBtn, { backgroundColor: colors.primarySoft }]}
                              >
                                <Ionicons name="checkmark-circle" size={13} color={colors.primary} />
                                <Text style={{ color: colors.primary, fontSize: 11.5, fontWeight: '800' }}>Mark Paid</Text>
                              </TouchableOpacity>
                            )}
                          </View>
                        </View>
                      );
                    })
                  )}
                </>
              )}

              {tab === 'leads' &&
                leads.map((ld) => (
                  <View
                    key={ld.id}
                    style={[styles.rowCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                  >
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                      <Text style={{ color: colors.text, fontWeight: '800', fontSize: 14 }}>
                        {ld.name} ({ld.phone})
                      </Text>
                      <Text style={{ color: colors.primary, fontWeight: '800', fontSize: 11.5 }}>
                        {ld.status}
                      </Text>
                    </View>
                    <Text style={{ color: colors.textMuted, fontSize: 12.5, marginTop: 4 }}>
                      {ld.targetCounseling} • Rank: {ld.examRank || 'N/A'}
                    </Text>
                    <View style={styles.actionRow}>
                      <TouchableOpacity
                        onPress={() =>
                          openWhatsApp(
                            ld.phone,
                            `Hi ${ld.name}, this is College Info following up on your ${ld.targetCounseling} callback request.`,
                          )
                        }
                        style={[styles.actionBtn, { backgroundColor: '#10B981' }]}
                      >
                        <Ionicons name="logo-whatsapp" size={13} color="#FFFFFF" />
                        <Text style={styles.actionBtnTextLight}>WhatsApp</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => Linking.openURL(`tel:${ld.phone}`).catch(() => {})}
                        style={[styles.actionBtn, { backgroundColor: colors.cardAlt, borderColor: colors.border, borderWidth: 1 }]}
                      >
                        <Ionicons name="call" size={13} color={colors.text} />
                        <Text style={{ color: colors.text, fontSize: 11.5, fontWeight: '700' }}>Call</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}

              {tab === 'create' && (
                <View style={[styles.rowCard, { backgroundColor: colors.card, borderColor: colors.border, padding: 16 }]}>
                  <Text style={[styles.subTitle, { color: colors.text, marginTop: 0 }]}>
                    Launch New Counseling Course
                  </Text>
                  <TextInput
                    value={newTitle}
                    onChangeText={setNewTitle}
                    onFocus={handleInputFocus}
                    placeholder="Course Title (e.g. WBJEE Counseling Pass)"
                    placeholderTextColor={colors.textSubtle}
                    style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.cardAlt }]}
                  />
                  <TextInput
                    value={newSlug}
                    onChangeText={setNewSlug}
                    onFocus={handleInputFocus}
                    placeholder="URL Slug (e.g. wbjee-pass)"
                    placeholderTextColor={colors.textSubtle}
                    style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.cardAlt }]}
                  />
                  <TextInput
                    value={newSubtitle}
                    onChangeText={setNewSubtitle}
                    onFocus={handleInputFocus}
                    placeholder="Short Subtitle"
                    placeholderTextColor={colors.textSubtle}
                    style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.cardAlt }]}
                  />
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <TextInput
                      value={newPrice}
                      onChangeText={setNewPrice}
                      onFocus={handleInputFocus}
                      keyboardType="number-pad"
                      placeholder="Price (INR)"
                      placeholderTextColor={colors.textSubtle}
                      style={[styles.input, { flex: 1, color: colors.text, borderColor: colors.border, backgroundColor: colors.cardAlt }]}
                    />
                    <TextInput
                      value={newOriginal}
                      onChangeText={setNewOriginal}
                      onFocus={handleInputFocus}
                      keyboardType="number-pad"
                      placeholder="MRP (INR)"
                      placeholderTextColor={colors.textSubtle}
                      style={[styles.input, { flex: 1, color: colors.text, borderColor: colors.border, backgroundColor: colors.cardAlt }]}
                    />
                  </View>
                  <TextInput
                    value={newFeatures}
                    onChangeText={setNewFeatures}
                    onFocus={handleInputFocus}
                    multiline
                    numberOfLines={4}
                    placeholder="One feature per line"
                    placeholderTextColor={colors.textSubtle}
                    style={[
                      styles.input,
                      { height: 92, textAlignVertical: 'top', color: colors.text, borderColor: colors.border, backgroundColor: colors.cardAlt },
                    ]}
                  />
                  <TouchableOpacity
                    onPress={handleCreateCourse}
                    disabled={loading}
                    style={[styles.submitBtn, { backgroundColor: colors.primary }]}
                  >
                    <Text style={styles.submitBtnText}>Publish Live Course</Text>
                  </TouchableOpacity>
                </View>
              )}
            </ScrollView>
          </>
        )}
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 48,
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  topTitle: {
    fontSize: 18,
    fontWeight: '900',
  },
  pillBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loginBox: {
    padding: 22,
    marginTop: 30,
  },
  loginTitle: {
    fontSize: 21,
    fontWeight: '900',
    marginBottom: 6,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    marginBottom: 10,
    paddingRight: 8,
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
  },
  eyeBtn: {
    padding: 6,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    marginBottom: 10,
  },
  submitBtn: {
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 6,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  tabBar: {
    flexDirection: 'row',
    gap: 8,
    padding: 14,
  },
  tabBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  kpiRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 18,
  },
  kpiCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
  },
  subTitle: {
    fontSize: 16,
    fontWeight: '900',
    marginBottom: 10,
  },
  rowCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 13,
    marginBottom: 10,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  filterChip: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 11,
    paddingVertical: 8,
    alignItems: 'center',
  },
  counselingChipRow: {
    gap: 8,
    paddingBottom: 14,
  },
  boardChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6.5,
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6.5,
    borderRadius: 9,
  },
  actionBtnTextLight: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '800',
  },
});
