import React, { memo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, RADIUS } from '../constants/config';
import { useI18n } from '../i18n';

interface PromptBannerProps {
  prompt: string;
}

export const PromptBanner = memo(function PromptBanner({ prompt }: PromptBannerProps) {
  const { t, isRTL } = useI18n();

  return (
    <LinearGradient
      colors={['rgba(76, 29, 149, 0.35)', 'rgba(28, 14, 48, 0.9)']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.banner}
    >
      <View style={styles.accentStrip} />
      <Text style={styles.label}>{t.result.yourVision}</Text>
      <Text style={[styles.prompt, isRTL && styles.rtlText]} numberOfLines={4}>
        "{prompt}"
      </Text>
    </LinearGradient>
  );
});

const styles = StyleSheet.create({
  banner: {
    width: '100%',
    borderRadius: RADIUS.lg,
    padding: 22,
    paddingLeft: 28,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    gap: 10,
    overflow: 'hidden',
  },
  accentStrip: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 5,
    backgroundColor: COLORS.accent,
    borderTopLeftRadius: RADIUS.lg,
    borderBottomLeftRadius: RADIUS.lg,
  },
  label: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.accent,
    textTransform: 'uppercase',
    letterSpacing: 2,
  },
  prompt: {
    fontSize: 19,
    fontWeight: '600',
    color: COLORS.text,
    lineHeight: 28,
  },
  rtlText: {
    textAlign: 'right',
    writingDirection: 'rtl',
  },
});
