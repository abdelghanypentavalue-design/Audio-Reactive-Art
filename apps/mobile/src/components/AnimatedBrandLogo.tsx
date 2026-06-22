import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  Easing,
  interpolate,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { BRAND_NAME, COLORS, RADIUS, SHADOW } from '../constants/config';
import { useI18n } from '../i18n';

interface AnimatedBrandLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  animate?: boolean;
}

const SIZE_MAP = {
  sm: { line1: 24, line2: 12, iris: 36, gap: 2 },
  md: { line1: 32, line2: 14, iris: 44, gap: 3 },
  lg: { line1: 44, line2: 16, iris: 56, gap: 4 },
  xl: { line1: 56, line2: 20, iris: 72, gap: 6 },
};

function ShutterIris({ size, rotation }: { size: number; rotation: SharedValue<number> }) {
  const spinStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  const blades = Array.from({ length: 6 }, (_, i) => {
    const angle = i * 60;
    return (
      <View
        key={i}
        style={[
          styles.blade,
          {
            width: size * 0.38,
            height: size * 0.16,
            transform: [{ rotate: `${angle}deg` }, { translateY: -size * 0.08 }],
          },
        ]}
      />
    );
  });

  return (
    <View style={[styles.irisOuter, { width: size, height: size, borderRadius: size / 2 }]}>
      <Animated.View style={[styles.irisInner, spinStyle]}>{blades}</Animated.View>
      <View style={[styles.irisCore, { width: size * 0.22, height: size * 0.22, borderRadius: size * 0.11 }]} />
    </View>
  );
}

export function AnimatedBrandLogo({ size = 'lg', animate = true }: AnimatedBrandLogoProps) {
  const { isRTL } = useI18n();
  const s = SIZE_MAP[size];
  const [line1, line2] = BRAND_NAME.split(' ');

  const entrance = useSharedValue(animate ? 0 : 1);
  const glow = useSharedValue(0);
  const shutterSpin = useSharedValue(0);
  const studioPulse = useSharedValue(1);

  useEffect(() => {
    if (!animate) return;

    entrance.value = withSpring(1, { damping: 16, stiffness: 85 });
    glow.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 2200, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.35, { duration: 2200, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
    shutterSpin.value = withRepeat(
      withTiming(360, { duration: 24000, easing: Easing.linear }),
      -1,
      false
    );
    studioPulse.value = withRepeat(
      withSequence(
        withTiming(1.04, { duration: 1800 }),
        withTiming(1, { duration: 1800 })
      ),
      -1,
      true
    );
  }, [animate, entrance, glow, shutterSpin, studioPulse]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: interpolate(entrance.value, [0, 1], [0, 1]),
    transform: [
      { translateY: interpolate(entrance.value, [0, 1], [36, 0]) },
      { scale: interpolate(entrance.value, [0, 1], [0.88, 1]) },
    ],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: interpolate(glow.value, [0, 1], [0.25, 0.7]),
    transform: [{ scale: interpolate(glow.value, [0, 1], [0.95, 1.08]) }],
  }));

  const line1Style = useAnimatedStyle(() => ({
    opacity: interpolate(entrance.value, [0, 0.45, 1], [0, 0, 1]),
    transform: [{ translateX: interpolate(entrance.value, [0, 1], [isRTL ? 50 : -50, 0]) }],
  }));

  const line2Style = useAnimatedStyle(() => ({
    opacity: interpolate(entrance.value, [0, 0.55, 1], [0, 0, 1]),
    transform: [
      { translateX: interpolate(entrance.value, [0, 1], [isRTL ? -50 : 50, 0]) },
      { scale: studioPulse.value },
    ],
  }));

  return (
    <Animated.View style={[styles.wrap, containerStyle]}>
      <Animated.View style={[styles.glowRing, glowStyle]} pointerEvents="none" />

      <LinearGradient
        colors={['rgba(76, 29, 149, 0.55)', 'rgba(20, 10, 35, 0.95)', 'rgba(124, 58, 237, 0.4)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.card}
      >
        <View style={[styles.row, isRTL && styles.rtlRow]}>
          <ShutterIris size={s.iris} rotation={shutterSpin} />

          <View style={[styles.textBlock, { gap: s.gap }]}>
            <Animated.Text
              style={[styles.line1, { fontSize: s.line1 }, line1Style, isRTL && styles.rtlText]}
            >
              {line1}
            </Animated.Text>
            <Animated.Text
              style={[styles.line2, { fontSize: s.line2 }, line2Style, isRTL && styles.rtlText]}
            >
              {line2}
            </Animated.Text>
          </View>
        </View>

        <View style={styles.underlineTrack}>
          <LinearGradient
            colors={[COLORS.gradientStart, COLORS.accent, COLORS.gradientEnd]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.underline}
          />
        </View>
      </LinearGradient>
    </Animated.View>
  );
}

/** @deprecated Use AnimatedBrandLogo — kept for other screens */
export function BrandBadge(props: AnimatedBrandLogoProps) {
  return <AnimatedBrandLogo {...props} animate={false} />;
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    width: '100%',
    marginBottom: 12,
  },
  glowRing: {
    position: 'absolute',
    width: '92%',
    height: 120,
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.brandGlow,
    top: 8,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    borderRadius: RADIUS.xl,
    paddingVertical: 28,
    paddingHorizontal: 28,
    borderWidth: 1.5,
    borderColor: COLORS.borderStrong,
    ...SHADOW.purple,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
    justifyContent: 'center',
  },
  rtlRow: {
    flexDirection: 'row-reverse',
  },
  textBlock: {
    alignItems: 'flex-start',
  },
  line1: {
    color: COLORS.text,
    fontWeight: '900',
    letterSpacing: 6,
    textTransform: 'uppercase',
  },
  line2: {
    color: COLORS.accentSoft,
    fontWeight: '800',
    letterSpacing: 12,
    textTransform: 'uppercase',
    marginLeft: 4,
  },
  rtlText: {
    writingDirection: 'rtl',
    textAlign: 'right',
  },
  underlineTrack: {
    marginTop: 20,
    height: 3,
    borderRadius: RADIUS.full,
    overflow: 'hidden',
    backgroundColor: 'rgba(124, 58, 237, 0.2)',
  },
  underline: {
    flex: 1,
    height: '100%',
  },
  irisOuter: {
    borderWidth: 2,
    borderColor: COLORS.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(4, 2, 10, 0.6)',
  },
  irisInner: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  blade: {
    position: 'absolute',
    backgroundColor: COLORS.primaryLight,
    borderRadius: 2,
    opacity: 0.85,
  },
  irisCore: {
    backgroundColor: COLORS.accent,
    shadowColor: COLORS.brandGlow,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 12,
  },
});
