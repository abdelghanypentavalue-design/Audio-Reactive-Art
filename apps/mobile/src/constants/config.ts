import Constants from 'expo-constants';

export const API_BASE_URL =
  Constants.expoConfig?.extra?.apiBaseUrl ??
  process.env.EXPO_PUBLIC_API_URL ??
  'http://localhost:4000';

export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
export const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

export const MAX_PROMPT_LENGTH = 500;
export const MAX_VOICE_SECONDS = 30;

export const BRAND_NAME = 'Shutter Studio';

/** Premium dark-purple design system */
export const COLORS = {
  background: '#04020A',
  backgroundMid: '#0A0514',
  surface: '#12081F',
  surfaceLight: '#1C0F30',
  surfaceGlass: 'rgba(28, 14, 48, 0.72)',
  primary: '#7C3AED',
  primaryDark: '#5B21B6',
  primaryLight: '#A78BFA',
  secondary: '#6D28D9',
  accent: '#C084FC',
  accentSoft: '#E9D5FF',
  text: '#FAF5FF',
  textMuted: '#C4B5FD',
  textDim: '#8B7AAB',
  success: '#34D399',
  error: '#F87171',
  border: 'rgba(124, 58, 237, 0.28)',
  borderStrong: 'rgba(167, 139, 250, 0.45)',
  brandGlow: '#9333EA',
  gradientStart: '#4C1D95',
  gradientMid: '#6D28D9',
  gradientEnd: '#7C3AED',
  overlay: 'rgba(4, 2, 10, 0.88)',
};

export const RADIUS = {
  sm: 10,
  md: 16,
  lg: 22,
  xl: 28,
  full: 999,
};

export const SHADOW = {
  purple: {
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.4,
    shadowRadius: 28,
    elevation: 14,
  },
  card: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 18,
    elevation: 10,
  },
  soft: {
    shadowColor: '#9333EA',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
  },
};

export const FONTS = {
  regular: 'System',
  bold: 'System',
};
