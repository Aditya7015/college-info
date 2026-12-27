import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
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
import { apiFetch, CollegeMatchCard, Course, SuggestedCourse } from '../lib/api';
import { useTheme } from '../lib/theme';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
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
                    <Text style={{ color: '#FFFFFF', fontSize: 13.5, lineHeight: 19 }}>
                      {msg.text}
                    </Text>
                  ) : (
                    renderFormattedText(msg.text, colors.text)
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

          <View style={[styles.inputBar, { borderTopColor: colors.border, backgroundColor: colors.card }]}>
            <TextInput
              value={input}
              onChangeText={setInput}
              onFocus={() => setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 120)}
              placeholder="Ask follow-up (e.g. CSE options in UP)..."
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
