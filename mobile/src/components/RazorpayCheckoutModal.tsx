import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useState } from 'react';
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
  useWindowDimensions,
  View,
} from 'react-native';
import { WebView } from 'react-native-webview';
import {
  apiFetch,
  Course,
  EnrollmentOrderResponse,
  WEB_URL,
} from '../lib/api';
import { useStudentAuth } from '../lib/studentAuth';
import { useTheme } from '../lib/theme';
import { useKeyboardScroll } from '../lib/useKeyboardScroll';

interface RazorpayCheckoutModalProps {
  course: Course | null;
  whatsappNumber?: string;
  onClose: () => void;
}

const CATEGORIES = ['GENERAL', 'OBC-NCL', 'EWS', 'SC', 'ST'];

export function RazorpayCheckoutModal({
  course,
  whatsappNumber = '+919416341454',
  onClose,
}: RazorpayCheckoutModalProps) {
  const { colors } = useTheme();
  const { user, openAuthModal, register } = useStudentAuth();
  const { height: winHeight } = useWindowDimensions();
  const { kbHeight, contentPaddingBottom, scrollProps, handleInputFocus } =
    useKeyboardScroll(44);
  const [step, setStep] = useState<'details' | 'razorpay' | 'upi' | 'done'>('details');
  const [studentName, setStudentName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [examRank, setExamRank] = useState('');
  const [category, setCategory] = useState('GENERAL');
  const [createAccount, setCreateAccount] = useState(false);
  const [accountPassword, setAccountPassword] = useState('');
  const [utrNumber, setUtrNumber] = useState('');
  const [paymentId, setPaymentId] = useState('');
  const [isAutoVerified, setIsAutoVerified] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [order, setOrder] = useState<EnrollmentOrderResponse | null>(null);

  const razorpayHtml = useMemo(() => {
    if (!order?.razorpay) return '';
    const r = order.razorpay;
    const payload = JSON.stringify({
      key: r.keyId,
      amount: r.amount,
      currency: r.currency,
      name: r.name,
      description: r.description,
      order_id: r.orderId,
      prefill: {
        name: studentName.trim(),
        email: email.trim(),
        contact: phone.trim(),
      },
      notes: {
        enrollmentId: order.enrollment.id,
        examRank: examRank.trim() || 'N/A',
        category,
      },
      theme: { color: '#2563EB' },
    });

    return `<!DOCTYPE html>
<html>
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0" />
    <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
    <style>
      body { font-family: system-ui, -apple-system, sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 90vh; margin: 0; background: #F8F9FC; color: #0F172A; }
      .loader { border: 4px solid #E2E8F0; border-top: 4px solid #2563EB; border-radius: 50%; width: 36px; height: 36px; animation: spin 0.9s linear infinite; margin-bottom: 14px; }
      @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
      button { background: #2563EB; color: #fff; border: 0; padding: 12px 20px; border-radius: 12px; font-weight: 700; margin-top: 12px; font-size: 14px; }
    </style>
  </head>
  <body>
    <div class="loader"></div>
    <div>Connecting securely to Razorpay...</div>
    <button onclick="openRzp()">Tap here if checkout doesn't open</button>
    <script>
      var options = ${payload};
      options.handler = function (response) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'SUCCESS', data: response }));
      };
      options.modal = {
        ondismiss: function () {
          window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'DISMISSED' }));
        }
      };
      function openRzp() {
        try {
          var rzp = new Razorpay(options);
          rzp.on('payment.failed', function (resp) {
            window.ReactNativeWebView.postMessage(JSON.stringify({
              type: 'FAILED',
              message: (resp && resp.error && resp.error.description) || 'Payment failed'
            }));
          });
          rzp.open();
        } catch (e) {
          window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'FAILED', message: e.message }));
        }
      }
      setTimeout(openRzp, 250);
    </script>
  </body>
</html>`;
  }, [order, studentName, email, phone, examRank, category]);

  useEffect(() => {
    if (!user) return;
    setStudentName((prev) => prev || user.name || '');
    setEmail((prev) => prev || user.email || '');
    setPhone((prev) => prev || user.phone || '');
    setExamRank((prev) => prev || user.examRank || '');
  }, [user]);

  if (!course) return null;

  const handleCreateOrder = async () => {
    if (!studentName.trim() || !email.trim() || phone.trim().length < 8) {
      setError('Please enter your full name, valid email, and 10-digit WhatsApp number.');
      return;
    }

    setError('');
    setLoading(true);
    try {
      if (!user && createAccount && accountPassword.trim().length >= 6) {
        try {
          await register({
            name: studentName.trim(),
            email: email.trim(),
            phone: phone.trim(),
            password: accountPassword.trim(),
            examRank: examRank.trim() || undefined,
          });
        } catch {
          // Non-blocking: guest checkout continues even if email already exists
        }
      }
      const res = await apiFetch<EnrollmentOrderResponse>('/enrollments', {
        method: 'POST',
        body: JSON.stringify({
          studentName: studentName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          examRank: examRank.trim(),
          category,
          courseId: course.id,
        }),
      });
      setOrder(res);
      if (res.razorpay) {
        setStep('razorpay');
      } else {
        setStep('upi');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start checkout.');
    } finally {
      setLoading(false);
    }
  };

  const handleRazorpayMessage = async (raw: string) => {
    try {
      const msg = JSON.parse(raw);
      if (msg.type === 'SUCCESS' && order) {
        setLoading(true);
        await apiFetch(`/enrollments/${order.enrollment.id}/razorpay/verify`, {
          method: 'POST',
          body: JSON.stringify(msg.data),
        });
        setPaymentId(msg.data?.razorpay_payment_id ?? '');
        setIsAutoVerified(true);
        setStep('done');
        setLoading(false);
      } else if (msg.type === 'FAILED') {
        setError(msg.message || 'Payment failed. Please retry.');
        setStep('details');
      } else if (msg.type === 'DISMISSED') {
        setStep('details');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Signature verification failed');
      setStep('details');
      setLoading(false);
    }
  };

  const handleSubmitUtr = async () => {
    if (!order || utrNumber.trim().length < 6) {
      setError('Enter a valid 12-digit UTR / transaction ID.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await apiFetch(`/enrollments/${order.enrollment.id}/utr`, {
        method: 'PATCH',
        body: JSON.stringify({ utrNumber: utrNumber.trim() }),
      });
      setIsAutoVerified(false);
      setStep('done');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit UTR');
    } finally {
      setLoading(false);
    }
  };

  const sheetMaxHeight =
    kbHeight > 0 ? Math.max(280, winHeight - kbHeight - 36) : Math.round(winHeight * 0.91);

  return (
    <Modal visible animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[
          styles.backdrop,
          Platform.OS === 'android' && kbHeight > 0 ? { paddingBottom: kbHeight } : null,
        ]}
      >
        <View style={[styles.sheet, { backgroundColor: colors.card, maxHeight: sheetMaxHeight }]}>
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <View style={{ flex: 1 }}>
              <View style={styles.secureBadge}>
                <Ionicons name="shield-checkmark" size={14} color={colors.emerald} />
                <Text style={[styles.secureText, { color: colors.emerald }]}>
                  Razorpay Live Checkout • UPI / Cards / NetBanking
                </Text>
              </View>
              <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
                {course.title}
              </Text>
              <Text style={[styles.amountText, { color: colors.textMuted }]}>
                Payable: <Text style={{ fontWeight: '900', color: colors.text }}>₹{course.priceInr}</Text>
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: colors.cardAlt }]}
            >
              <Ionicons name="close" size={20} color={colors.text} />
            </TouchableOpacity>
          </View>

          {!!error && (
            <View style={[styles.errorBox, { backgroundColor: colors.roseSoft }]}>
              <Text style={{ color: colors.rose, fontSize: 12.5, fontWeight: '600' }}>
                {error}
              </Text>
            </View>
          )}

          {step === 'details' && (
            <ScrollView
              {...scrollProps}
              contentContainerStyle={[styles.formBody, { paddingBottom: contentPaddingBottom }]}
            >
              {!user && (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: colors.border,
                    backgroundColor: colors.cardAlt,
                    paddingHorizontal: 12,
                    paddingVertical: 9,
                    marginBottom: 8,
                  }}
                >
                  <Text style={{ color: colors.textMuted, fontSize: 11.5 }}>
                    No account needed to enroll.
                  </Text>
                  <TouchableOpacity onPress={() => openAuthModal({ mode: 'login' })}>
                    <Text style={{ color: colors.primary, fontSize: 11.5, fontWeight: '800' }}>
                      Sign in
                    </Text>
                  </TouchableOpacity>
                </View>
              )}

              <Text style={[styles.label, { color: colors.textMuted }]}>Student Full Name *</Text>
              <TextInput
                value={studentName}
                onChangeText={setStudentName}
                onFocus={handleInputFocus}
                placeholder="e.g. Aditya Tiwari"
                placeholderTextColor={colors.textSubtle}
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.cardAlt }]}
              />

              <Text style={[styles.label, { color: colors.textMuted }]}>Email Address *</Text>
              <TextInput
                value={email}
                onChangeText={setEmail}
                onFocus={handleInputFocus}
                keyboardType="email-address"
                autoCapitalize="none"
                placeholder="aditya@gmail.com"
                placeholderTextColor={colors.textSubtle}
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.cardAlt }]}
              />

              <Text style={[styles.label, { color: colors.textMuted }]}>WhatsApp Phone *</Text>
              <TextInput
                value={phone}
                onChangeText={setPhone}
                onFocus={handleInputFocus}
                keyboardType="phone-pad"
                placeholder="10-digit mobile number"
                placeholderTextColor={colors.textSubtle}
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.cardAlt }]}
              />

              <Text style={[styles.label, { color: colors.textMuted }]}>
                JEE Main Rank / Percentile (Optional)
              </Text>
              <TextInput
                value={examRank}
                onChangeText={setExamRank}
                onFocus={handleInputFocus}
                placeholder="e.g. 42500"
                placeholderTextColor={colors.textSubtle}
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.cardAlt }]}
              />

              <Text style={[styles.label, { color: colors.textMuted }]}>Category</Text>
              <View style={styles.catRow}>
                {CATEGORIES.map((cat) => {
                  const active = cat === category;
                  return (
                    <TouchableOpacity
                      key={cat}
                      onPress={() => setCategory(cat)}
                      style={[
                        styles.catChip,
                        {
                          backgroundColor: active ? colors.primary : colors.cardAlt,
                          borderColor: active ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: '700',
                          color: active ? '#FFFFFF' : colors.textMuted,
                        }}
                      >
                        {cat}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {!user && (
                <View
                  style={{
                    marginTop: 14,
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: colors.border,
                    backgroundColor: colors.cardAlt,
                    padding: 12,
                  }}
                >
                  <TouchableOpacity
                    onPress={() => setCreateAccount((v) => !v)}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}
                  >
                    <Ionicons
                      name={createAccount ? 'checkbox' : 'square-outline'}
                      size={18}
                      color={createAccount ? colors.primary : colors.textMuted}
                    />
                    <Text style={{ color: colors.text, fontSize: 12, fontWeight: '700', flex: 1 }}>
                      Also create a free account (optional — unlocks Rank Predictor)
                    </Text>
                  </TouchableOpacity>
                  {createAccount && (
                    <TextInput
                      value={accountPassword}
                      onChangeText={setAccountPassword}
                      secureTextEntry
                      placeholder="Set a password (min 6 chars)"
                      placeholderTextColor={colors.textSubtle}
                      style={[
                        styles.input,
                        {
                          marginTop: 10,
                          color: colors.text,
                          borderColor: colors.border,
                          backgroundColor: colors.card,
                        },
                      ]}
                    />
                  )}
                </View>
              )}

              <TouchableOpacity
                onPress={handleCreateOrder}
                disabled={loading}
                style={[styles.payBtn, { backgroundColor: colors.primary }]}
              >
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <>
                    <Ionicons name="card" size={18} color="#FFFFFF" />
                    <Text style={styles.payBtnText}>
                      Pay ₹{course.priceInr} via Razorpay
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </ScrollView>
          )}

          {step === 'razorpay' && (
            <View style={{ height: 480 }}>
              <WebView
                originWhitelist={['*']}
                source={{ html: razorpayHtml, baseUrl: WEB_URL }}
                javaScriptEnabled
                domStorageEnabled
                onMessage={(event) => handleRazorpayMessage(event.nativeEvent.data)}
                onShouldStartLoadWithRequest={(req) => {
                  const url = req.url;
                  if (
                    url.startsWith('upi://') ||
                    url.startsWith('tez://') ||
                    url.startsWith('phonepe://') ||
                    url.startsWith('paytmmp://') ||
                    url.startsWith('bhim://') ||
                    url.startsWith('credpay://')
                  ) {
                    Linking.openURL(url).catch(() => {
                      Alert.alert('UPI App Not Found', 'Please choose another UPI ID or Card in Razorpay.');
                    });
                    return false;
                  }
                  return true;
                }}
              />
            </View>
          )}

          {step === 'upi' && order && (
            <ScrollView
              {...scrollProps}
              contentContainerStyle={[styles.formBody, { paddingBottom: contentPaddingBottom }]}
            >
              <Text style={[styles.label, { color: colors.text }]}>
                Direct UPI Payment (₹{order.upi.amount})
              </Text>
              <Text style={{ color: colors.textMuted, fontSize: 13, marginBottom: 12 }}>
                Pay via any UPI app to {order.upi.vpa}, then submit your 12-digit UTR number below.
              </Text>
              <TouchableOpacity
                onPress={() => Linking.openURL(order.upi.upiUri).catch(() => {})}
                style={[styles.payBtn, { backgroundColor: colors.emerald, marginBottom: 16 }]}
              >
                <Ionicons name="open-outline" size={18} color="#FFFFFF" />
                <Text style={styles.payBtnText}>Open Installed UPI App</Text>
              </TouchableOpacity>

              <TextInput
                value={utrNumber}
                onChangeText={setUtrNumber}
                onFocus={handleInputFocus}
                placeholder="Enter 12-digit UTR / Ref ID"
                placeholderTextColor={colors.textSubtle}
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.cardAlt }]}
              />
              <TouchableOpacity
                onPress={handleSubmitUtr}
                disabled={loading}
                style={[styles.payBtn, { backgroundColor: colors.primary }]}
              >
                <Text style={styles.payBtnText}>
                  {loading ? 'Submitting...' : 'Confirm Payment'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          )}

          {step === 'done' && (
            <View style={styles.doneBox}>
              <View style={[styles.doneIcon, { backgroundColor: colors.emeraldSoft }]}>
                <Ionicons name="checkmark-done-circle" size={48} color={colors.emerald} />
              </View>
              <Text style={[styles.doneTitle, { color: colors.text }]}>
                {isAutoVerified ? 'Enrollment Confirmed!' : 'Payment Reference Submitted'}
              </Text>
              <Text style={[styles.doneSub, { color: colors.textMuted }]}>
                {isAutoVerified
                  ? `Razorpay Payment ID ${paymentId || 'Verified'} confirmed automatically. Our mentor team will reach out on WhatsApp (${phone}) shortly.`
                  : 'Your UTR has been logged for quick verification. You can message us directly on WhatsApp.'}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  const clean = whatsappNumber.replace(/\D/g, '');
                  Linking.openURL(
                    `https://wa.me/${clean}?text=${encodeURIComponent(
                      `Hi College Info, I just enrolled in ${course.title} (${studentName}). Payment ID: ${paymentId || utrNumber}`,
                    )}`,
                  ).catch(() => {});
                }}
                style={[styles.payBtn, { backgroundColor: colors.emerald, width: '100%' }]}
              >
                <Ionicons name="logo-whatsapp" size={18} color="#FFFFFF" />
                <Text style={styles.payBtnText}>Chat with Mentor on WhatsApp</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={onClose} style={{ marginTop: 14, padding: 8 }}>
                <Text style={{ color: colors.textMuted, fontWeight: '700' }}>Done</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.72)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    maxHeight: '92%',
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 18,
    borderBottomWidth: 1,
    gap: 10,
  },
  secureBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  secureText: {
    fontSize: 11,
    fontWeight: '700',
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    marginTop: 4,
  },
  amountText: {
    fontSize: 13,
    marginTop: 2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBox: {
    marginHorizontal: 18,
    marginTop: 12,
    padding: 10,
    borderRadius: 12,
  },
  formBody: {
    padding: 18,
    paddingBottom: 32,
  },
  label: {
    fontSize: 12.5,
    fontWeight: '700',
    marginBottom: 6,
    marginTop: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
  },
  catRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
    marginBottom: 16,
  },
  catChip: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  payBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 8,
  },
  payBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  doneBox: {
    padding: 26,
    alignItems: 'center',
  },
  doneIcon: {
    width: 78,
    height: 78,
    borderRadius: 39,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  doneTitle: {
    fontSize: 21,
    fontWeight: '900',
    textAlign: 'center',
  },
  doneSub: {
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 20,
  },
});
