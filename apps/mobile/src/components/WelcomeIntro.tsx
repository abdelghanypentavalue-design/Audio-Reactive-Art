import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
  runOnJS,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, RADIUS } from '../constants/config';
import { useI18n } from '../i18n';

interface WelcomeIntroProps {
  title: string;
  subtitle: string;
  children?: React.ReactNode;
}

const TAGLINE_KEYS = ['tagline1', 'tagline2', 'tagline3'] as const;

export function WelcomeIntro({ title, subtitle, children }: WelcomeIntroProps) {
  const { t, isRTL } = useI18n();
  const [taglineIndex, setTaglineIndex] = useState(0);
  const taglineOpacity = useSharedValue(1);
  const taglineY = useSharedValue(0);

  const taglines = TAGLINE_KEYS.map((k) => t.welcome[k]);

  useEffect(() => {
    const cycle = () => {
      taglineOpacity.value = withTiming(0, { duration: 320 }, (done) => {
        if (done) {
          runOnJS(setTaglineIndex)((i) => (i + 1) % taglines.length);
          taglineOpacity.value = withTiming(1, { duration: 420 });
          taglineY.value = withSequence(
            withTiming(10, { duration: 0 }),
            withTiming(0, { duration: 420, easing: Easing.out(Easing.cubic) })
          );
        }
      });
    };

    const interval = setInterval(cycle, 3400);
    return () => clearInterval(interval);
  }, [taglineOpacity, taglineY, taglines.length]);

  const taglineStyle = useAnimatedStyle(() => ({
    opacity: taglineOpacity.value,
    transform: [{ translateY: taglineY.value }],
  }));

  const features = [
    { icon: '✦', label: t.welcome.featureImage },
    { icon: '▶', label: t.welcome.featureVideo },
    { icon: '⎙', label: t.welcome.featureShare },
  ];

  return (
    <View style={styles.wrap}>
      <Animated.View entering={FadeInDown.delay(350).duration(700).springify()} style={styles.glassOuter}>
        <LinearGradient
          colors={['rgba(36, 18, 60, 0.88)', 'rgba(14, 6, 24, 0.96)']}
          style={styles.glassCard}
        >
          <Animated.Text
            entering={FadeInUp.delay(500).duration(600)}
            style={[styles.tagline, taglineStyle, isRTL && styles.rtl]}
          >
            {taglines[taglineIndex]}
          </Animated.Text>

          <Animated.View entering={FadeInUp.delay(650).duration(600)} style={styles.titleBlock}>
            <LinearGradient
              colors={[COLORS.gradientStart, COLORS.accent, COLORS.gradientStart]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.accentLine}
            />
            <Text style={[styles.title, isRTL && styles.rtl]}>{title}</Text>
            <Text style={[styles.subtitle, isRTL && styles.rtl]}>{subtitle}</Text>
          </Animated.View>

          <Animated.View entering={FadeInUp.delay(800).duration(600)} style={styles.features}>
            {features.map((f, i) => (
              <Animated.View
                key={f.label}
                entering={FadeInUp.delay(900 + i * 120).duration(500).springify()}
                style={styles.featureChip}
              >
                <Text style={styles.featureIcon}>{f.icon}</Text>
                <Text style={styles.featureLabel}>{f.label}</Text>
              </Animated.View>
            ))}
          </Animated.View>

          <Animated.View entering={FadeInUp.delay(1100).duration(600).springify()} style={styles.cta}>
            {children}
          </Animated.View>
        </LinearGradient>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
  },
  glassOuter: {
    width: '100%',
    borderRadius: RADIUS.xl,
    overflow: 'hidden',
  },
  glassCard: {
    width: '100%',
    borderRadius: RADIUS.xl,
    padding: 28,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 22,
    alignItems: 'center',
  },
  tagline: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.accent,
    textAlign: 'center',
    letterSpacing: 0.5,
    minHeight: 22,
  },
  titleBlock: {
    alignItems: 'center',
    gap: 12,
    width: '100%',
  },
  accentLine: {
    width: 72,
    height: 4,
    borderRadius: RADIUS.full,
  },
  title: {
    fontSize: 30,
    fontWeight: '800',
    color: COLORS.text,
    textAlign: 'center',
    lineHeight: 38,
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 24,
    maxWidth: 400,
  },
  features: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
    width: '100%',
  },
  featureChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    backgroundColor: 'rgba(124, 58, 237, 0.2)',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  featureIcon: {
    color: COLORS.accentSoft,
    fontSize: 12,
  },
  featureLabel: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  cta: {
    width: '100%',
    alignItems: 'center',
  },
  rtl: {
    writingDirection: 'rtl',
  },
});
