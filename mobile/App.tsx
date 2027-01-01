import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  LayoutChangeEvent,
  Linking,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  SafeAreaProvider,
  SafeAreaView,
} from 'react-native-safe-area-context';
import { AgentModal } from './src/components/AgentModal';
import { CourseDetailModal } from './src/components/CourseDetailModal';
import { RazorpayCheckoutModal } from './src/components/RazorpayCheckoutModal';
import { StudentAuthModal } from './src/components/StudentAuthModal';
import { LOGO_IMAGE, SPLASH_IMAGE } from './src/data/content';
import { Course } from './src/lib/api';
import { StudentAuthProvider, useStudentAuth } from './src/lib/studentAuth';
import { ThemeProvider, useTheme } from './src/lib/theme';
import { useStoreData } from './src/lib/useStoreData';
import { AdminModal } from './src/screens/AdminScreen';
import { CoursesScreen } from './src/screens/CoursesScreen';
import { ExploreScreen } from './src/screens/ExploreScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { SimulatorScreen } from './src/screens/SimulatorScreen';

type TabKey = 'home' | 'courses' | 'simulator' | 'explore';

const TABS: Array<{
  key: TabKey;
  label: string;
  icon: 'home' | 'school' | 'calculator' | 'compass';
}> = [
  { key: 'home', label: 'Home', icon: 'home' },
  { key: 'courses', label: 'Plans', icon: 'school' },
  { key: 'simulator', label: 'Predictor', icon: 'calculator' },
  { key: 'explore', label: 'Explore', icon: 'compass' },
];

function SplashIntro({ onDone }: { onDone: () => void }) {
  const opacity = useRef(new Animated.Value(1)).current;
  const scale = useRef(new Animated.Value(0.88)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.spring(scale, {
        toValue: 1,
        useNativeDriver: true,
        speed: 18,
        bounciness: 6,
      }),
      Animated.delay(240),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 260,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    ]).start(() => onDone());
  }, [opacity, scale, onDone]);

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.splashOverlay, { opacity }]}
    >
      <LinearGradient
        colors={['#060B18', '#0F172A', '#1E3A8A']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.splashBg}
      >
        <Animated.View style={[styles.splashInner, { transform: [{ scale }] }]}>
          <Image source={SPLASH_IMAGE} style={styles.splashCrest} resizeMode="contain" />
          <Text style={styles.splashBrand}>
            College<Text style={{ color: '#38BDF8' }}>Info</Text>
          </Text>
          <View style={styles.splashPill}>
            <Ionicons name="shield-checkmark" size={13} color="#34D399" />
            <Text style={styles.splashSub}>5,000+ Students Mentored • Official App</Text>
          </View>
        </Animated.View>
      </LinearGradient>
    </Animated.View>
  );
}

