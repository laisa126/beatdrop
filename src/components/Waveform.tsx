import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated as RNAnimated } from 'react-native';
import Svg, { Rect, Defs, LinearGradient as SvgGradient, Stop } from 'react-native-svg';
import { colors } from '../theme/theme';

interface WaveformProps {
  isPlaying: boolean;
  primaryColor?: string;
  secondaryColor?: string;
  height?: number;
  barCount?: number;
  style?: any;
}

const BAR_COUNT = 48;

export default function Waveform({
  isPlaying,
  primaryColor = colors.accent,
  secondaryColor = colors.purple,
  height = 48,
  barCount = BAR_COUNT,
  style,
}: WaveformProps) {
  const animations = useRef(
    Array.from({ length: barCount }, () => new RNAnimated.Value(Math.random()))
  ).current;

  const animationsRef = useRef<RNAnimated.CompositeAnimation[]>([]);

  useEffect(() => {
    animationsRef.current.forEach((a) => a.stop());
    animationsRef.current = [];

    if (!isPlaying) {
      // Static low bars when paused
      animations.forEach((anim, i) => {
        RNAnimated.timing(anim, {
          toValue: 0.1 + Math.random() * 0.15,
          duration: 300,
          useNativeDriver: false,
        }).start();
      });
      return;
    }

    animations.forEach((anim, i) => {
      const loop = RNAnimated.loop(
        RNAnimated.sequence([
          RNAnimated.timing(anim, {
            toValue: Math.random() * 0.7 + 0.3,
            duration: 200 + Math.random() * 400,
            useNativeDriver: false,
          }),
          RNAnimated.timing(anim, {
            toValue: Math.random() * 0.3 + 0.05,
            duration: 200 + Math.random() * 400,
            useNativeDriver: false,
          }),
        ])
      );
      animationsRef.current.push(loop);
      setTimeout(() => loop.start(), Math.random() * 300);
    });

    return () => {
      animationsRef.current.forEach((a) => a.stop());
    };
  }, [isPlaying]);

  const barWidth = 3;
  const gap = 2;
  const totalWidth = barCount * (barWidth + gap) - gap;

  return (
    <View style={[styles.container, { height }, style]}>
      <Svg width="100%" height={height} viewBox={`0 0 ${totalWidth} ${height}`} preserveAspectRatio="xMidYMid meet">
        <Defs>
          <SvgGradient id="waveGrad" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={primaryColor} stopOpacity="1" />
            <Stop offset="0.5" stopColor={secondaryColor} stopOpacity="0.9" />
            <Stop offset="1" stopColor={primaryColor} stopOpacity="0.8" />
          </SvgGradient>
        </Defs>
        {animations.map((anim, i) => (
          <AnimatedBar
            key={i}
            anim={anim}
            x={i * (barWidth + gap)}
            barWidth={barWidth}
            maxHeight={height}
          />
        ))}
      </Svg>
      {/* Playhead */}
      <View style={[styles.playhead, { backgroundColor: 'rgba(255,255,255,0.9)' }]} />
    </View>
  );
}

const AnimatedRect = RNAnimated.createAnimatedComponent(Rect);

interface AnimatedBarProps {
  anim: RNAnimated.Value;
  x: number;
  barWidth: number;
  maxHeight: number;
}

function AnimatedBar({ anim, x, barWidth, maxHeight }: AnimatedBarProps) {
  const barHeight = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [3, maxHeight - 2],
  });
  const y = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [maxHeight - 3, 1],
  });

  return (
    <AnimatedRect
      x={x}
      y={y as any}
      width={barWidth}
      height={barHeight as any}
      rx={1.5}
      fill="url(#waveGrad)"
      opacity={0.85}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    position: 'relative',
  },
  playhead: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: '50%',
    width: 2,
    borderRadius: 1,
    opacity: 0.8,
  },
});
