import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ImageBackground,
  Image,
  Pressable,
  Animated,
  Easing,
  useWindowDimensions,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'SinglePlayerIntro'>;

const BG = require('../../assets/background2.png');
const PERSON = require('../../assets/onboard5.png');
const BTN_Y = '#F3C41A';

export default function SinglePlayerIntroScreen({ navigation }: Props) {
  const { width: W, height: H } = useWindowDimensions();
  const isSmall = H < 740;
  const isTiny = H < 690;

  const cardW = Math.min(W - 32, 380);
  const imgH = isTiny ? Math.min(340, H * 0.50) : Math.min(420, H * 0.54);

  const a = useRef(new Animated.Value(0)).current;
  const y = useRef(new Animated.Value(12)).current;
  const s = useRef(new Animated.Value(0.985)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(a, { toValue: 1, duration: 420, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(y, { toValue: 0, duration: 420, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(s, { toValue: 1, duration: 420, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
  }, [a, y, s]);

  return (
    <ImageBackground source={BG} style={styles.bg} resizeMode="cover">
      <View style={styles.dim} />

      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.top}>
          <Animated.View style={[styles.card, { width: cardW, opacity: a, transform: [{ translateY: y }, { scale: s }] }]}>
            <Text style={[styles.cardText, { fontSize: isTiny ? 12.6 : isSmall ? 13 : 13.5 }]}>
              Play at your own pace and focus on each question.{"\n"}
              Choose difficulty, think carefully, and confirm your answer when ready.{"\n"}
              Each session is a structured challenge designed to test knowledge and attention.
            </Text>
          </Animated.View>
        </View>

        <View style={styles.middle}>
          <Animated.View style={{ opacity: a, transform: [{ translateY: y }, { scale: s }] }}>
            <Image
              source={PERSON}
              style={{ width: Math.min(W * 0.86, 520), height: imgH }}
              resizeMode="contain"
            />
          </Animated.View>
        </View>

        <View style={[styles.bottom, { paddingBottom: Platform.OS === 'android' ? (isTiny ? 30 : 34) : (isTiny ? 10 : 14) }]}>
          <Pressable
            onPress={() => navigation.navigate('SinglePlayerSession')}
            style={({ pressed }) => [styles.btn, pressed && styles.btnPressed]}
          >
            <Text style={styles.btnText}>Begin</Text>
          </Pressable>

          <Pressable
            onPress={() => navigation.replace('Menu')}
            style={({ pressed }) => [styles.btn, pressed && styles.btnPressed]}
          >
            <Text style={styles.btnText}>Menu</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1 },
  safe: { flex: 1 },
  dim: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.22)' },

  top: { alignItems: 'center', paddingTop: 18, paddingHorizontal: 16 },
  card: {
    borderRadius: 14,
    backgroundColor: 'rgba(10, 70, 120, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    padding: 16,
  },
  cardText: { color: 'rgba(255,255,255,0.90)', textAlign: 'center', lineHeight: 18.5 },

  middle: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  bottom: { alignItems: 'center', gap: 10 },
  btn: {
    width: 170,
    height: 42,
    borderRadius: 999,
    backgroundColor: BTN_Y,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 10, shadowOffset: { width: 0, height: 6 } },
      android: { elevation: 4 },
    }),
  },
  btnPressed: { opacity: 0.92, transform: [{ scale: 0.985 }] },
  btnText: { color: '#0B0B0B', fontWeight: '900', fontSize: 14 },
});