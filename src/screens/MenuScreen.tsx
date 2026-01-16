import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ImageBackground,
  Image,
  useWindowDimensions,
  Platform,
  Animated,
  Easing,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';

const STORAGE_TICKETS_SINGLE = 'tickets_count_v1';         
const STORAGE_TICKETS_FRIENDS = 'tickets_count_friends_v1'; 

type Props = NativeStackScreenProps<RootStackParamList, 'Menu'>;

const BG = require('../assets/background2.png');
const ICON_TICKET = require('../assets/ticket.png');
const LOGO_BIG = require('../assets/logo.png');

const SHIFT_TICKETS_AND_BUTTONS_DOWN = 30;
const SHIFT_LOGO_UP = 20;

function MenuButton({
  title,
  onPress,
  width,
  height,
  fontSize,
  style,
}: {
  title: string;
  onPress: () => void;
  width: number;
  height: number;
  fontSize: number;
  style?: any;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.btn, { width, height }, style, pressed && styles.btnPressed]}
    >
      <Text style={[styles.btnText, { fontSize }]}>{title}</Text>
    </Pressable>
  );
}

function toSafeNumber(raw: string | null) {
  const n = raw ? Number(raw) : 0;
  return Number.isFinite(n) ? n : 0;
}

export default function MenuScreen({ navigation }: Props) {
  const { width: W, height: H } = useWindowDimensions();

  const isSmall = H < 740;
  const isTiny = H < 690;
  const isNarrow = W < 360;

  const btnW = Math.min(W * (isNarrow ? 0.82 : 0.76), 320);
  const btnH = isTiny ? 50 : isSmall ? 54 : 58;
  const btnFont = isTiny ? 16 : 17;
  const gap = isTiny ? 12 : 14;

  const logoW = Math.min(W * 0.84, 390);
  const logoH = isTiny ? 135 : isSmall ? 155 : 175;

  const topTicketsPad = (isTiny ? 18 : 22) + SHIFT_TICKETS_AND_BUTTONS_DOWN;
  const buttonsTop = (isTiny ? 10 : 34) + SHIFT_TICKETS_AND_BUTTONS_DOWN;
  const bottomPad = Math.max(0, (isTiny ? 14 : 48) - SHIFT_LOGO_UP);

  const [ticketsTotal, setTicketsTotal] = useState<number>(0);

  const loadTickets = useCallback(async () => {
    try {
      const [rawSingle, rawFriends] = await Promise.all([
        AsyncStorage.getItem(STORAGE_TICKETS_SINGLE),
        AsyncStorage.getItem(STORAGE_TICKETS_FRIENDS),
      ]);

      const single = toSafeNumber(rawSingle);
      const friends = toSafeNumber(rawFriends);


      setTicketsTotal(single + friends);
    } catch {
      setTicketsTotal(0);
   
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadTickets();
    }, [loadTickets])
  );

  const ticketsA = useRef(new Animated.Value(0)).current;
  const ticketsY = useRef(new Animated.Value(10)).current;

  const buttonsA = useRef(new Animated.Value(0)).current;
  const buttonsY = useRef(new Animated.Value(14)).current;

  const logoA = useRef(new Animated.Value(0)).current;
  const logoY = useRef(new Animated.Value(14)).current;
  const logoS = useRef(new Animated.Value(0.985)).current;

  const runEnter = useCallback(() => {
    ticketsA.setValue(0);
    ticketsY.setValue(10);

    buttonsA.setValue(0);
    buttonsY.setValue(14);

    logoA.setValue(0);
    logoY.setValue(14);
    logoS.setValue(0.985);

    Animated.sequence([
      Animated.parallel([
        Animated.timing(ticketsA, { toValue: 1, duration: 320, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(ticketsY, { toValue: 0, duration: 320, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(buttonsA, { toValue: 1, duration: 380, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(buttonsY, { toValue: 0, duration: 380, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(logoA, { toValue: 1, duration: 520, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(logoY, { toValue: 0, duration: 520, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(logoS, { toValue: 1, duration: 520, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      ]),
    ]).start();
  }, [ticketsA, ticketsY, buttonsA, buttonsY, logoA, logoY, logoS]);

  useEffect(() => {
    runEnter();
  }, [runEnter]);

  return (
    <ImageBackground source={BG} style={styles.bg} resizeMode="cover">
      <View style={styles.dim} />

      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      
        <Animated.View
          style={[
            styles.topBar,
            {
              paddingTop: topTicketsPad,
              opacity: ticketsA,
              transform: [{ translateY: ticketsY }],
            },
          ]}
        >
          <Image source={ICON_TICKET} style={styles.ticketIcon} resizeMode="contain" />
          <Text style={[styles.ticketText, { fontSize: isTiny ? 17 : 18 }]}>
            x {ticketsTotal}
          </Text>

      
        </Animated.View>

        <Animated.View
          style={[
            styles.center,
            {
              marginTop: buttonsTop,
              opacity: buttonsA,
              transform: [{ translateY: buttonsY }],
            },
          ]}
        >
          <MenuButton
            title="Single Player"
            onPress={() => navigation.navigate('SinglePlayer')}
            width={btnW}
            height={btnH}
            fontSize={btnFont}
            style={{ marginBottom: gap }}
          />
          <MenuButton
            title="Play with Friends"
            onPress={() => navigation.navigate('PlayWithFriends')}
            width={btnW}
            height={btnH}
            fontSize={btnFont}
            style={{ marginBottom: gap }}
          />
          <MenuButton
            title="Leaderboard"
            onPress={() => navigation.navigate('Leaderboard')}
            width={btnW}
            height={btnH}
            fontSize={btnFont}
            style={{ marginBottom: gap }}
          />
          <MenuButton
            title="Tickets Exchange"
            onPress={() => navigation.navigate('TicketsExchange')}
            width={btnW}
            height={btnH}
            fontSize={btnFont}
            style={{ marginBottom: gap }}
          />
          <MenuButton
            title="Settings"
            onPress={() => navigation.navigate('Settings')}
            width={btnW}
            height={btnH}
            fontSize={btnFont}
          />
        </Animated.View>

        <Animated.View
          style={[
            styles.bottom,
            {
              paddingBottom: bottomPad,
              opacity: logoA,
              transform: [{ translateY: logoY }, { scale: logoS }],
            },
          ]}
        >
          <Image source={LOGO_BIG} style={{ width: logoW, height: logoH }} resizeMode="contain" />
        </Animated.View>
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

  topBar: {
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },

  ticketIcon: { width: 24, height: 24, marginRight: 10 },

  ticketText: {
    color: '#FFFFFF',
    fontWeight: '900',
    letterSpacing: 0.2,
  },

  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },

  btn: {
    borderRadius: 12,
    backgroundColor: 'rgba(10, 70, 120, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOpacity: 0.22,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 8 },
      },
      android: { elevation: 5 },
    }),
  },

  btnPressed: {
    opacity: 0.92,
    transform: [{ scale: 0.985 }],
  },

  btnText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },

  bottom: {
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
});
