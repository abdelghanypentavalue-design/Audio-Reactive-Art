import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, RADIUS, SHADOW } from '../constants/config';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  icon?: React.ReactNode;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'lg',
  loading = false,
  disabled = false,
  style,
  textStyle,
  icon,
}: ButtonProps) {
  const isDisabled = disabled || loading;
  const isGradient = variant === 'primary' || variant === 'secondary';

  const content = loading ? (
    <ActivityIndicator color={variant === 'outline' ? COLORS.primaryLight : COLORS.text} />
  ) : (
    <>
      {icon}
      <Text style={[styles.text, styles[`text_${variant}`], styles[`textSize_${size}`], textStyle]}>
        {title}
      </Text>
    </>
  );

  if (isGradient) {
    const colors =
      variant === 'primary'
        ? ([COLORS.gradientStart, COLORS.gradientMid, COLORS.gradientEnd] as const)
        : ([COLORS.primaryDark, COLORS.secondary, COLORS.primary] as const);

    return (
      <TouchableOpacity
        onPress={onPress}
        disabled={isDisabled}
        activeOpacity={0.85}
        style={[isDisabled && styles.disabled, style]}
      >
        <LinearGradient
          colors={colors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[
            styles.base,
            styles.gradient,
            styles[`size_${size}`],
            variant === 'primary' && SHADOW.purple,
          ]}
        >
          {content}
        </LinearGradient>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.8}
      style={[
        styles.base,
        styles[variant],
        styles[`size_${size}`],
        isDisabled && styles.disabled,
        style,
      ]}
    >
      {content}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.lg,
    gap: 12,
  },
  gradient: {
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  primary: {},
  secondary: {},
  outline: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: COLORS.borderStrong,
  },
  ghost: {
    backgroundColor: 'transparent',
  },
  size_sm: { paddingVertical: 10, paddingHorizontal: 20, minHeight: 44 },
  size_md: { paddingVertical: 14, paddingHorizontal: 28, minHeight: 52 },
  size_lg: { paddingVertical: 18, paddingHorizontal: 36, minHeight: 64 },
  size_xl: { paddingVertical: 22, paddingHorizontal: 48, minHeight: 76 },
  disabled: { opacity: 0.45 },
  text: { fontWeight: '800', letterSpacing: 0.8 },
  text_primary: { color: COLORS.text },
  text_secondary: { color: COLORS.text },
  text_outline: { color: COLORS.primaryLight },
  text_ghost: { color: COLORS.textMuted },
  textSize_sm: { fontSize: 14 },
  textSize_md: { fontSize: 16 },
  textSize_lg: { fontSize: 18 },
  textSize_xl: { fontSize: 22 },
});
