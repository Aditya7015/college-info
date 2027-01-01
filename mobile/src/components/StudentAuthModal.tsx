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

export function StudentAuthModal() {
  const { colors } = useTheme();
  const { modalOpen, modalOptions, closeAuthModal, login, register } = useStudentAuth();
  const [mode, setMode] = useState<'register' | 'login'>('register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [examRank, setExamRank] = useState('');
  const [targetCounseling, setTargetCounseling] = useState('JOSAA');
  const [homeState, setHomeState] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!modalOpen) return;
    setMode(modalOptions.mode ?? 'register');
    setError('');
    if (modalOptions.prefillRank) setExamRank(modalOptions.prefillRank);
    if (modalOptions.prefillCounseling && modalOptions.prefillCounseling !== 'ALL') {
      setTargetCounseling(modalOptions.prefillCounseling);
    }
    if (modalOptions.prefillHomeState) setHomeState(modalOptions.prefillHomeState);
  }, [modalOpen, modalOptions]);

  const handleSubmit = async () => {
    setError('');
    if (!email.trim() || password.trim().length < 6) {
      setError('Please enter a valid email and password (min 6 characters).');
      return;
    }
    if (mode === 'register' && (name.trim().length < 2 || phone.trim().length < 7)) {
      setError('Please enter your full name and 10-digit WhatsApp number.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'register') {
        await register({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          password: password.trim(),
          examRank: examRank.trim() || undefined,
          targetCounseling,
          homeState: homeState.trim() || undefined,
        });
      } else {
        await login(email.trim(), password.trim());
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete request.');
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
                100% FREE STUDENT ACCOUNT
              </Text>
              <Text style={[styles.title, { color: colors.text }]}>
                {mode === 'register' ? 'Unlock Rank Predictor' : 'Welcome Back'}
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
            {modalOptions.reason ||
              'Create a free account to unlock live 9-board cutoff predictions, save your rank, and receive counseling alerts.'}
          </Text>

          <View style={[styles.tabs, { backgroundColor: colors.cardAlt, borderColor: colors.border }]}>
            <TouchableOpacity
              onPress={() => {
                setMode('register');
                setError('');
              }}
              style={[
                styles.tabBtn,
                mode === 'register' && { backgroundColor: colors.card },
              ]}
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
                setError('');
              }}
              style={[
                styles.tabBtn,
                mode === 'login' && { backgroundColor: colors.card },
              ]}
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
                  onChangeText={setExamRank}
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
              style={[styles.submitBtn, { backgroundColor: colors.primary, opacity: loading ? 0.65 : 1 }]}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.submitText}>
                  {mode === 'register' ? 'Create Free Account & Unlock' : 'Sign In'}
                </Text>
              )}
            </TouchableOpacity>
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
  submitBtn: {
    marginTop: 18,
    marginBottom: 12,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  submitText: { color: '#FFFFFF', fontSize: 14.5, fontWeight: '800' },
});
