import React, { useEffect, useMemo, useRef } from 'react';
import {
  View,
  StyleSheet,
  ImageBackground,
  Image,
  Platform,
  Animated,
  Easing,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Loader'>;

const BG = require('../assets/background.png');
const LOGO = require('../assets/logo.png');

const SHIFT_DOWN = 40; 

export default function LoaderScreen({ navigation }: Props) {
  const { width: W, height: H } = useWindowDimensions();

  const isSmall = H < 740;
  const isTiny = H < 690;
  const isNarrow = W < 360;

  const logoWidth = isNarrow ? 0.88 * W : 0.78 * W;
  const logoHeight = isTiny ? 110 : isSmall ? 125 : 140;

  const topPad = isTiny ? 6 : isSmall ? 10 : 14;
  const bottomPad = isTiny ? 14 : isSmall ? 18 : 24;

  const webWidth = isNarrow ? 220 : 240;
  const webHeight = isTiny ? 62 : 70;

  const dimA = useRef(new Animated.Value(0)).current;

  const logoA = useRef(new Animated.Value(0)).current;
  const logoY = useRef(new Animated.Value(10)).current;
  const logoS = useRef(new Animated.Value(0.98)).current;

  const loaderA = useRef(new Animated.Value(0)).current;
  const loaderY = useRef(new Animated.Value(10)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.timing(dimA, {
        toValue: 1,
        duration: 320,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.parallel([
        Animated.timing(logoA, {
          toValue: 1,
          duration: 450,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(logoY, {
          toValue: 0,
          duration: 450,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(logoS, {
          toValue: 1,
          duration: 450,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(loaderA, {
          toValue: 1,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(loaderY, {
          toValue: 0,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }, [dimA, logoA, logoY, logoS, loaderA, loaderY]);

  useEffect(() => {
    const t = setTimeout(() => {
      navigation.replace('Onboarding');
    }, 5000);

    return () => clearTimeout(t);
  }, [navigation]);

  const loaderHtml = useMemo(() => {
    return `
<!DOCTYPE html>
<html>
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0"/>
    <style>
      html, body {
        margin: 0; padding: 0;
        width: 100%; height: 100%;
        background: transparent;
        overflow: hidden;
        -webkit-user-select: none;
        user-select: none;
      }
      .wrap {
        height: 100%; width: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        background: transparent;
      }

      .loader {
        height: 50px;
        display: flex;
        align-items: flex-end;
        gap: 3px;
      }
      .bar {
        height: 5px;
        width: 12px;
        animation-duration: 0.45s;
        animation-name: changeHeight;
        animation-iteration-count: infinite;
        animation-direction: alternate;
        border-radius: 3px;
      }
      .red { background-color:#E50000; box-shadow:1px 1px 10px #E50000; animation-delay:0.10s; }
      .orange { background-color:#FF8D00; box-shadow:1px 1px 10px #FF8D00; animation-delay:0.20s; }
      .yellow { background-color:#FFEE00; box-shadow:1px 1px 10px #FFEE00; animation-delay:0.25s; }
      .green { background-color:#008121; box-shadow:1px 1px 10px #008121; animation-delay:0.30s; }
      .blue { background-color:#004CFF; box-shadow:1px 1px 10px #004CFF; animation-delay:0.35s; }
      .violet { background-color:#760188; box-shadow:1px 1px 10px #760188; animation-delay:0.40s; }

      @keyframes changeHeight {
        from { height: 5px; }
        to { height: 40px; }
      }
    </style>
  </head>
  <body>
    <div class="wrap">
      <div class="loader" aria-label="Loading">
        <div class="bar red"></div>
        <div class="bar orange"></div>
        <div class="bar yellow"></div>
        <div class="bar green"></div>
        <div class="bar blue"></div>
        <div class="bar violet"></div>
      </div>
    </div>
  </body>
</html>
`;
  }, []);

  return (
    <ImageBackground source={BG} style={styles.bg} resizeMode="cover">
      <Animated.View style={[styles.dim, { opacity: dimA }]} />

      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={[styles.top, { paddingTop: topPad + SHIFT_DOWN }]}>
          <Animated.View
            style={{
              opacity: logoA,
              transform: [{ translateY: logoY }, { scale: logoS }],
            }}
          >
            <Image
              source={LOGO}
              style={{ width: logoWidth, height: logoHeight }}
              resizeMode="contain"
            />
          </Animated.View>
        </View>

        <View style={[styles.bottom, { paddingBottom: bottomPad }]}>
          <Animated.View
            style={{
              opacity: loaderA,
              transform: [{ translateY: loaderY }],
              marginBottom: SHIFT_DOWN,
            }}
          >
            <WebView
              originWhitelist={['*']}
              source={{ html: loaderHtml }}
              style={[
                styles.web,
                { width: webWidth, height: webHeight, backgroundColor: 'transparent' },
              ]}
              containerStyle={styles.webContainer}
              scrollEnabled={false}
              showsVerticalScrollIndicator={false}
              showsHorizontalScrollIndicator={false}
              javaScriptEnabled
              domStorageEnabled
              injectedJavaScript={`
                document.body.style.background = 'transparent';
                true;
              `}
              {...(Platform.OS === 'ios' ? { bounces: false } : {})}
              transparent
            />
          </Animated.View>
        </View>
      </SafeAreaView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1 },
  dim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
  safe: { flex: 1 },

  top: {
    alignItems: 'center',
  },

  bottom: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },

  webContainer: {
    width: '100%',
    alignItems: 'center',
  },

  web: {},
});
