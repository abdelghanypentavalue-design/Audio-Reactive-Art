import React from 'react';
import { TouchableOpacity, Text, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useI18n } from '../i18n';
import { COLORS, RADIUS } from '../constants/config';

export function LanguageSwitcher() {
  const { locale, setLocale, t, isRTL } = useI18n();

  return (
    <View style={[styles.container, isRTL ? styles.left : styles.right]}>
      <TouchableOpacity
        style={styles.chipOuter}
        onPress={() => setLocale('en')}
        activeOpacity={0.85}
      >
        {locale === 'en' ? (
          <LinearGradient
            colors={[COLORS.gradientStart, COLORS.primary]}
            style={styles.chipActive}
          >
            <Text style={styles.activeText}>{t.common.english}</Text>
          </LinearGradient>
        ) : (
          <View style={styles.chip}>
            <Text style={styles.text}>{t.common.english}</Text>
          </View>
        )}
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.chipOuter}
        onPress={() => setLocale('ar')}
        activeOpacity={0.85}
      >
        {locale === 'ar' ? (
          <LinearGradient
            colors={[COLORS.gradientStart, COLORS.primary]}
            style={styles.chipActive}
          >
            <Text style={styles.activeText}>{t.common.arabic}</Text>
          </LinearGradient>
        ) : (
          <View style={styles.chip}>
            <Text style={styles.text}>{t.common.arabic}</Text>
          </View>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: 8,
    position: 'absolute',
    top: 16,
    zIndex: 100,
  },
  right: { right: 16 },
  left: { left: 16 },
  chipOuter: {
    borderRadius: RADIUS.full,
    overflow: 'hidden',
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    backgroundColor: 'rgba(18, 8, 31, 0.92)',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.full,
  },
  chipActive: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  text: { color: COLORS.textMuted, fontSize: 13, fontWeight: '700' },
  activeText: { color: COLORS.text, fontSize: 13, fontWeight: '800' },
});
