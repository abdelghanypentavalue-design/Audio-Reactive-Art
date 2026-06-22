import React, { memo, useState, useRef } from 'react';
import { View, Text, StyleSheet, ViewStyle, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import { Video, ResizeMode, AVPlaybackStatus } from 'expo-av';
import { COLORS, RADIUS, SHADOW } from '../constants/config';
import { useI18n } from '../i18n';

interface MediaPanelProps {
  label: string;
  type: 'image' | 'video';
  uri: string;
  height: number;
  style?: ViewStyle;
  posterUri?: string;
  onImagePress?: () => void;
}

export const MediaPanel = memo(function MediaPanel({
  label,
  type,
  uri,
  height,
  style,
  posterUri,
  onImagePress,
}: MediaPanelProps) {
  const { t } = useI18n();
  const [videoError, setVideoError] = useState(false);
  const videoRef = useRef<Video>(null);

  const handlePlaybackStatus = (status: AVPlaybackStatus) => {
    if (!status.isLoaded && 'error' in status) {
      setVideoError(true);
    }
  };

  return (
    <LinearGradient
      colors={['rgba(28, 14, 48, 0.95)', 'rgba(18, 8, 31, 0.98)']}
      style={[styles.panel, style]}
    >
      <View style={styles.header}>
        <View style={styles.labelDot} />
        <Text style={styles.label}>{label}</Text>
      </View>
      {type === 'image' && onImagePress && (
        <Text style={styles.tapHint}>{t.result.tapToExpand}</Text>
      )}
      <View style={[styles.mediaWrap, { height }]}>
        {type === 'image' ? (
          <Pressable
            onPress={onImagePress}
            style={styles.pressable}
            accessibilityRole="button"
            accessibilityLabel={t.result.tapToExpand}
          >
            <Image
              source={{ uri }}
              style={styles.media}
              contentFit="cover"
              transition={300}
              cachePolicy="memory-disk"
            />
            {onImagePress && (
              <LinearGradient
                colors={['transparent', 'rgba(4,2,10,0.7)']}
                style={styles.expandBadge}
              >
                <Text style={styles.expandIcon}>⛶</Text>
              </LinearGradient>
            )}
          </Pressable>
        ) : videoError && posterUri ? (
          <Pressable onPress={onImagePress} style={styles.pressable}>
            <Image
              source={{ uri: posterUri }}
              style={styles.media}
              contentFit="cover"
              cachePolicy="memory-disk"
            />
          </Pressable>
        ) : (
          <Video
            ref={videoRef}
            source={{ uri }}
            style={styles.media}
            useNativeControls
            resizeMode={ResizeMode.COVER}
            shouldPlay
            isLooping
            isMuted={false}
            posterSource={posterUri ? { uri: posterUri } : undefined}
            usePoster={Boolean(posterUri)}
            onPlaybackStatusUpdate={handlePlaybackStatus}
            onError={() => setVideoError(true)}
          />
        )}
      </View>
    </LinearGradient>
  );
});

const styles = StyleSheet.create({
  panel: {
    flex: 1,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    minWidth: 180,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW.card,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 4,
  },
  labelDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.accent,
  },
  label: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  },
  tapHint: {
    fontSize: 11,
    color: COLORS.primaryLight,
    paddingHorizontal: 16,
    paddingBottom: 8,
    fontWeight: '600',
  },
  mediaWrap: {
    backgroundColor: COLORS.background,
    marginHorizontal: 10,
    marginBottom: 10,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  pressable: { flex: 1, width: '100%', height: '100%' },
  media: { width: '100%', height: '100%' },
  expandBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    left: 0,
    paddingVertical: 10,
    paddingHorizontal: 14,
    alignItems: 'flex-end',
  },
  expandIcon: { color: COLORS.text, fontSize: 18 },
});
