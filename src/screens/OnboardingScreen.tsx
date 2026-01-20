import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ImageBackground,
  Image,
  Animated,
  Easing,
  useWindowDimensions,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Onboarding'>;

const BG = require('../assets/background2.png');
const OB1 = require('../assets/onboard1.png');
const OB2 = require('../assets/onboard2.png');
const OB3 = require('../assets/onboard3.png');
const OB4 = require('../assets/onboard4.png');

type Step = {
  title: string;
  desc: string;
  image: any;
  button: string;
};

const SHIFT_TEXT_DOWN = 20;  
const SHIFT_VISUAL_UP = 20;  

export default function OnboardingScreen({ navigation }: Props) {
  const { width: W, height: H } = useWindowDimensions();

  const isSmall = H < 740;
  const isTiny = H < 690;
  const isNarrow = W < 360;

  const cardW = Math.min(W - 24, 392); 
  const cardPad = isTiny ? 16 : isSmall ? 18 : 20; 


  const titleSize = isTiny ? 18 : isSmall ? 19 : 20; 
  const descSize = isTiny ? 12.8 : isSmall ? 13.2 : 13.8; 

  const btnW = isNarrow ? 156 : 180; 
  const btnH = isTiny ? 40 : 44;    

  const imageH = isTiny ? Math.min(360, H * 0.52) : Math.min(440, H * 0.58);

  const steps: Step[] = useMemo(
    () => [
      {
        title: 'Think Beyond the Obvious',
        desc:
          'HolIandGamec: Mind Time challenges you with short questions about the Netherlands, combining knowledge and logic in a calm, thoughtful way.',
        image: OB1,
        button: 'Next',
      },
      {
        title: 'Play Solo or Together',
        desc:
          'Enjoy focused solo sessions or take turns playing with friends on one device. Each round keeps everyone involved and attentive.',
        image: OB2,
        button: 'Next',
      },
      {
        title: 'Answer with Precision',
        desc:
          'Every question has a fixed-length answer. Choose letters carefully and confirm when you are confident — each question allows only one attempt.',
        image: OB3,
        button: 'Next',
      },
      {
        title: 'Unlock More as You Play',
        desc:
          'Progress through the game to access new question categories and visual backgrounds, adding variety while keeping the experience simple and balanced.',
        image: OB4,
        button: 'Begin',
      },
    ],
    []
  );

  const [index, setIndex] = useState(0);
  const step = steps[index];

  const cardA = useRef(new Animated.Value(0)).current;
  const cardY = useRef(new Animated.Value(10)).current;

  const imgA = useRef(new Animated.Value(0)).current;
  const imgY = useRef(new Animated.Value(14)).current;
  const imgS = useRef(new Animated.Value(0.985)).current;

  const runEnter = () => {
    cardA.setValue(0);
    cardY.setValue(10);

    imgA.setValue(0);
    imgY.setValue(14);
    imgS.setValue(0.985);

    Animated.sequence([
      Animated.parallel([
        Animated.timing(cardA, {
          toValue: 1,
          duration: 360,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(cardY, {
          toValue: 0,
          duration: 360,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(imgA, {
          toValue: 1,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(imgY, {
          toValue: 0,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(imgS, {
          toValue: 1,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  };

  useEffect(() => {
    runEnter();

  }, [index]);

  const onPressNext = () => {
    if (index < steps.length - 1) {
      setIndex((v) => v + 1);
    } else {
      navigation.replace('Menu');
    }
  };

  return (
    <ImageBackground source={BG} style={styles.bg} resizeMode="cover">
      <View style={styles.dim} />

      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={[styles.topWrap, { paddingTop: 18 + SHIFT_TEXT_DOWN }]}>
          <Animated.View
            style={[
              styles.card,
              {
                width: cardW,
                padding: cardPad,
                opacity: cardA,
                transform: [{ translateY: cardY }],
              },
            ]}
          >
            <Text style={[styles.cardTitle, { fontSize: titleSize }]} numberOfLines={1}>
              {step.title}
            </Text>
            <Text style={[styles.cardDesc, { fontSize: descSize }]}>
              {step.desc}
            </Text>
          </Animated.View>
        </View>

        <View
          style={[
            styles.bottomWrap,
            {
              paddingBottom: 18 + SHIFT_VISUAL_UP, 
            },
          ]}
        >
          <Animated.View
            style={{
              opacity: imgA,
              transform: [{ translateY: imgY }, { scale: imgS }],
            }}
          >
            <Image
              key={`ob_${index}`}
              source={step.image}
              style={[
                styles.personImage,
                {
                  width: Math.min(W * 0.92, 520),
                  height: imageH,
                  marginBottom: 14 + SHIFT_VISUAL_UP, 
                },
              ]}
              resizeMode="contain"
            />
          </Animated.View>

          <Pressable
            onPress={onPressNext}
            style={({ pressed }) => [
              styles.btn,
              {
                width: btnW,
                height: btnH,
                opacity: pressed ? 0.92 : 1,
                transform: [{ scale: pressed ? 0.98 : 1 }],
              },
            ]}
          >
            <Text style={[styles.btnText, { fontSize: isTiny ? 14 : 15 }]}>
              {step.button}
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1 },
  safe: { flex: 1 },

  dim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.22)',
  },

  topWrap: {
    alignItems: 'center',
    paddingHorizontal: 16,
  },

  card: {
    borderRadius: 16, 
    backgroundColor: 'rgba(10, 70, 120, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOpacity: 0.25,
        shadowRadius: 14,
        shadowOffset: { width: 0, height: 8 },
      },
      android: {
        elevation: 6,
      },
    }),
  },

  cardTitle: {
    color: '#FFFFFF',
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 8,
  },

  cardDesc: {
    color: 'rgba(255,255,255,0.86)',
    textAlign: 'center',
    lineHeight: 18, 
  },

  bottomWrap: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingHorizontal: 16,
  },

  personImage: {
  },

  btn: {
    borderRadius: 999,
    backgroundColor: '#F3C41A',
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOpacity: 0.25,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 6 },
      },
      android: {
        elevation: 5,
      },
    }),
  },

  btnText: {
    color: '#0B0B0B',
    fontWeight: '900',
    letterSpacing: 0.2,
  },
});
