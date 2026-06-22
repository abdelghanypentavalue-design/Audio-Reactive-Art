import { ViewStyle } from 'react-native';
import { COLORS, RADIUS, SHADOW } from '../constants/config';

export const glassCard: ViewStyle = {
  backgroundColor: COLORS.surfaceGlass,
  borderRadius: RADIUS.lg,
  borderWidth: 1,
  borderColor: COLORS.border,
  ...SHADOW.card,
};

export const glassCardInset: ViewStyle = {
  backgroundColor: 'rgba(4, 2, 10, 0.55)',
  borderRadius: RADIUS.md,
  borderWidth: 1,
  borderColor: COLORS.border,
};

export const inputField: ViewStyle = {
  backgroundColor: COLORS.surface,
  borderRadius: RADIUS.md,
  borderWidth: 1,
  borderColor: COLORS.border,
};

export const panelHeader: ViewStyle = {
  borderBottomWidth: 1,
  borderBottomColor: COLORS.border,
  paddingBottom: 12,
  marginBottom: 4,
};