function AppShell() {
  const { isDark, colors, toggleTheme } = useTheme();
  const { user, openAuthModal, logout } = useStudentAuth();
  const store = useStoreData();
  const [showIntro, setShowIntro] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [detailCourse, setDetailCourse] = useState<Course | null>(null);
  const [checkoutCourse, setCheckoutCourse] = useState<Course | null>(null);
  const [agentOpen, setAgentOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [accountSheetOpen, setAccountSheetOpen] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  useEffect(() => {
    const showEvt = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvt = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const s1 = Keyboard.addListener(showEvt, () => {
      setKeyboardOpen(true);
    });
    const s2 = Keyboard.addListener(hideEvt, () => {
      setKeyboardOpen(false);
    });
    return () => {
      s1.remove();
      s2.remove();
    };
  }, []);

  const screenFade = useRef(new Animated.Value(1)).current;
  const screenSlide = useRef(new Animated.Value(0)).current;

  const [dockWidth, setDockWidth] = useState(0);
  const tabPillX = useRef(new Animated.Value(0)).current;
  const fabRing = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(fabRing, {
        toValue: 1,
        duration: 2100,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [fabRing]);

  const switchTab = (next: TabKey) => {
    if (next === activeTab) return;
    setActiveTab(next);

    screenFade.setValue(0.35);
    screenSlide.setValue(8);
    Animated.parallel([
      Animated.timing(screenFade, {
        toValue: 1,
        duration: 210,
        useNativeDriver: true,
      }),
      Animated.spring(screenSlide, {
        toValue: 0,
        useNativeDriver: true,
        speed: 24,
      }),
    ]).start();
  };

  useEffect(() => {
    if (!dockWidth) return;
    const idx = TABS.findIndex((t) => t.key === activeTab);
    const tabWidth = (dockWidth - 12) / TABS.length;
    Animated.spring(tabPillX, {
      toValue: idx * tabWidth,
      useNativeDriver: true,
      speed: 22,
      bounciness: 6,
    }).start();
  }, [activeTab, dockWidth, tabPillX]);

  const handleDockLayout = (e: LayoutChangeEvent) => {
    setDockWidth(e.nativeEvent.layout.width);
  };

  const tabWidth = dockWidth > 12 ? (dockWidth - 12) / TABS.length : 0;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]} edges={['top', 'bottom']}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {/* Editorial Brand Header */}
      <View
        style={[
          styles.navbar,
          { backgroundColor: colors.card, borderBottomColor: colors.border },
        ]}
      >
        <TouchableOpacity
          onPress={() => switchTab('home')}
          style={styles.brandRow}
          activeOpacity={0.85}
        >
          <View style={[styles.logoFrame, { borderColor: colors.border }]}>
            <Image source={LOGO_IMAGE} style={styles.logo} resizeMode="cover" />
          </View>
          <View>
            <View style={styles.brandTitleRow}>
              <Text style={[styles.brandTitle, { color: colors.text }]}>
                College<Text style={{ color: colors.primary }}>Info</Text>
              </Text>
              <Ionicons name="checkmark-circle" size={15} color={colors.primary} />
            </View>
            <Text style={[styles.brandTag, { color: colors.textSubtle }]}>
              5+ Yrs • JEE & State Counseling
            </Text>
          </View>
        </TouchableOpacity>

        <View style={styles.navActions}>
          <TouchableOpacity
            onPress={() => Linking.openURL(store.socials.youtubeUrl).catch(() => {})}
            style={[
              styles.ytPill,
              {
                backgroundColor: isDark ? 'rgba(239,68,68,0.16)' : '#FEF2F2',
                borderColor: isDark ? 'rgba(239,68,68,0.35)' : '#FECACA',
              },
            ]}
          >
            <Ionicons name="logo-youtube" size={14} color="#EF4444" />
            <Text style={{ color: isDark ? '#FCA5A5' : '#DC2626', fontSize: 11.5, fontWeight: '800' }}>
              {store.stats.subscribersCount.replace(',000+', 'K+').replace(',400+', '.4K+')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => switchTab('courses')}
            style={[styles.iconPill, { backgroundColor: colors.cardAlt }]}
          >
            <Ionicons name="heart" size={15} color={colors.rose} />
            <Text style={{ color: colors.text, fontSize: 12, fontWeight: '800' }}>
              {store.savedIds.length}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() =>
              user
                ? setAccountSheetOpen(true)
                : openAuthModal({ mode: 'login' })
            }
            style={[
              styles.iconPill,
              {
                backgroundColor: user ? colors.primarySoft : colors.cardAlt,
                borderWidth: 1,
                borderColor: user ? colors.primary : colors.border,
              },
            ]}
          >
            <Ionicons
              name={user ? 'person-circle' : 'person-circle-outline'}
              size={16}
              color={colors.primary}
            />
            <Text
              style={{
                color: user ? colors.primary : colors.text,
                fontSize: 11.5,
                fontWeight: '800',
              }}
              numberOfLines={1}
            >
              {user ? user.name.split(' ')[0] : 'Sign In'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={toggleTheme}
            style={[styles.iconCircle, { backgroundColor: colors.cardAlt }]}
          >
            <Ionicons
              name={isDark ? 'sunny' : 'moon'}
              size={17}
              color={isDark ? '#FBBF24' : colors.text}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Main Content with Tab Transition & Keyboard Clearance */}
      <KeyboardAvoidingView
        style={styles.content}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Animated.View
          style={{
            flex: 1,
            opacity: screenFade,
            transform: [{ translateY: screenSlide }],
          }}
        >
          {activeTab === 'home' && (
            <HomeScreen
              platforms={store.platforms}
              courses={store.courses}
              savedIds={store.savedIds}
              loading={store.loading}
              refreshing={store.refreshing}
              stats={store.stats}
              socials={store.socials}
              onRefresh={store.reload}
              onToggleSave={store.toggleSave}
              onOpenDetail={setDetailCourse}
              onEnroll={setCheckoutCourse}
              onNavigateTab={switchTab}
              onOpenAgent={() => setAgentOpen(true)}
              onOpenAdmin={() => setAdminOpen(true)}
            />
          )}

          {activeTab === 'courses' && (
            <CoursesScreen
              courses={store.courses}
              savedIds={store.savedIds}
              refreshing={store.refreshing}
              onRefresh={store.reload}
              onToggleSave={store.toggleSave}
              onOpenDetail={setDetailCourse}
              onEnroll={setCheckoutCourse}
            />
          )}

          {activeTab === 'simulator' && (
            <SimulatorScreen
              courses={store.courses}
              savedIds={store.savedIds}
              onToggleSave={store.toggleSave}
              onOpenDetail={setDetailCourse}
              onEnroll={setCheckoutCourse}
              onOpenAgent={() => setAgentOpen(true)}
            />
          )}

          {activeTab === 'explore' && (
            <ExploreScreen
              platforms={store.platforms}
              courses={store.courses}
              socialFeed={store.socialFeed}
              refreshing={store.refreshing}
              socials={store.socials}
              onRefresh={store.reload}
              onEnroll={setCheckoutCourse}
            />
          )}
        </Animated.View>

        {/* Breathing Sonar Circular AI Agent Launcher */}
        {!keyboardOpen && (
          <View style={styles.fabContainer}>
            <Animated.View
              pointerEvents="none"
              style={[
                styles.fabPulseRing,
                {
                  transform: [
                    {
                      scale: fabRing.interpolate({
                        inputRange: [0, 1],
                        outputRange: [1, 1.46],
                      }),
                    },
                  ],
                  opacity: fabRing.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.5, 0],
                  }),
                },
              ]}
            />
            <TouchableOpacity onPress={() => setAgentOpen(true)} activeOpacity={0.9}>
              <LinearGradient
                colors={['#1D4ED8', '#0891B2']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.fab}
              >
                <MaterialCommunityIcons name="robot-outline" size={25} color="#FFFFFF" />
                <View style={styles.fabDot} />
              </LinearGradient>
            </TouchableOpacity>
          </View>
        )}

        {/* Floating Glassmorphic Pill Bottom Dock */}
        {!keyboardOpen && (
          <View style={styles.dockAnchor}>
          <View
            onLayout={handleDockLayout}
            style={[
              styles.dockBar,
              {
                backgroundColor: isDark
                  ? 'rgba(11, 18, 33, 0.95)'
                  : 'rgba(255, 255, 255, 0.97)',
                borderColor: colors.border,
              },
            ]}
          >
            {tabWidth > 0 && (
              <Animated.View
                style={[
                  styles.activePill,
                  {
                    width: tabWidth,
                    backgroundColor: colors.primarySoft,
                    transform: [{ translateX: tabPillX }],
                  },
                ]}
              />
            )}

            {TABS.map((tab) => {
              const active = activeTab === tab.key;
              return (
                <TouchableOpacity
                  key={tab.key}
                  onPress={() => switchTab(tab.key)}
                  activeOpacity={0.75}
                  style={styles.tabItem}
                >
                  <Ionicons
                    name={
                      active
                        ? tab.icon
                        : (`${tab.icon}-outline` as keyof typeof Ionicons.glyphMap)
                    }
                    size={20}
                    color={active ? colors.primary : colors.textSubtle}
                  />
                  <Text
                    style={[
                      styles.tabLabel,
                      {
                        color: active ? colors.primary : colors.textSubtle,
                        fontWeight: active ? '900' : '700',
                      },
                    ]}
                  >
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
        )}
      </KeyboardAvoidingView>

      {/* Modals */}
      <CourseDetailModal
        course={detailCourse}
        isSaved={detailCourse ? store.savedIds.includes(detailCourse.id) : false}
        onToggleSave={store.toggleSave}
        onClose={() => setDetailCourse(null)}
        onEnroll={(course) => setCheckoutCourse(course)}
      />

      <RazorpayCheckoutModal
        course={checkoutCourse}
        whatsappNumber={store.socials.whatsappNumber}
        onClose={() => setCheckoutCourse(null)}
      />

      <AgentModal
        visible={agentOpen}
        courses={store.courses}
        onClose={() => setAgentOpen(false)}
        onSelectCourse={(course) => setCheckoutCourse(course)}
      />

      <AdminModal
        visible={adminOpen}
        onClose={() => setAdminOpen(false)}
        onCourseAdded={store.reload}
      />

      <StudentAuthModal />

      {/* Premium Student Account Profile Sheet */}
      <Modal
        visible={accountSheetOpen && Boolean(user)}
        animationType="fade"
        transparent
        onRequestClose={() => setAccountSheetOpen(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(2,6,23,0.68)',
            justifyContent: 'center',
            padding: 20,
          }}
        >
          <View
            style={{
              backgroundColor: colors.card,
              borderRadius: 24,
              borderWidth: 1,
              borderColor: colors.border,
              padding: 20,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
                <View
                  style={{
                    width: 46,
                    height: 46,
                    borderRadius: 15,
                    backgroundColor: colors.primary,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 16 }}>
                    {(user?.name || 'S')
                      .split(' ')
                      .map((n) => n[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase()}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.text, fontSize: 16, fontWeight: '900' }} numberOfLines={1}>
                    {user?.name}
                  </Text>
                  <Text style={{ color: colors.textMuted, fontSize: 12 }} numberOfLines={1}>
                    {user?.email}
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={() => setAccountSheetOpen(false)}
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 17,
                  backgroundColor: colors.cardAlt,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="close" size={18} color={colors.text} />
              </TouchableOpacity>
            </View>

            <View
              style={{
                marginTop: 16,
                borderRadius: 14,
                backgroundColor: colors.cardAlt,
                padding: 12,
                gap: 6,
              }}
            >
              <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                Phone: <Text style={{ color: colors.text, fontWeight: '800' }}>{user?.phone || 'N/A'}</Text>
              </Text>
              <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                Target Counseling:{' '}
                <Text style={{ color: colors.primary, fontWeight: '800' }}>
                  {user?.targetCounseling || 'JOSAA'}
                </Text>
              </Text>
              {user?.examRank ? (
                <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                  Saved Rank:{' '}
                  <Text style={{ color: colors.emerald, fontWeight: '800' }}>
                    #{Number(user.examRank).toLocaleString('en-IN')}
                  </Text>
                </Text>
              ) : null}
            </View>

            <TouchableOpacity
              onPress={() => {
                setAccountSheetOpen(false);
                logout();
              }}
              style={{
                marginTop: 16,
                borderRadius: 14,
                backgroundColor: colors.roseSoft,
                paddingVertical: 13,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
              }}
            >
              <Ionicons name="log-out-outline" size={18} color={colors.rose} />
              <Text style={{ color: colors.rose, fontWeight: '900', fontSize: 14 }}>Sign Out</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {showIntro && <SplashIntro onDone={() => setShowIntro(false)} />}
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <StudentAuthProvider>
          <AppShell />
        </StudentAuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  splashOverlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 99,
  },
  splashBg: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  splashInner: {
    alignItems: 'center',
    paddingHorizontal: 28,
  },
  splashCrest: {
    width: 132,
    height: 132,
  },
  splashBrand: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '900',
    marginTop: 14,
    letterSpacing: 0.4,
  },
  splashPill: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  splashSub: {
    color: '#E2E8F0',
    fontSize: 12,
    fontWeight: '700',
  },
  navbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoFrame: {
    width: 40,
    height: 40,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
  },
  logo: {
    width: '100%',
    height: '100%',
  },
  brandTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  brandTitle: {
    fontSize: 17.5,
    fontWeight: '900',
    letterSpacing: -0.2,
  },
  brandTag: {
    fontSize: 10.5,
    fontWeight: '700',
    marginTop: 0.5,
  },
  navActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  ytPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
  },
  iconPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    height: 34,
    borderRadius: 17,
  },
  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    position: 'relative',
  },
  fabContainer: {
    position: 'absolute',
    right: 16,
    bottom: 86,
    width: 54,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabPulseRing: {
    position: 'absolute',
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#3B82F6',
  },
  fab: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1D4ED8',
    shadowOpacity: 0.4,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 7,
  },
  fabDot: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: '#34D399',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  dockAnchor: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 12,
  },
  dockBar: {
    flexDirection: 'row',
    height: 60,
    borderRadius: 22,
    borderWidth: 1,
    padding: 6,
    alignItems: 'center',
    position: 'relative',
    shadowColor: '#0F172A',
    shadowOpacity: 0.14,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
  },
  activePill: {
    position: 'absolute',
    left: 6,
    top: 6,
    bottom: 6,
    borderRadius: 16,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    zIndex: 2,
  },
  tabLabel: {
    fontSize: 11,
  },
});
