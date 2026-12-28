import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
} from 'expo-audio';
import * as Speech from 'expo-speech';
import React, { ComponentRef, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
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
import { API_URL, apiFetch, CollegeMatchCard, Course, SuggestedCourse } from '../lib/api';
import { useTheme } from '../lib/theme';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  isVoice?: boolean;
  collegeMatches?: CollegeMatchCard[];
  recommendedBoards?: string[];
  suggestedCourses?: SuggestedCourse[];
}

interface AgentModalProps {
  visible: boolean;
  courses: Course[];
  onClose: () => void;
  onSelectCourse: (course: Course) => void;
}

const STARTER_PROMPTS = [
  'Best colleges & counseling for my rank',
  'JoSAA + CSAB vs State counseling?',
  'Safe NIT / IIIT options right now',
];

const QUICK_CATEGORIES = ['OPEN', 'OBC-NCL', 'EWS', 'SC', 'ST'];
const QUICK_STATES = [
  'Uttar Pradesh',
  'Delhi',
  'Madhya Pradesh',
  'Haryana',
  'Rajasthan',
  'West Bengal',
  'Chandigarh',
  'Maharashtra',
  'Bihar',
  'Punjab',
  'Karnataka',
  'Gujarat',
  'Odisha',
];

function renderFormattedText(text: string, textColor: string) {
  const lines = text.split('\n').filter((l) => l.trim().length > 0);
  return (
    <View style={{ gap: 5 }}>
      {lines.map((line, lIdx) => {
        const clean = line.trim().replace(/^[-•*]\s+/, '');
        const isBullet = /^[-•*]\s+/.test(line.trim());
        const parts = clean.split(/(\*\*[^*]+\*\*)/g);
        return (
          <Text key={lIdx} style={{ color: textColor, fontSize: 13, lineHeight: 19 }}>
            {isBullet ? '• ' : ''}
            {parts.map((part, idx) => {
              if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
                return (
                  <Text key={idx} style={{ fontWeight: '800', color: textColor }}>
                    {part.slice(2, -2)}
                  </Text>
                );
              }
              return <Text key={idx}>{part}</Text>;
            })}
          </Text>
        );
      })}
    </View>
  );
}

