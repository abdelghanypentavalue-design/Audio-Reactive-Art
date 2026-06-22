import React, { useEffect, useState } from 'react';
import { View, Text, Image, StyleSheet, ActivityIndicator } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AnimatedBackground } from '../../../src/components/AnimatedBackground';
import { FloatingParticles } from '../../../src/components/FloatingParticles';
import { ScreenContainer } from '../../../src/components/ScreenContainer';
import { Button } from '../../../src/components/Button';
import { LanguageSwitcher } from '../../../src/components/LanguageSwitcher';
import { AnimatedBrandLogo } from '../../../src/components/AnimatedBrandLogo';
import { WelcomeIntro } from '../../../src/components/WelcomeIntro';
import { api } from '../../../src/services/api';
import { useSessionStore } from '../../../src/stores/session';
import { saveSession } from '../../../src/services/offline';
import { useI18n } from '../../../src/i18n';
import { COLORS } from '../../../src/constants/config';
import type { Event } from '@arae/shared';

export default function WelcomeScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const router = useRouter();
  const { setEvent, setSession } = useSessionStore();
  const { t } = useI18n();
  const [event, setEventData] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [showIntro, setShowIntro] = useState(false);

  useEffect(() => {
    if (!slug) return;
    api
      .getEvent(slug)
      .then(setEventData)
      .catch(() => setEventData(null))
      .finally(() => setLoading(false));
  }, [slug]);

  useEffect(() => {
    if (!loading && event) {
      const timer = setTimeout(() => setShowIntro(true), 200);
      return () => clearTimeout(timer);
    }
  }, [loading, event]);

  const handleStart = async () => {
    if (!slug) return;
    setStarting(true);
    try {
      const session = await api.createSession(slug);
      setEvent(session.event);
      setSession(session.sessionToken, session.sessionId);
      await saveSession(slug, session.sessionToken, session.sessionId);
      router.push(`/event/${slug}/interact`);
    } catch {
      setStarting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loading}>
        <AnimatedBackground />
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (!event) {
    return (
      <View style={styles.loading}>
        <Text style={styles.errorText}>{t.common.eventNotFound}</Text>
      </View>
    );
  }

  const settings = (event.settings ?? {}) as Record<string, string>;

  return (
    <View style={styles.screen}>
      <AnimatedBackground />
      <FloatingParticles />
      <LanguageSwitcher />
      <SafeAreaView style={styles.safe}>
        <ScreenContainer>
          <AnimatedBrandLogo size="xl" animate />
          {showIntro && (
            <WelcomeIntro
              title={settings.welcome_title ?? event.name}
              subtitle={settings.welcome_subtitle ?? t.welcome.subtitle}
            >
              {event.logo_url && (
                <Image source={{ uri: event.logo_url }} style={styles.logo} resizeMode="contain" />
              )}
              <Button
                title={t.common.start}
                onPress={handleStart}
                loading={starting}
                size="xl"
                style={styles.startButton}
              />
            </WelcomeIntro>
          )}
        </ScreenContainer>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  safe: { flex: 1 },
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
  errorText: { color: COLORS.error, fontSize: 18 },
  logo: { width: 180, height: 64, marginBottom: 8 },
  startButton: { width: '100%', maxWidth: 360 },
});
