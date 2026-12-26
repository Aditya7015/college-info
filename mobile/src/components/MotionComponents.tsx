import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { useTheme } from '../lib/theme';

interface MarqueeRowProps {
  children: React.ReactNode;
  contentWidth: number;
  direction?: 'left' | 'right';
  durationMs?: number;
}

/**
 * Buttery 60FPS native-driver continuous marquee strip mirroring the website banners.
 */
export function AutoMarquee({
  children,
  contentWidth,
  direction = 'left',
  durationMs = 24000,
}: MarqueeRowProps) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    anim.setValue(0);
    const loop = Animated.loop(
      Animated.timing(anim, {
        toValue: 1,
        duration: durationMs,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [anim, durationMs, contentWidth]);

  const translateX = anim.interpolate({
    inputRange: [0, 1],
    outputRange:
      direction === 'left' ? [0, -contentWidth] : [-contentWidth, 0],
  });

  return (
    <View style={{ overflow: 'hidden' }}>
      <Animated.View
        style={{
          flexDirection: 'row',
          transform: [{ translateX }],
        }}
      >
        {children}
        {children}
      </Animated.View>
    </View>
  );
}

interface SpringPressableProps {
  children: React.ReactNode;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  scaleTo?: number;
}

export function SpringPressable({
  children,
  onPress,
  style,
  scaleTo = 0.97,
}: SpringPressableProps) {
  const scale = useRef(new Animated.Value(1)).current;

  const handleIn = () => {
    Animated.spring(scale, {
      toValue: scaleTo,
      useNativeDriver: true,
      speed: 28,
      bounciness: 6,
    }).start();
  };

  const handleOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 22,
      bounciness: 8,
    }).start();
  };

  return (
    <Pressable
      onPress={onPress}
      onPressIn={handleIn}
      onPressOut={handleOut}
    >
      <Animated.View style={[style, { transform: [{ scale }] }]}>
        {children}
      </Animated.View>
    </Pressable>
  );
}

/**
 * Sonar pulse ring for the floating AI agent launcher and LIVE beacons.
 */
export function PulseBeacon({
  color = '#34D399',
  size = 10,
}: {
  color?: string;
  size?: number;
}) {
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(pulse, {
        toValue: 1,
        duration: 1700,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  const ringScale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 2.3],
  });
  const ringOpacity = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.75, 0],
  });

  return (
    <View
      style={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Animated.View
        style={{
          position: 'absolute',
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
          transform: [{ scale: ringScale }],
          opacity: ringOpacity,
        }}
      />
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
        }}
      />
    </View>
  );
}

/**
 * Shimmer skeleton placeholder cards during initial live API sync.
 */
export function ShimmerCourseSkeleton() {
  const { colors } = useTheme();
  const opacity = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.9,
          duration: 750,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.45,
          duration: 750,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        styles.skelCard,
        { backgroundColor: colors.card, borderColor: colors.border, opacity },
      ]}
    >
      <View style={[styles.skelBanner, { backgroundColor: colors.cardAlt }]} />
      <View style={{ padding: 16, gap: 10 }}>
        <View style={[styles.skelLine, { width: '72%', height: 18, backgroundColor: colors.cardAlt }]} />
        <View style={[styles.skelLine, { width: '92%', height: 13, backgroundColor: colors.cardAlt }]} />
        <View style={[styles.skelLine, { width: '55%', height: 13, backgroundColor: colors.cardAlt }]} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  skelCard: {
    borderRadius: 22,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 14,
  },
  skelBanner: {
    height: 118,
    width: '100%',
  },
  skelLine: {
    borderRadius: 8,
  },
});
