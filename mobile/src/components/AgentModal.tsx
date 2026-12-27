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
import { apiFetch, Course, SuggestedCourse } from '../lib/api';
import { useTheme } from '../lib/theme';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  suggestedCourses?: SuggestedCourse[];
}

interface AgentModalProps {
  visible: boolean;
  courses: Course[];
  onClose: () => void;
  onSelectCourse: (course: Course) => void;
}

const STARTER_PROMPTS = [
  'Predict colleges for 42,000 JEE rank',
  'JoSAA + CSAB vs State counseling?',
  'Best plan for Delhi / UP / MP',
];

function renderFormattedText(text: string, textColor: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <Text style={{ color: textColor, fontSize: 13.5, lineHeight: 20 }}>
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
      text: 'Hi! I am your personal College Info Counseling Agent. Share your JEE Main rank, category, and home state — I will predict your best college & counseling options!',
    },
  ]);

  const sendMessage = async (override?: string) => {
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
        suggestedCourses?: SuggestedCourse[];
      }>('/chat', {
        method: 'POST',
        body: JSON.stringify({ message: content, history }),
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `m-${Date.now()}`,
          role: 'model',
          text: res.reply,
          suggestedCourses: res.suggestedCourses,
        },
      ]);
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

  const sheetHeight =
    kbHeight > 0
      ? Math.max(250, (kbTop ?? winHeight - kbHeight) - 36)
      : Math.round(winHeight * 0.86);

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
                  ● Online • Personal Counseling Advisor
                </Text>
              </View>
            </View>
            <View style={styles.headerActions}>
              <TouchableOpacity
                onPress={() =>
                  setMessages([
                    {
                      id: 'welcome',
                      role: 'model',
                      text: 'Hi! I am your personal College Info Counseling Agent. Share your JEE Main rank, category, and home state — I will predict your best college & counseling options!',
                    },
                  ])
                }
                style={[styles.iconBtn, { backgroundColor: colors.cardAlt }]}
              >
                <Ionicons name="refresh" size={18} color={colors.textMuted} />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={onClose}
                style={[styles.iconBtn, { backgroundColor: colors.cardAlt }]}
              >
                <Ionicons name="close" size={18} color={colors.text} />
              </TouchableOpacity>
            </View>
          </View>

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

                  {msg.suggestedCourses && msg.suggestedCourses.length > 0 && (
                    <View style={styles.suggestedWrap}>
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
                              { backgroundColor: colors.card, borderColor: colors.border },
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
              placeholder="Ask rank, JoSAA, CSAB, AKTU..."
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
    height: '86%',
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  botAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  agentTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  agentSub: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatBody: {
    padding: 16,
    gap: 10,
  },
  bubble: {
    maxWidth: '88%',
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
  suggestedWrap: {
    marginTop: 10,
    gap: 8,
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
