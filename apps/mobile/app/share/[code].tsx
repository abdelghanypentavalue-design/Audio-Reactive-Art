import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  ScrollView,
  Linking,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Video, ResizeMode } from 'expo-av';
import { AnimatedBackground } from '../../src/components/AnimatedBackground';
import { ScreenContainer, Heading } from '../../src/components/ScreenContainer';
import { Button } from '../../src/components/Button';
import { api } from '../../src/services/api';
import { useI18n } from '../../src/i18n';
import { LanguageSwitcher } from '../../src/components/LanguageSwitcher';
import { PromptBanner } from '../../src/components/PromptBanner';
import { BrandBadge } from '../../src/components/AnimatedBrandLogo';
import { COLORS, RADIUS } from '../../src/constants/config';

export default function SharePage() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const { t } = useI18n();
  const [content, setContent] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!code) return;
    api
      .getShareContent(code)
      .then((data) => setContent(data as Record<string, unknown>))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [code]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (error || !content) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>{error ?? t.share.notFound}</Text>
      </View>
    );
  }

  const image = content.image as Record<string, string>;
  const video = content.video as Record<string, string>;
  const event = content.event as Record<string, string>;

  const download = (url: string, type: 'image' | 'video') => {
    if (typeof window !== 'undefined') {
      const link = document.createElement('a');
      link.href = url;
      link.download = `arae-${type}-${code}`;
      link.click();
    } else {
      Linking.openURL(url);
    }
  };

  return (
    <View style={styles.screen}>
      <AnimatedBackground />
      <LanguageSwitcher />
      <ScrollView contentContainerStyle={styles.scroll}>
        <ScreenContainer>
          <BrandBadge size="lg" />
          {event?.logo_url && (
            <Image source={{ uri: event.logo_url }} style={styles.logo} resizeMode="contain" />
          )}
          <Heading subtitle={event?.name ?? ''}>{t.share.title}</Heading>

          {image?.prompt && <PromptBanner prompt={image.prompt as string} />}

          <View style={styles.card}>
            <Image source={{ uri: image.framed_url }} style={styles.media} resizeMode="contain" />
            <Button title={t.share.downloadImage} onPress={() => download(image.framed_url, 'image')} />
          </View>

          <View style={styles.card}>
            <Video
              source={{ uri: video.video_url }}
              style={styles.media}
              useNativeControls
              resizeMode={ResizeMode.CONTAIN}
            />
            <Button
              title={t.share.downloadVideo}
              onPress={() => download(video.video_url, 'video')}
              variant="secondary"
            />
          </View>
        </ScreenContainer>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
  scroll: { flexGrow: 1, paddingVertical: 40 },
  error: { color: COLORS.error, fontSize: 18 },
  logo: { width: 160, height: 60 },
  card: {
    width: '100%',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 20,
    gap: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  media: { width: '100%', height: 280, borderRadius: RADIUS.md },
});
