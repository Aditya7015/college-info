import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { ComponentRef, useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { apiFetch, Enrollment, Lead } from '../lib/api';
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
  const [authError, setAuthError] = useState('');
  const [dataError, setDataError] = useState('');
  const [loading, setLoading] = useState(false);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const { kbHeight, contentPaddingBottom, scrollProps, handleInputFocus } =
    useKeyboardScroll(48);
  const [tab, setTab] = useState<'overview' | 'leads' | 'create'>('overview');
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);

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
      const [enr, lds] = await Promise.all([
        apiFetch<Enrollment[]>('/enrollments', { token: authToken, timeoutMs: 35000 }),
        apiFetch<Lead[]>('/leads', { token: authToken, timeoutMs: 35000 }),
      ]);
      setEnrollments(enr);
      setLeads(lds);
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

  const handleLogin = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      setAuthError('Please enter your admin email and password.');
      return;
    }
    setAuthError('');
    setLoading(true);
    try {
      const res = await apiFetch<{ accessToken?: string; access_token?: string; token?: string }>(
        '/auth/login',
        {
          method: 'POST',
          timeoutMs: 35000,
          body: JSON.stringify({ email: cleanEmail, password }),
        },
      );
      const t = res.accessToken ?? res.access_token ?? res.token;
      if (!t) throw new Error('Invalid token response');
      await AsyncStorage.setItem(TOKEN_KEY, t);
      setEmail(cleanEmail);
      setToken(t);
      setPassword('');
      loadAdminData(t);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Check credentials';
      setAuthError(msg);
      Alert.alert('Login Failed', msg);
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
  const revenueInr = enrollments
    .filter((e) => e.paymentStatus === 'VERIFIED')
    .reduce((sum, e) => sum + e.amountPaidInr, 0);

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
              placeholder="Admin Email"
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
                onSubmitEditing={handleLogin}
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
              onPress={handleLogin}
              disabled={loading}
              style={[styles.submitBtn, { backgroundColor: colors.primary }]}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.submitBtnText}>Sign In</Text>
              )}
            </TouchableOpacity>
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
                      <Text style={{ color: colors.textSubtle, fontSize: 11.5 }}>Paid Enrollments</Text>
                      <Text style={{ color: colors.primary, fontSize: 22, fontWeight: '900', marginTop: 4 }}>
                        {verifiedCount} / {enrollments.length}
                      </Text>
                    </View>
                  </View>

                  <Text style={[styles.subTitle, { color: colors.text }]}>Recent Enrollments</Text>
                  {enrollments.map((en) => (
                    <View
                      key={en.id}
                      style={[styles.rowCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                    >
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                        <Text style={{ color: colors.text, fontWeight: '800', fontSize: 14 }}>
                          {en.studentName}
                        </Text>
                        <Text
                          style={{
                            color: en.paymentStatus === 'VERIFIED' ? colors.emerald : colors.amber,
                            fontWeight: '800',
                            fontSize: 11.5,
                          }}
                        >
                          {en.paymentStatus} • ₹{en.amountPaidInr}
                        </Text>
                      </View>
                      <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 4 }}>
                        {en.course?.title ?? en.courseId} • {en.phone}
                      </Text>
                    </View>
                  ))}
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
});
