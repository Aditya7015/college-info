import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
import { useStudentAuth } from '../lib/studentAuth';
import { useTheme } from '../lib/theme';

const COUNSELING_OPTIONS = [
  'JOSAA',
  'CSAB',
  'AKTU',
  'MPDTE',
  'JAC_DELHI',
  'JAC_CHD',
  'IPU',
  'WBJEE',
  'REAP',
];

function validateClientPhone(raw: string): string | null {
  const cleaned = raw.replace(/[\s\-().]/g, '');
  let digits = cleaned.startsWith('+') ? cleaned.slice(1) : cleaned;
  if (digits.startsWith('91') && digits.length === 12) digits = digits.slice(2);
  else if (digits.startsWith('0') && digits.length === 11) digits = digits.slice(1);
  if (digits.length === 10 && /^[6-9]\d{9}$/.test(digits)) return digits;
  if (/^\d{11,15}$/.test(digits)) return `+${digits}`;
  return null;
}

export function StudentAuthModal() {
  const { colors } = useTheme();
  const { modalOpen, modalOptions, closeAuthModal, sendOtp, login, register } = useStudentAuth();
  const [mode, setMode] = useState<'register' | 'login'>('register');
  const [step, setStep] = useState<'details' | 'otp'>('details');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [examRank, setExamRank] = useState('');
  const [targetCounseling, setTargetCounseling] = useState('JOSAA');
  const [homeState, setHomeState] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!modalOpen) return;
    setMode(modalOptions.mode ?? 'register');
    setStep('details');
    setOtp('');
    setError('');
    if (modalOptions.prefillRank) setExamRank(modalOptions.prefillRank);
    if (modalOptions.prefillCounseling && modalOptions.prefillCounseling !== 'ALL') {
      setTargetCounseling(modalOptions.prefillCounseling);
    }
    if (modalOptions.prefillHomeState) setHomeState(modalOptions.prefillHomeState);
  }, [modalOpen, modalOptions]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const handleRequestOtp = async () => {
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const normalizedPhone = validateClientPhone(phone);
    if (cleanName.length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!normalizedPhone) {
      setError('Please enter a valid 10-digit Indian mobile number (starting with 6-9).');
      return;
    }
    if (password.trim().length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setError('');
    setLoading(true);
    try {
      const res = await sendOtp({ name: cleanName, email: cleanEmail, phone: normalizedPhone });
      setCooldown(res.cooldownSeconds || 45);
      setStep('otp');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    setError('');
    if (mode === 'login') {
      if (!email.trim() || password.trim().length < 6) {
        setError('Please enter your email and password.');
        return;
      }
      setLoading(true);
      try {
        await login(email.trim(), password.trim());
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Invalid credentials.');
      } finally {
        setLoading(false);
      }
      return;
    }

    if (step === 'details') {
      await handleRequestOtp();
      return;
    }

    const cleanOtp = otp.trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      setError('Please enter the 6-digit verification code sent to your email.');
      return;
    }

    setLoading(true);
    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        phone: validateClientPhone(phone) || phone.trim(),
        password: password.trim(),
        otp: cleanOtp,
        examRank: examRank.trim() || undefined,
        targetCounseling,
        homeState: homeState.trim() || undefined,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={modalOpen} animationType="slide" transparent onRequestClose={closeAuthModal}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.backdrop}
      >
        <View style={[styles.sheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.headerRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.kicker, { color: colors.primary }]}>
                100% FREE VERIFIED ACCOUNT
              </Text>
              <Text style={[styles.title, { color: colors.text }]}>
                {mode === 'login'
                  ? 'Welcome Back'
                  : step === 'otp'
                    ? 'Verify Your Email'
                    : 'Unlock Rank Predictor'}
              </Text>
            </View>
            <TouchableOpacity
              onPress={closeAuthModal}
              style={[styles.closeBtn, { backgroundColor: colors.cardAlt }]}
            >
              <Ionicons name="close" size={20} color={colors.text} />
            </TouchableOpacity>
          </View>

          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            {mode === 'register' && step === 'otp'
              ? `Enter the 6-digit code sent to ${email.trim()} and your WhatsApp (${phone.trim()}).`
              : modalOptions.reason ||
                'Create a free account to unlock live 9-board cutoff predictions, save your rank, and receive counseling alerts.'}
          </Text>

          <View style={[styles.tabs, { backgroundColor: colors.cardAlt, borderColor: colors.border }]}>
            <TouchableOpacity
              onPress={() => {
                setMode('register');
                setStep('details');
                setError('');
              }}
              style={[styles.tabBtn, mode === 'register' && { backgroundColor: colors.card }]}
            >
              <Text
                style={{
                  fontSize: 12.5,
                  fontWeight: '800',
                  color: mode === 'register' ? colors.primary : colors.textMuted,
                }}
              >
                Create Account
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                setMode('login');
                setStep('details');
                setError('');
              }}
              style={[styles.tabBtn, mode === 'login' && { backgroundColor: colors.card }]}
            >
              <Text
                style={{
                  fontSize: 12.5,
                  fontWeight: '800',
                  color: mode === 'login' ? colors.primary : colors.textMuted,
                }}
              >
                Sign In
              </Text>
            </TouchableOpacity>
          </View>

          {!!error && (
            <View style={[styles.errorBox, { backgroundColor: colors.roseSoft }]}>
              <Text style={{ color: colors.rose, fontSize: 12, fontWeight: '700' }}>{error}</Text>
            </View>
          )}

          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {mode === 'register' && step === 'otp' ? (
              <>
                <Text style={[styles.label, { color: colors.textMuted }]}>
                  6-Digit Email OTP *
                </Text>
                <TextInput
                  value={otp}
                  onChangeText={(t) => setOtp(t.replace(/\D/g, '').slice(0, 6))}
                  keyboardType="numeric"
                  maxLength={6}
                  placeholder="Enter 6-digit code"
                  placeholderTextColor={colors.textSubtle}
                  style={[
                    styles.input,
                    {
                      color: colors.text,
                      borderColor: colors.primary,
                      backgroundColor: colors.cardAlt,
                      textAlign: 'center',
                      fontSize: 20,
                      fontWeight: '900',
                      letterSpacing: 8,
                    },
                  ]}
                />

                <View style={styles.otpActions}>
                  <TouchableOpacity
                    onPress={() => {
                      setStep('details');
                      setError('');
                    }}
                  >
                    <Text style={{ color: colors.textMuted, fontSize: 12.5, fontWeight: '700' }}>
                      ← Edit details
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity disabled={cooldown > 0 || loading} onPress={handleRequestOtp}>
                    <Text
                      style={{
                        color: cooldown > 0 ? colors.textSubtle : colors.primary,
                        fontSize: 12.5,
                        fontWeight: '800',
                      }}
                    >
                      {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
                    </Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  disabled={loading}
                  onPress={handleSubmit}
                  style={[
                    styles.submitBtn,
                    { backgroundColor: colors.primary, opacity: loading ? 0.65 : 1 },
                  ]}
                >
                  {loading ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.submitText}>Verify &amp; Unlock Predictor</Text>
                  )}
                </TouchableOpacity>
              </>
            ) : (
              <>
                {mode === 'register' && (
                  <>
                    <Text style={[styles.label, { color: colors.textMuted }]}>Full Name *</Text>
                    <TextInput
                      value={name}
                      onChangeText={setName}
                      placeholder="e.g. Aarav Sharma"
                      placeholderTextColor={colors.textSubtle}
                      style={[
                        styles.input,
                        { color: colors.text, borderColor: colors.border, backgroundColor: colors.cardAlt },
                      ]}
                    />

                    <Text style={[styles.label, { color: colors.textMuted }]}>WhatsApp / Phone *</Text>
                    <TextInput
                      value={phone}
                      onChangeText={setPhone}
                      keyboardType="phone-pad"
                      placeholder="10-digit mobile number"
                      placeholderTextColor={colors.textSubtle}
                      style={[
                        styles.input,
                        { color: colors.text, borderColor: colors.border, backgroundColor: colors.cardAlt },
                      ]}
                    />

                    <Text style={[styles.label, { color: colors.textMuted }]}>JEE / State Rank</Text>
                    <TextInput
                      value={examRank}
                      onChangeText={(t) => setExamRank(t.replace(/\D/g, ''))}
                      keyboardType="numeric"
                      placeholder="e.g. 35000"
                      placeholderTextColor={colors.textSubtle}
                      style={[
                        styles.input,
                        { color: colors.text, borderColor: colors.border, backgroundColor: colors.cardAlt },
                      ]}
                    />

                    <Text style={[styles.label, { color: colors.textMuted }]}>Target Counseling</Text>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={{ gap: 6, marginTop: 6, marginBottom: 4 }}
                    >
                      {COUNSELING_OPTIONS.map((opt) => {
                        const active = opt === targetCounseling;
                        return (
                          <TouchableOpacity
                            key={opt}
                            onPress={() => setTargetCounseling(opt)}
                            style={[
                              styles.chip,
                              {
                                backgroundColor: active ? colors.primary : colors.cardAlt,
                                borderColor: active ? colors.primary : colors.border,
                              },
                            ]}
                          >
                            <Text
                              style={{
                                fontSize: 11.5,
                                fontWeight: '700',
                                color: active ? '#FFFFFF' : colors.textMuted,
                              }}
                            >
                              {opt}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                  </>
                )}

                <Text style={[styles.label, { color: colors.textMuted }]}>Email Address *</Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  placeholder="you@example.com"
                  placeholderTextColor={colors.textSubtle}
                  style={[
                    styles.input,
                    { color: colors.text, borderColor: colors.border, backgroundColor: colors.cardAlt },
                  ]}
                />

                <Text style={[styles.label, { color: colors.textMuted }]}>Password *</Text>
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  placeholder={mode === 'register' ? 'Minimum 6 characters' : 'Enter your password'}
                  placeholderTextColor={colors.textSubtle}
                  style={[
                    styles.input,
                    { color: colors.text, borderColor: colors.border, backgroundColor: colors.cardAlt },
                  ]}
                />

                <TouchableOpacity
                  disabled={loading}
                  onPress={handleSubmit}
                  style={[
                    styles.submitBtn,
                    { backgroundColor: colors.primary, opacity: loading ? 0.65 : 1 },
                  ]}
                >
                  {loading ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.submitText}>
                      {mode === 'register' ? 'Send Email OTP & Continue' : 'Sign In'}
                    </Text>
                  )}
                </TouchableOpacity>
              </>
            )}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(2, 6, 23, 0.72)',
  },
  sheet: {
    maxHeight: '88%',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderTopWidth: 1,
    padding: 20,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  kicker: { fontSize: 10.5, fontWeight: '900', letterSpacing: 1 },
  title: { fontSize: 19, fontWeight: '900', marginTop: 2 },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subtitle: { fontSize: 12.5, lineHeight: 18, marginTop: 8 },
  tabs: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    padding: 4,
    marginTop: 14,
    marginBottom: 8,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9,
    alignItems: 'center',
  },
  errorBox: { padding: 10, borderRadius: 10, marginBottom: 8 },
  label: { fontSize: 11.5, fontWeight: '700', marginTop: 10 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 14,
    marginTop: 5,
  },
  chip: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  otpActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },
  submitBtn: {
    marginTop: 18,
    marginBottom: 12,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  submitText: { color: '#FFFFFF', fontSize: 14.5, fontWeight: '800' },
});
