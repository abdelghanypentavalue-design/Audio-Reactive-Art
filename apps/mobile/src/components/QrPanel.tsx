import React, { memo } from 'react';
import { View, Text, StyleSheet, Image, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import QRCode from 'react-native-qrcode-svg';
import { COLORS, RADIUS, SHADOW } from '../constants/config';
import { useI18n } from '../i18n';

interface QrPanelProps {
  shareUrl: string;
  qrDataUrl?: string;
  style?: ViewStyle;
  compact?: boolean;
}

export const QrPanel = memo(function QrPanel({
  shareUrl,
  qrDataUrl,
  style,
  compact = false,
}: QrPanelProps) {
  const { t } = useI18n();
  const qrSize = compact ? 140 : 180;

  return (
    <LinearGradient
      colors={['rgba(28, 14, 48, 0.95)', 'rgba(18, 8, 31, 0.98)']}
      style={[styles.panel, compact && styles.compact, style]}
    >
      <Text style={styles.label}>{t.result.scanQr}</Text>
      <View style={styles.qrWrap}>
        {qrDataUrl ? (
          <Image source={{ uri: qrDataUrl }} style={{ width: qrSize, height: qrSize }} />
        ) : (
          <QRCode value={shareUrl} size={qrSize} backgroundColor="#FAF5FF" color={COLORS.primaryDark} />
        )}
      </View>
      <Text style={styles.url} numberOfLines={2}>
        {shareUrl}
      </Text>
    </LinearGradient>
  );
});

const styles = StyleSheet.create({
  panel: {
    borderRadius: RADIUS.lg,
    padding: 24,
    alignItems: 'center',
    gap: 16,
    flex: 1,
    minWidth: 200,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW.card,
  },
  compact: { padding: 16, gap: 12 },
  label: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  qrWrap: {
    padding: 14,
    backgroundColor: '#FAF5FF',
    borderRadius: RADIUS.md,
    borderWidth: 2,
    borderColor: COLORS.borderStrong,
  },
  url: {
    color: COLORS.textDim,
    fontSize: 11,
    textAlign: 'center',
    maxWidth: 220,
  },
});
