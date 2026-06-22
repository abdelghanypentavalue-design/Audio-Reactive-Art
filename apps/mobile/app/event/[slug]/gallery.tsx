import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { AnimatedBackground } from '../../../src/components/AnimatedBackground';
import { Heading } from '../../../src/components/ScreenContainer';
import { LiveGallery } from '../../../src/components/LiveGallery';
import { BrandBadge } from '../../../src/components/AnimatedBrandLogo';
import { COLORS } from '../../../src/constants/config';

export default function PublicGalleryScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();

  return (
    <View style={styles.screen}>
      <AnimatedBackground />
      <View style={styles.header}>
        <BrandBadge size="lg" />
        <Heading subtitle="Latest creations from guests">Live Gallery</Heading>
      </View>
      {slug && <LiveGallery eventSlug={slug} />}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  header: { padding: 24, alignItems: 'center', gap: 16 },
});
