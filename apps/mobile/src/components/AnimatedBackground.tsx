import React, { useEffect } from 'react';
import { StyleSheet, Dimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  interpolate,
  Easing,
} from 'react-native-reanimated';
import { COLORS } from '../constants/config';

const { width, height } = Dimensions.get('window');

export function AnimatedBackground() {
  const progress = useSharedValue(0);
  const drift = useSharedValue(0);

  useEffect(() => {
    progress.value = withRepeat(
      withTiming(1, { duration: 12000, easing: Easing.inOut(Easing.ease) }),
      -1,
      true
    );
    drift.value = withRepeat(
      withTiming(1, { duration: 18000, easing: Easing.inOut(Easing.ease) }),
      -1,
      true
    );
  }, [progress, drift]);

  const orb1Style = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(progress.value, [0, 1], [-60, 70]) },
      { translateY: interpolate(progress.value, [0, 1], [0, 100]) },
      { scale: interpolate(progress.value, [0, 0.5, 1], [1, 1.25, 1]) },
    ],
    opacity: interpolate(progress.value, [0, 0.5, 1], [0.22, 0.32, 0.22]),
  }));

  const orb2Style = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(drift.value, [0, 1], [90, -50]) },
      { translateY: interpolate(drift.value, [0, 1], [50, -60]) },
      { scale: interpolate(drift.value, [0, 0.5, 1], [1.05, 0.92, 1.05]) },
    ],
    opacity: interpolate(drift.value, [0, 0.5, 1], [0.18, 0.28, 0.18]),
  }));

  const orb3Style = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(progress.value, [0, 1], [30, -40]) },
      { scale: interpolate(progress.value, [0, 1], [0.9, 1.15]) },
    ],
  }));

  return (
    <View style={StyleSheet.absoluteFill}>
      <LinearGradient
        colors={[COLORS.background, COLORS.backgroundMid, '#0F0820', COLORS.background]}
        locations={[0, 0.35, 0.7, 1]}
        style={StyleSheet.absoluteFill}
      />

      <Animated.View
        style={[styles.orb, { backgroundColor: COLORS.primary }, orb1Style]}
      />
      <Animated.View
        style={[styles.orb, styles.orb2, { backgroundColor: COLORS.secondary }, orb2Style]}
      />
      <Animated.View
        style={[styles.orb, styles.orb3, { backgroundColor: COLORS.accent }, orb3Style]}
      />

      <LinearGradient
        colors={['transparent', 'rgba(4,2,10,0.4)', 'rgba(4,2,10,0.85)']}
        style={styles.vignette}
        pointerEvents="none"
      />

      <View style={styles.grid} pointerEvents="none">
        {Array.from({ length: 8 }).map((_, i) => (
          <View
            key={`v-${i}`}
            style={[styles.gridLineV, { left: `${(i + 1) * 12.5}%` }]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  orb: {
    position: 'absolute',
    width: width * 0.95,
    height: width * 0.95,
    borderRadius: width * 0.475,
    top: -width * 0.25,
    left: -width * 0.15,
  },
  orb2: {
    top: height * 0.28,
    left: width * 0.2,
    width: width * 0.75,
    height: width * 0.75,
    borderRadius: width * 0.375,
  },
  orb3: {
    top: height * 0.55,
    left: -width * 0.25,
    width: width * 0.65,
    height: width * 0.65,
    borderRadius: width * 0.325,
    opacity: 0.12,
  },
  vignette: {
    ...StyleSheet.absoluteFillObject,
  },
  grid: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.04,
  },
  gridLineV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: COLORS.primaryLight,
  },
});
