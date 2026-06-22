import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AnimatedBackground } from '../../../src/components/AnimatedBackground';
import { Heading } from '../../../src/components/ScreenContainer';
import { Button } from '../../../src/components/Button';
import { LanguageSwitcher } from '../../../src/components/LanguageSwitcher';
import { BrandBadge } from '../../../src/components/AnimatedBrandLogo';
import { PromptBanner } from '../../../src/components/PromptBanner';
import { MediaPanel } from '../../../src/components/MediaPanel';
import { ImageLightbox } from '../../../src/components/ImageLightbox';
import { QrPanel } from '../../../src/components/QrPanel';
import { useSessionStore } from '../../../src/stores/session';
import { useI18n } from '../../../src/i18n';
import { useResponsiveLayout } from '../../../src/hooks/useResponsiveLayout';
import { COLORS } from '../../../src/constants/config';

export default function ResultScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const router = useRouter();
  const { generationResult, event, reset } = useSessionStore();
  const { t } = useI18n();
  const layout = useResponsiveLayout();
  const [lightboxOpen, setLightboxOpen] = useState(false);

  if (!generationResult) {
    return (
      <View style={styles.screen}>
        <Text style={styles.error}>{t.result.noResult}</Text>
        <Button title={t.result.startOver} onPress={() => router.replace(`/event/${slug}`)} />
      </View>
    );
  }

  const { image, video, shareUrl, qrDataUrl } = generationResult;
  const displayPrompt = image.prompt || image.enhanced_prompt;

  const handleStartOver = () => {
    reset();
    router.replace(`/event/${slug}`);
  };

  const isLandscapeLayout = layout.isLandscape && layout.width > 600;

  return (
    <View style={styles.screen}>
      <AnimatedBackground />
      <LanguageSwitcher />
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <ScrollView
          contentContainerStyle={[
            styles.scroll,
            { maxWidth: layout.contentMaxWidth, alignSelf: 'center', width: '100%' },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <BrandBadge size="lg" />
          <Heading subtitle={t.result.subtitle}>{t.result.title}</Heading>

          <PromptBanner prompt={displayPrompt} />

          {isLandscapeLayout ? (
            <View style={styles.landscapeRow}>
              <MediaPanel
                label={t.result.imageLabel}
                type="image"
                uri={image.framed_url}
                height={layout.mediaHeight}
                onImagePress={() => setLightboxOpen(true)}
              />
              <MediaPanel
                label={t.result.videoLabel}
                type="video"
                uri={video.video_url}
                height={layout.mediaHeight}
                posterUri={image.framed_url}
              />
              <QrPanel shareUrl={shareUrl} qrDataUrl={qrDataUrl} compact />
            </View>
          ) : (
            <View style={styles.portraitStack}>
              <MediaPanel
                label={t.result.imageLabel}
                type="image"
                uri={image.framed_url}
                height={layout.mediaHeight}
                style={styles.fullWidth}
                onImagePress={() => setLightboxOpen(true)}
              />
              <MediaPanel
                label={t.result.videoLabel}
                type="video"
                uri={video.video_url}
                height={layout.mediaHeight}
                posterUri={image.framed_url}
                style={styles.fullWidth}
              />
              <QrPanel shareUrl={shareUrl} qrDataUrl={qrDataUrl} style={styles.fullWidth} />
            </View>
          )}

          <Button
            title={t.result.createAnother}
            onPress={handleStartOver}
            size="xl"
            style={styles.ctaButton}
          />
        </ScrollView>
      </SafeAreaView>

      <ImageLightbox
        visible={lightboxOpen}
        uri={image.framed_url}
        onClose={() => setLightboxOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  safe: { flex: 1 },
  scroll: {
    flexGrow: 1,
    padding: 24,
    paddingTop: 56,
    gap: 20,
    alignItems: 'center',
  },
  error: { color: COLORS.error, fontSize: 18, marginBottom: 20, textAlign: 'center' },
  landscapeRow: {
    flexDirection: 'row',
    width: '100%',
    gap: 16,
    alignItems: 'stretch',
  },
  portraitStack: {
    width: '100%',
    gap: 16,
  },
  fullWidth: { width: '100%' },
  ctaButton: { width: '100%', maxWidth: 360, marginTop: 8 },
});
