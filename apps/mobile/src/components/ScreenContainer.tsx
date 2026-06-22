import React from 'react';
import { View, Text, StyleSheet, useWindowDimensions, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, RADIUS } from '../constants/config';
import { useI18n } from '../i18n';

interface ScreenContainerProps {
  children: React.ReactNode;
  centered?: boolean;
  maxWidth?: number;
}

export function ScreenContainer({ children, centered = true, maxWidth }: ScreenContainerProps) {
  const { width, height } = useWindowDimensions();
  const isWide = width > 768;
  const isLandscape = width > height;

  return (
    <View style={[styles.container, centered && styles.centered, isLandscape && styles.landscapePad]}>
      <View
        style={[
          styles.content,
          isWide && styles.contentWide,
          maxWidth ? { maxWidth } : null,
        ]}
      >
        {children}
      </View>
    </View>
  );
}

export function Heading({ children, subtitle }: { children: string; subtitle?: string }) {
  const { isRTL } = useI18n();

  return (
    <View style={styles.headingContainer}>
      <LinearGradient
        colors={[COLORS.gradientStart, COLORS.accent, COLORS.gradientStart]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.accentLine}
      />
      <Text style={[styles.heading, isRTL && styles.rtlText]}>{children}</Text>
      {subtitle && (
        <Text style={[styles.subtitle, isRTL && styles.rtlText]}>{subtitle}</Text>
      )}
    </View>
  );
}

interface GlassCardProps {
  children: React.ReactNode;
  style?: ViewStyle;
}

export function GlassCard({ children, style }: GlassCardProps) {
  return (
    <LinearGradient
      colors={['rgba(28, 14, 48, 0.85)', 'rgba(18, 8, 31, 0.92)']}
      style={[styles.glassCard, style]}
    >
      {children}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  landscapePad: {
    paddingHorizontal: 48,
  },
  content: {
    width: '100%',
    maxWidth: 600,
    alignItems: 'center',
    gap: 24,
  },
  contentWide: {
    maxWidth: 960,
  },
  headingContainer: {
    alignItems: 'center',
    gap: 14,
    width: '100%',
  },
  accentLine: {
    width: 64,
    height: 4,
    borderRadius: RADIUS.full,
    marginBottom: 4,
  },
  heading: {
    fontSize: 32,
    fontWeight: '800',
    color: COLORS.text,
    textAlign: 'center',
    letterSpacing: -0.3,
    lineHeight: 40,
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 24,
    maxWidth: 420,
  },
  rtlText: {
    writingDirection: 'rtl',
  },
  glassCard: {
    width: '100%',
    borderRadius: RADIUS.xl,
    padding: 28,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 20,
    alignItems: 'center',
  },
});
