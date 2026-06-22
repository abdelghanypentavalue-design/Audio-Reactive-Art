import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
  interpolate,
  type SharedValue,
} from 'react-native-reanimated';
import { COLORS } from '../constants/config';

interface FloatingParticlesProps {
  count?: number;
}

export function FloatingParticles({ count = 12 }: FloatingParticlesProps) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withRepeat(
      withTiming(1, { duration: 14000, easing: Easing.inOut(Easing.ease) }),
      -1,
      true
    );
  }, [progress]);

  return (
    <View style={styles.container} pointerEvents="none">
      {Array.from({ length: count }).map((_, i) => (
        <Particle key={i} index={i} total={count} progress={progress} />
      ))}
    </View>
  );
}

function Particle({
  index,
  total,
  progress,
}: {
  index: number;
  total: number;
  progress: SharedValue<number>;
}) {
  const left = `${8 + ((index * 83) % 84)}%` as `${number}%`;
  const size = 3 + (index % 4);
  const delay = index / total;

  const style = useAnimatedStyle(() => {
    const phase = (progress.value + delay) % 1;
    return {
      opacity: interpolate(phase, [0, 0.2, 0.8, 1], [0, 0.7, 0.5, 0]),
      transform: [
        { translateY: interpolate(phase, [0, 1], [40, -120 - (index % 3) * 30]) },
        { scale: interpolate(phase, [0, 0.5, 1], [0.6, 1, 0.4]) },
      ],
    };
  });

  return (
    <Animated.View
      style={[
        styles.particle,
        { left, width: size, height: size, borderRadius: size / 2 },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  particle: {
    position: 'absolute',
    bottom: '15%',
    backgroundColor: COLORS.accentSoft,
    shadowColor: COLORS.brandGlow,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 6,
  },
});
