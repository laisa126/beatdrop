import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Dimensions,
  StatusBar,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useAppColors, typography, AppColors } from '../theme/theme';

const { width: W, height: H } = Dimensions.get('window');
const BAR_COUNT = 20;

interface Props {
  onFinish: () => void;
}

export default function SplashScreen({ onFinish }: Props) {
  const C = useAppColors();
  const S = makeStyles(C);

  // Master timeline
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.7)).current;
  const subtitleOpacity = useRef(new Animated.Value(0)).current;
  const creditOpacity = useRef(new Animated.Value(0)).current;
  const screenOpacity = useRef(new Animated.Value(1)).current;
  const dotScale = useRef(new Animated.Value(0)).current;

  // Waveform bars
  const bars = useRef(
    Array.from({ length: BAR_COUNT }, () => ({
      height: new Animated.Value(4),
      opacity: new Animated.Value(0),
    })),
  ).current;

  useEffect(() => {
    StatusBar.setBarStyle('light-content');

    // 1. Fade in logo + scale
    Animated.parallel([
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 600,
        delay: 200,
        useNativeDriver: true,
      }),
      Animated.spring(logoScale, {
        toValue: 1,
        tension: 60,
        friction: 8,
        delay: 200,
        useNativeDriver: true,
      }),
      Animated.timing(dotScale, {
        toValue: 1,
        duration: 400,
        delay: 600,
        useNativeDriver: true,
      }),
    ]).start();

    // 2. Animate waveform bars sequentially
    bars.forEach((bar, i) => {
      const delay = 500 + i * 40;
      Animated.sequence([
        Animated.timing(bar.opacity, {
          toValue: 1,
          duration: 300,
          delay,
          useNativeDriver: true,
        }),
        Animated.loop(
          Animated.sequence([
            Animated.timing(bar.height, {
              toValue: 4 + Math.random() * 36,
              duration: 280 + Math.random() * 300,
              useNativeDriver: false,
            }),
            Animated.timing(bar.height, {
              toValue: 4 + Math.random() * 12,
              duration: 280 + Math.random() * 300,
              useNativeDriver: false,
            }),
          ]),
          { iterations: 6 },
        ),
      ]).start();
    });

    // 3. Subtitle appears
    Animated.timing(subtitleOpacity, {
      toValue: 1,
      duration: 500,
      delay: 900,
      useNativeDriver: true,
    }).start();

    // 4. Credit appears
    Animated.timing(creditOpacity, {
      toValue: 0.55,
      duration: 400,
      delay: 1300,
      useNativeDriver: true,
    }).start();

    // 5. Fade out screen and call onFinish
    const timer = setTimeout(() => {
      Animated.timing(screenOpacity, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }).start(() => onFinish());
    }, 2700);

    return () => clearTimeout(timer);
  }, []);

  return (
    <Animated.View style={[S.root, { opacity: screenOpacity }]}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* Deep gradient background */}
      <LinearGradient
        colors={['#0a0005', '#14000e', '#000000']}
        style={StyleSheet.absoluteFill}
        start={{ x: 0.3, y: 0 }}
        end={{ x: 0.7, y: 1 }}
      />

      {/* Glow blob behind logo */}
      <Animated.View
        style={[
          S.glowBlob,
          {
            opacity: logoOpacity,
            transform: [{ scale: logoScale }],
          },
        ]}
      />

      {/* Main logo area */}
      <Animated.View
        style={[
          S.logoBlock,
          {
            opacity: logoOpacity,
            transform: [{ scale: logoScale }],
          },
        ]}
      >
        {/* Waveform above text */}
        <View style={S.waveContainer}>
          {bars.map((bar, i) => (
            <Animated.View
              key={i}
              style={[
                S.bar,
                {
                  height: bar.height,
                  opacity: bar.opacity,
                  backgroundColor:
                    i % 3 === 0 ? C.accent :
                    i % 3 === 1 ? C.purple :
                    'rgba(255,255,255,0.5)',
                },
              ]}
            />
          ))}
        </View>

        {/* BEATDROP wordmark */}
        <View style={S.wordmarkRow}>
          <Text style={S.wordBeat}>BEAT</Text>
          <Animated.View
            style={[
              S.dropDot,
              { transform: [{ scale: dotScale }] },
            ]}
          />
          <Text style={S.wordDrop}>DROP</Text>
        </View>

        {/* Tagline */}
        <Animated.Text style={[S.tagline, { opacity: subtitleOpacity }]}>
          Your music. Your world.
        </Animated.Text>
      </Animated.View>

      {/* Credit */}
      <Animated.View style={[S.creditRow, { opacity: creditOpacity }]}>
        <View style={S.creditLine} />
        <Text style={S.creditText}>by laisadevstudio</Text>
        <View style={S.creditLine} />
      </Animated.View>
    </Animated.View>
  );
}

function makeStyles(C: AppColors) {
  return StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  glowBlob: {
    position: 'absolute',
    width: W * 0.9,
    height: W * 0.9,
    borderRadius: W * 0.45,
    backgroundColor: C.accent,
    opacity: 0.07,
    top: H * 0.5 - W * 0.55,
  },
  logoBlock: {
    alignItems: 'center',
    gap: 20,
  },
  waveContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 48,
    gap: 4,
    paddingHorizontal: 8,
  },
  bar: {
    width: 4,
    borderRadius: 2,
    minHeight: 4,
  },
  wordmarkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 0,
  },
  wordBeat: {
    fontSize: 52,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: 6,
  },
  dropDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: C.accent,
    marginHorizontal: 6,
    marginBottom: 4,
    shadowColor: C.accent,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 12,
    elevation: 8,
  },
  wordDrop: {
    fontSize: 52,
    fontWeight: '900',
    color: C.accent,
    letterSpacing: 6,
  },
  tagline: {
    fontSize: 15,
    fontWeight: '400',
    color: 'rgba(255,255,255,0.45)',
    letterSpacing: 3,
    textTransform: 'uppercase',
  },
  creditRow: {
    position: 'absolute',
    bottom: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 32,
    width: '100%',
    justifyContent: 'center',
  },
  creditLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,255,255,0.3)',
    maxWidth: 60,
  },
  creditText: {
    fontSize: 12,
    fontWeight: '500',
    color: 'rgba(255,255,255,0.55)',
    letterSpacing: 1.5,
  },
  });
}