export function AgentModal({
  visible,
  courses,
  onClose,
  onSelectCourse,
}: AgentModalProps) {
  const { colors } = useTheme();
  const { height: winHeight } = useWindowDimensions();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [showProfileBar, setShowProfileBar] = useState(true);
  const [rankInput, setRankInput] = useState('42000');
  const [categoryInput, setCategoryInput] = useState('OPEN');
  const [stateInput, setStateInput] = useState('Uttar Pradesh');
  const [kbHeight, setKbHeight] = useState(0);
  const [kbTop, setKbTop] = useState<number | null>(null);
  const [voiceReplyEnabled, setVoiceReplyEnabled] = useState(true);
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [playingMessageId, setPlayingMessageId] = useState<string | null>(null);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const audioRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recordTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopSpeech = () => {
    Speech.stop();
    setPlayingMessageId(null);
  };

  useEffect(() => {
    if (!visible) {
      stopSpeech();
      if (recordTimerRef.current) {
        clearInterval(recordTimerRef.current);
        recordTimerRef.current = null;
      }
      if (recording) {
        audioRecorder.stop().catch(() => {});
        setRecording(false);
        setRecordSeconds(0);
      }
    }
  }, [visible]);

  useEffect(() => {
    return () => {
      Speech.stop();
      if (recordTimerRef.current) clearInterval(recordTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const s1 = Keyboard.addListener(showEvent, (e) => {
      const h = e.endCoordinates?.height ?? 300;
      const top =
        e.endCoordinates?.screenY && e.endCoordinates.screenY > 0
          ? e.endCoordinates.screenY
          : winHeight - h;
      setKbHeight(Math.max(h, winHeight - top));
      setKbTop(top);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 90);
    });
    const s2 = Keyboard.addListener(hideEvent, () => {
      setKbHeight(0);
      setKbTop(null);
    });
    return () => {
      s1.remove();
      s2.remove();
    };
  }, [winHeight]);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: '**Welcome to College Info Agent!**\nPick your Rank, Category & Home State above (or type a question below) for verified college matches & rank-matched counseling plans.',
    },
  ]);

  const sendMessage = async (
    override?: string,
    profileOverride?: { rank?: number; category?: string; homeState?: string },
  ) => {
    const content = (override ?? input).trim();
    if (!content || sending) return;

    const history = messages
      .filter((m) => m.id !== 'welcome')
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', text: content },
    ]);
    if (!override) setInput('');
    setSending(true);

    try {
      const res = await apiFetch<{
        reply: string;
        collegeMatches?: CollegeMatchCard[];
        recommendedBoards?: string[];
        suggestedCourses?: SuggestedCourse[];
      }>('/chat', {
        method: 'POST',
        body: JSON.stringify({
          message: content,
          history,
          ...(profileOverride ? { profile: profileOverride } : {}),
        }),
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `m-${Date.now()}`,
          role: 'model',
          text: res.reply,
          collegeMatches: res.collegeMatches,
          recommendedBoards: res.recommendedBoards,
          suggestedCourses: res.suggestedCourses,
        },
      ]);
      if (profileOverride) {
        setShowProfileBar(false);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'model',
          text: 'Could not connect right now. Please try again in a moment.',
        },
      ]);
    } finally {
      setSending(false);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 120);
    }
  };

  const speakMessage = (messageId: string, rawText: string) => {
    if (playingMessageId === messageId) {
      stopSpeech();
      return;
    }
    Speech.stop();
    const clean = rawText
      .replace(/https?:\/\/\S+/g, '')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/[*_`#>•]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 650);
    if (!clean) return;
    setPlayingMessageId(messageId);
    const hasDevanagari = /[\u0900-\u097F]/.test(clean);
    Speech.speak(clean, {
      language: hasDevanagari ? 'hi-IN' : 'en-IN',
      rate: 1.0,
      onDone: () => setPlayingMessageId(null),
      onStopped: () => setPlayingMessageId(null),
      onError: () => setPlayingMessageId(null),
    });
  };

  const startVoiceRecording = async () => {
    if (sending || recording) return;
    setVoiceError(null);
    stopSpeech();
    Keyboard.dismiss();

    try {
      const perm = await requestRecordingPermissionsAsync();
      if (!perm.granted) {
        setVoiceError('Microphone permission denied. Please enable it in Settings.');
        return;
      }
      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });

      await audioRecorder.prepareToRecordAsync();
      audioRecorder.record();
      setRecording(true);
      setRecordSeconds(0);
      recordTimerRef.current = setInterval(() => {
        setRecordSeconds((s) => {
          if (s >= 59) {
            void stopAndSendVoiceRecording();
            return 0;
          }
          return s + 1;
        });
      }, 1000);
    } catch {
      setVoiceError('Could not start microphone recording. Please try again.');
    }
  };

  const cancelVoiceRecording = async () => {
    if (recordTimerRef.current) {
      clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    setRecording(false);
    setRecordSeconds(0);
    try {
      await audioRecorder.stop();
      await setAudioModeAsync({ allowsRecording: false });
    } catch {
      // ignore
    }
  };

  const stopAndSendVoiceRecording = async () => {
    if (recordTimerRef.current) {
      clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    setRecording(false);
    setRecordSeconds(0);

    let uri: string | null = null;
    try {
      await audioRecorder.stop();
      await setAudioModeAsync({ allowsRecording: false });
      uri = audioRecorder.uri;
    } catch {
      setVoiceError('Failed to finalize audio recording.');
      return;
    }

    if (!uri) {
      setVoiceError('No audio captured. Please try speaking again.');
      return;
    }

    const tempId = `u-voice-${Date.now()}`;
    const history = messages
      .filter((m) => m.id !== 'welcome')
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [
      ...prev,
      { id: tempId, role: 'user', text: 'Transcribing voice message...', isVoice: true },
    ]);
    setSending(true);
    setVoiceError(null);

    try {
      const fileRes = await fetch(uri);
      const blob = await fileRes.blob();
      const audioBase64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const result = typeof reader.result === 'string' ? reader.result : '';
          const b64 = result.includes(',') ? result.split(',')[1] ?? '' : result;
          resolve(b64);
        };
        reader.onerror = () => reject(new Error('Could not read recorded audio.'));
        reader.readAsDataURL(blob);
      });

      const res = await fetch(`${API_URL}/chat/voice-base64`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64,
          mimeType: 'audio/m4a',
          filename: 'voice.m4a',
          history,
          includeAudio: false,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || 'Could not process voice message.');
      }

      const replyId = `m-${Date.now()}`;
      setMessages((prev) => [
        ...prev.map((m) =>
          m.id === tempId ? { ...m, text: data.transcript || 'Voice message' } : m,
        ),
        {
          id: replyId,
          role: 'model',
          text: data.reply,
          collegeMatches: data.collegeMatches,
          recommendedBoards: data.recommendedBoards,
          suggestedCourses: data.suggestedCourses,
        },
      ]);

      if (voiceReplyEnabled && data.reply) {
        speakMessage(replyId, data.reply);
      }
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      setVoiceError(
        err instanceof Error ? err.message : 'Voice message failed. Please try again.',
      );
    } finally {
      setSending(false);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 120);
    }
  };

  const handlePredictFromBar = () => {
    const numericRank = Math.max(1, Number(rankInput.replace(/\D/g, '')) || 42000);
    const label = `Predict colleges & counseling for Rank ${numericRank.toLocaleString('en-IN')}, ${categoryInput}, Home State: ${stateInput}`;
    Keyboard.dismiss();
    sendMessage(label, {
      rank: numericRank,
      category: categoryInput,
      homeState: stateInput,
    });
  };

  const sheetHeight =
    kbHeight > 0
      ? Math.max(250, (kbTop ?? winHeight - kbHeight) - 36)
      : Math.round(winHeight * 0.88);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[
          styles.backdrop,
          Platform.OS === 'android' && kbHeight > 0 ? { paddingBottom: kbHeight } : null,
        ]}
      >
        <View
          style={[
            styles.sheet,
            { backgroundColor: colors.card, height: sheetHeight },
          ]}
        >
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <View style={styles.titleRow}>
              <View style={[styles.botAvatar, { backgroundColor: colors.primary }]}>
                <MaterialCommunityIcons name="robot-outline" size={20} color="#FFFFFF" />
              </View>
              <View>
                <Text style={[styles.agentTitle, { color: colors.text }]}>
                  College Info Agent
                </Text>
                <Text style={[styles.agentSub, { color: colors.emerald }]}>
                  ● Online • 9-Board Rank Advisor
                </Text>
              </View>
            </View>
            <View style={styles.headerActions}>
              <TouchableOpacity
                onPress={() => {
                  const next = !voiceReplyEnabled;
                  setVoiceReplyEnabled(next);
                  if (!next) stopSpeech();
                }}
                accessibilityLabel={voiceReplyEnabled ? 'Mute voice replies' : 'Enable voice replies'}
                style={[
                  styles.iconBtn,
                  {
                    backgroundColor: voiceReplyEnabled ? colors.primarySoft : colors.cardAlt,
                  },
                ]}
              >
                <Ionicons
                  name={voiceReplyEnabled ? 'volume-high' : 'volume-mute'}
                  size={16}
                  color={voiceReplyEnabled ? colors.primary : colors.textMuted}
                />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setShowProfileBar((v) => !v)}
                style={[styles.profileToggleBtn, { backgroundColor: colors.primarySoft }]}
              >
                <Ionicons name="options-outline" size={14} color={colors.primary} />
                <Text style={{ color: colors.primary, fontSize: 11, fontWeight: '800' }}>
                  Profile
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  setShowProfileBar(true);
                  setMessages([
                    {
                      id: 'welcome',
                      role: 'model',
                      text: '**Welcome to College Info Agent!**\nPick your Rank, Category & Home State above (or type a question below) for verified college matches & rank-matched counseling plans.',
                    },
                  ]);
                }}
                style={[styles.iconBtn, { backgroundColor: colors.cardAlt }]}
              >
                <Ionicons name="refresh" size={17} color={colors.textMuted} />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={onClose}
                style={[styles.iconBtn, { backgroundColor: colors.cardAlt }]}
              >
                <Ionicons name="close" size={18} color={colors.text} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Guided Rank Profile Bar */}
          {showProfileBar && (
            <View style={[styles.profileBar, { backgroundColor: colors.cardAlt, borderBottomColor: colors.border }]}>
              <View style={styles.profileTopRow}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.profileLabel, { color: colors.textSubtle }]}>JEE RANK</Text>
                  <TextInput
                    value={rankInput}
                    onChangeText={setRankInput}
                    keyboardType="numeric"
                    placeholder="42000"
                    placeholderTextColor={colors.textSubtle}
                    style={[
                      styles.rankMiniInput,
                      { color: colors.text, backgroundColor: colors.card, borderColor: colors.border },
                    ]}
                  />
                </View>
                <View style={{ flex: 1.8 }}>
                  <Text style={[styles.profileLabel, { color: colors.textSubtle }]}>CATEGORY</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                    {QUICK_CATEGORIES.map((cat) => (
                      <TouchableOpacity
                        key={cat}
                        onPress={() => setCategoryInput(cat)}
                        style={[
                          styles.miniChip,
                          {
                            backgroundColor: categoryInput === cat ? colors.primary : colors.card,
                            borderColor: categoryInput === cat ? colors.primary : colors.border,
                          },
                        ]}
                      >
                        <Text
                          style={{
                            color: categoryInput === cat ? '#FFFFFF' : colors.textMuted,
                            fontSize: 11,
                            fontWeight: '700',
                          }}
                        >
                          {cat}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              </View>

              <Text style={[styles.profileLabel, { color: colors.textSubtle, marginTop: 8 }]}>HOME STATE</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                {QUICK_STATES.map((st) => (
                  <TouchableOpacity
                    key={st}
                    onPress={() => setStateInput(st)}
                    style={[
                      styles.miniChip,
                      {
                        backgroundColor: stateInput === st ? colors.primary : colors.card,
                        borderColor: stateInput === st ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: stateInput === st ? '#FFFFFF' : colors.textMuted,
                        fontSize: 11,
                        fontWeight: '700',
                      }}
                    >
                      {st}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <TouchableOpacity
                onPress={handlePredictFromBar}
                disabled={sending}
                style={[styles.predictActionBtn, { backgroundColor: colors.primary }]}
              >
                <Ionicons name="sparkles" size={14} color="#FFFFFF" />
                <Text style={{ color: '#FFFFFF', fontSize: 12.5, fontWeight: '800' }}>
                  Predict Colleges &amp; Best Counseling
                </Text>
              </TouchableOpacity>
            </View>
          )}

          <ScrollView
            ref={scrollRef}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.chatBody}
            onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
          >
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <View
                  key={msg.id}
                  style={[
                    styles.bubble,
                    isUser
                      ? [styles.userBubble, { backgroundColor: colors.primary }]
                      : [
                          styles.botBubble,
                          { backgroundColor: colors.cardAlt, borderColor: colors.border },
                        ],
                  ]}
                >
                  {isUser ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      {msg.isVoice && (
                        <Ionicons name="mic" size={14} color="#FFFFFF" style={{ opacity: 0.9 }} />
                      )}
                      <Text style={{ color: '#FFFFFF', fontSize: 13.5, lineHeight: 19, flexShrink: 1 }}>
                        {msg.text}
                      </Text>
                    </View>
                  ) : (
                    <>
                      {renderFormattedText(msg.text, colors.text)}
                      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: 6 }}>
                        <TouchableOpacity
                          onPress={() => speakMessage(msg.id, msg.text)}
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 4,
                            paddingHorizontal: 8,
                            paddingVertical: 4,
                            borderRadius: 8,
                            backgroundColor: colors.primarySoft,
                          }}
                        >
                          <Ionicons
                            name={playingMessageId === msg.id ? 'stop-circle' : 'volume-high-outline'}
                            size={13}
                            color={colors.primary}
                          />
                          <Text style={{ color: colors.primary, fontSize: 10.5, fontWeight: '800' }}>
                            {playingMessageId === msg.id ? 'Stop' : 'Listen'}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </>
                  )}

                  {msg.recommendedBoards && msg.recommendedBoards.length > 0 && (
                    <View style={styles.boardsRow}>
                      <Text style={{ color: colors.textSubtle, fontSize: 10.5, fontWeight: '800' }}>
                        Priority:
                      </Text>
                      {msg.recommendedBoards.map((b) => (
                        <View
                          key={b}
                          style={[styles.boardPill, { backgroundColor: colors.primarySoft }]}
                        >
                          <Text style={{ color: colors.primary, fontSize: 10, fontWeight: '800' }}>
                            {b}
                          </Text>
                        </View>
                      ))}
                    </View>
                  )}

                  {msg.collegeMatches && msg.collegeMatches.length > 0 && (
                    <View style={styles.matchesWrap}>
                      {msg.collegeMatches.slice(0, 4).map((m) => (
                        <View
                          key={m.id}
                          style={[
                            styles.matchCard,
                            { backgroundColor: colors.card, borderColor: colors.border },
                          ]}
                        >
                          <View style={styles.matchTop}>
                            <Text style={{ color: colors.primary, fontSize: 10, fontWeight: '800' }}>
                              {m.counseling.replace('_', ' ')} • {m.quota} • R{m.round}
                            </Text>
                            <View
                              style={[
                                styles.chancePill,
                                {
                                  backgroundColor:
                                    m.chance === 'Safe'
                                      ? colors.emeraldSoft
                                      : m.chance === 'Moderate'
                                      ? colors.amberSoft
                                      : colors.primarySoft,
                                },
                              ]}
                            >
                              <Text
                                style={{
                                  color:
                                    m.chance === 'Safe'
                                      ? colors.emerald
                                      : m.chance === 'Moderate'
                                      ? colors.amber
                                      : colors.primary,
                                  fontSize: 9.5,
                                  fontWeight: '800',
                                }}
                              >
                                {m.chance === 'Ambitious' ? 'Dream' : m.chance}
                              </Text>
                            </View>
                          </View>
                          <Text style={{ color: colors.text, fontSize: 12, fontWeight: '800', marginTop: 3 }}>
                            {m.institute}
                          </Text>
                          <Text style={{ color: colors.textMuted, fontSize: 11, marginTop: 1 }} numberOfLines={1}>
                            {m.program} • Close {m.closingRank.toLocaleString('en-IN')}
                          </Text>
                        </View>
                      ))}
                    </View>
                  )}

                  {msg.suggestedCourses && msg.suggestedCourses.length > 0 && (
                    <View style={styles.suggestedWrap}>
                      <Text style={{ color: colors.textSubtle, fontSize: 10, fontWeight: '800', textTransform: 'uppercase' }}>
                        Recommended Plan For Your Rank
                      </Text>
                      {msg.suggestedCourses.map((sc) => {
                        const matched = courses.find((c) => c.slug === sc.slug);
                        return (
                          <TouchableOpacity
                            key={sc.slug}
                            onPress={() => {
                              if (matched) {
                                onClose();
                                onSelectCourse(matched);
                              }
                            }}
                            style={[
                              styles.suggestedCard,
                              { backgroundColor: colors.card, borderColor: colors.primarySoft },
                            ]}
                          >
                            <View style={{ flex: 1 }}>
                              <Text
                                style={[styles.suggestedTitle, { color: colors.text }]}
                                numberOfLines={1}
                              >
                                {sc.title}
                              </Text>
                              <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '800' }}>
                                ₹{sc.priceInr}{' '}
                                <Text style={{ color: colors.textSubtle, fontWeight: '500' }}>
                                  • Tap to Enroll
                                </Text>
                              </Text>
                            </View>
                            <Ionicons name="arrow-forward-circle" size={20} color={colors.primary} />
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  )}
                </View>
              );
            })}

            {sending && (
              <View style={[styles.bubble, styles.botBubble, { backgroundColor: colors.cardAlt, borderColor: colors.border }]}>
                <ActivityIndicator size="small" color={colors.primary} />
              </View>
            )}

            {messages.length <= 2 && (
              <View style={styles.starterWrap}>
                {STARTER_PROMPTS.map((p) => (
                  <TouchableOpacity
                    key={p}
                    onPress={() => sendMessage(p)}
                    style={[
                      styles.starterChip,
                      { backgroundColor: colors.primarySoft, borderColor: colors.primarySoft },
                    ]}
                  >
                    <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '700' }}>
                      {p}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </ScrollView>

          {voiceError && (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 14,
                paddingVertical: 7,
                backgroundColor: '#FEF2F2',
                borderTopWidth: 1,
                borderTopColor: '#FECACA',
              }}
            >
              <Text style={{ color: '#B91C1C', fontSize: 11.5, fontWeight: '600', flex: 1 }}>
                {voiceError}
              </Text>
              <TouchableOpacity onPress={() => setVoiceError(null)} style={{ padding: 4 }}>
                <Ionicons name="close" size={14} color="#B91C1C" />
              </TouchableOpacity>
            </View>
          )}

          {recording ? (
            <View
              style={[
                styles.inputBar,
                {
                  borderTopColor: colors.border,
                  backgroundColor: '#FEF2F2',
                  justifyContent: 'space-between',
                },
              ]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 5,
                    backgroundColor: '#DC2626',
                  }}
                />
                <Text style={{ color: '#B91C1C', fontSize: 13, fontWeight: '800' }}>
                  Listening... 0:{String(recordSeconds).padStart(2, '0')}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <TouchableOpacity
                  onPress={cancelVoiceRecording}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 9,
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: '#FCA5A5',
                    backgroundColor: '#FFFFFF',
                  }}
                >
                  <Text style={{ color: '#991B1B', fontSize: 12, fontWeight: '700' }}>
                    Cancel
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={stopAndSendVoiceRecording}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 5,
                    paddingHorizontal: 14,
                    paddingVertical: 9,
                    borderRadius: 12,
                    backgroundColor: '#DC2626',
                  }}
                >
                  <Ionicons name="send" size={14} color="#FFFFFF" />
                  <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '800' }}>
                    Send Voice
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <View style={[styles.inputBar, { borderTopColor: colors.border, backgroundColor: colors.card }]}>
              <TouchableOpacity
                onPress={startVoiceRecording}
                disabled={sending}
                accessibilityLabel="Speak your question"
                style={[
                  styles.sendBtn,
                  {
                    backgroundColor: colors.primarySoft,
                    borderWidth: 1,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Ionicons name="mic" size={19} color={colors.primary} />
              </TouchableOpacity>
              <TextInput
                value={input}
                onChangeText={setInput}
                onFocus={() => setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 120)}
                placeholder="Type or tap mic to speak..."
                placeholderTextColor={colors.textSubtle}
                onSubmitEditing={() => sendMessage()}
                style={[
                  styles.textInput,
                  { color: colors.text, backgroundColor: colors.cardAlt, borderColor: colors.border },
                ]}
              />
              <TouchableOpacity
                onPress={() => sendMessage()}
                disabled={sending || !input.trim()}
                style={[
                  styles.sendBtn,
                  { backgroundColor: input.trim() ? colors.primary : colors.cardAlt },
                ]}
              >
                <Ionicons
                  name="send"
                  size={17}
                  color={input.trim() ? '#FFFFFF' : colors.textSubtle}
                />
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
    height: '88%',
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderBottomWidth: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  botAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  agentTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  agentSub: {
    fontSize: 11,
    fontWeight: '600',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  profileToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 12,
  },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileBar: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  profileTopRow: {
    flexDirection: 'row',
    gap: 10,
  },
  profileLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  rankMiniInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 13,
    fontWeight: '800',
  },
  miniChip: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6.5,
  },
  predictActionBtn: {
    marginTop: 9,
    borderRadius: 12,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  chatBody: {
    padding: 14,
    gap: 10,
  },
  bubble: {
    maxWidth: '92%',
    padding: 12,
    borderRadius: 16,
  },
  userBubble: {
    alignSelf: 'flex-end',
    borderBottomRightRadius: 4,
  },
  botBubble: {
    alignSelf: 'flex-start',
    borderBottomLeftRadius: 4,
    borderWidth: 1,
  },
  boardsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 5,
    marginTop: 8,
  },
  boardPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  matchesWrap: {
    marginTop: 8,
    gap: 6,
  },
  matchCard: {
    borderWidth: 1,
    borderRadius: 11,
    padding: 9,
  },
  matchTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  chancePill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  suggestedWrap: {
    marginTop: 10,
    gap: 6,
  },
  suggestedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  suggestedTitle: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  starterWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 6,
  },
  starterChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderTopWidth: 1,
  },
  textInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
