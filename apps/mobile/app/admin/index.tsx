import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { AnimatedBackground } from '../../src/components/AnimatedBackground';
import { ScreenContainer, Heading, GlassCard } from '../../src/components/ScreenContainer';
import { AnimatedBrandLogo } from '../../src/components/AnimatedBrandLogo';
import { Button } from '../../src/components/Button';
import { api } from '../../src/services/api';
import { useAdminStore } from '../../src/stores/session';
import { useI18n } from '../../src/i18n';
import { LanguageSwitcher } from '../../src/components/LanguageSwitcher';
import { COLORS, RADIUS } from '../../src/constants/config';

export default function AdminLoginScreen() {
  const router = useRouter();
  const { setAuth } = useAdminStore();
  const { t } = useI18n();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await api.adminLogin(email, password);
      api.setAdminToken(result.token);
      setAuth(result.token, result.admin);
      router.replace('/admin/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : t.admin.loginFailed);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.screen}>
      <AnimatedBackground />
      <LanguageSwitcher />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
      >
        <ScreenContainer>
          <AnimatedBrandLogo size="xl" animate />
          <GlassCard>
            <Heading subtitle="Shutter Studio">{t.admin.title}</Heading>

            <View style={styles.form}>
            <TextInput
              style={styles.input}
              placeholder="Email"
              placeholderTextColor={COLORS.textMuted}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
            />
            <TextInput
              style={styles.input}
              placeholder="Password"
              placeholderTextColor={COLORS.textMuted}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />
            {error && <Text style={styles.error}>{error}</Text>}
            <Button title={t.admin.signIn} onPress={handleLogin} loading={loading} size="lg" style={styles.full} />
            </View>
          </GlassCard>
        </ScreenContainer>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  flex: { flex: 1 },
  form: { width: '100%', gap: 16 },
  input: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: 16,
    color: COLORS.text,
    fontSize: 16,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    width: '100%',
  },
  error: { color: COLORS.error, textAlign: 'center' },
  full: { width: '100%' },
});
