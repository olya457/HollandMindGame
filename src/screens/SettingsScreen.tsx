import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ImageBackground,
  Image,
  Switch,
  Platform,
  Animated,
  Easing,
  useWindowDimensions,
  Share,
  ScrollView,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import AsyncStorage from '@react-native-async-storage/async-storage';

type Props = NativeStackScreenProps<RootStackParamList, 'Settings'>;

const BG = require('../assets/background2.png');

const ICON_INFO = require('../assets/icon_info.png');
const ICON_RESET = require('../assets/icon_reset.png');
const ICON_SHARE = require('../assets/icon_share.png');
const ICON_CLOSE = require('../assets/icon_close.png');

const RULES_TEXT = `Holland Mind Game is played by answering short questions related to selected categories. Each question has one correct answer with a fixed number of letters.

Before each question, a category is selected automatically. After the category is shown, the player chooses a difficulty level: easy, medium, or hard.

To answer a question, the player selects letters from the available set to fill all answer slots. Letters can be removed using the delete button. The confirm button becomes active only when all slots are filled.

Each question allows only one confirmation attempt. Once the answer is confirmed, it cannot be changed.

If the answer is correct, the player proceeds to the next question and receives points based on the selected difficulty level. If the answer is incorrect, the attempt ends and the game continues according to the current mode.

In single player mode, the game consists of a fixed number of questions. Points collected during the session are converted into tickets used within the app.

In group mode, players take turns answering questions on the same device. After each round, current scores are displayed. When all rounds are completed, a final leaderboard shows the results for all players.

Tickets collected during gameplay can be exchanged for additional categories or visual backgrounds. Tickets do not represent real-world value and are used only inside the app.

The game can be exited at any time. Leaving an active game requires confirmation to avoid accidental progress loss.`;

const STORAGE_SINGLE_LEADERBOARD = 'sp_leaderboard_v1';
const STORAGE_SINGLE_LAST_RESULT = 'single_last_result_v1';
const STORAGE_MP_BEST = 'mp_leaderboard_v1';
const STORAGE_MP_LAST = 'mp_last_results_v1';

const SP_KEYS = [
  STORAGE_SINGLE_LEADERBOARD,
  'leaderboard_single_v1',
  'single_leaderboard_v1',
  'single_player_results_v1',
] as const;

const SP_LAST_KEYS = [STORAGE_SINGLE_LAST_RESULT, 'single_last_result_v1'] as const;

const MP_BEST_KEYS = [
  STORAGE_MP_BEST,
  'leaderboard_multi_v1',
  'multiplayer_leaderboard_v1',
  'mp_final_results_v1',
] as const;

const MP_LAST_KEYS = [STORAGE_MP_LAST, 'mp_last_match_v1', 'mp_last_v1'] as const;

export default function SettingsScreen({ navigation }: Props) {
  const { width: W, height: H } = useWindowDimensions();

  const isSmall = H < 740;
  const isTiny = H < 690;
  const isNarrow = W < 360;

  const cardW = Math.min(W - (isNarrow ? 28 : 34), 420);
  const cardPadH = isTiny ? 16 : 18;
  const cardPadV = isTiny ? 14 : 16;

  const headerFont = isTiny ? 17 : 18;
  const rowFont = isTiny ? 14.5 : 15.5;

  const rowH = isTiny ? 52 : isSmall ? 56 : 60;
  const iconSize = isTiny ? 18 : 20;

  const modalW = Math.min(W - 28, 440);
  const modalMaxH = Math.min(H * (isTiny ? 0.72 : 0.68), 560);
  const modalTitle = isTiny ? 17 : 18;
  const modalText = isTiny ? 13.2 : 14.2;
  const modalLine = isTiny ? 18 : 20;

  const [vibration, setVibration] = useState(true);
  const [showRules, setShowRules] = useState(false);

  const cardA = useRef(new Animated.Value(0)).current;
  const cardY = useRef(new Animated.Value(14)).current;
  const cardS = useRef(new Animated.Value(0.985)).current;

  const runEnter = useCallback(() => {
    cardA.setValue(0);
    cardY.setValue(14);
    cardS.setValue(0.985);

    Animated.parallel([
      Animated.timing(cardA, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(cardY, {
        toValue: 0,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(cardS, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [cardA, cardY, cardS]);

  useEffect(() => {
    runEnter();
  }, [runEnter]);

  const overlayA = useRef(new Animated.Value(0)).current;
  const modalA = useRef(new Animated.Value(0)).current;
  const modalY = useRef(new Animated.Value(18)).current;
  const modalS = useRef(new Animated.Value(0.985)).current;

  const openRules = () => {
    setShowRules(true);

    overlayA.setValue(0);
    modalA.setValue(0);
    modalY.setValue(18);
    modalS.setValue(0.985);

    Animated.parallel([
      Animated.timing(overlayA, {
        toValue: 1,
        duration: 180,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(modalA, {
        toValue: 1,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(modalY, {
        toValue: 0,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(modalS, {
        toValue: 1,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  };

  const closeRules = () => {
    Animated.parallel([
      Animated.timing(overlayA, {
        toValue: 0,
        duration: 160,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(modalA, {
        toValue: 0,
        duration: 200,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(modalY, {
        toValue: 18,
        duration: 200,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(modalS, {
        toValue: 0.985,
        duration: 200,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) setShowRules(false);
    });
  };

  const onReset = () => {
    Alert.alert(
      'Reset Progress',
      'Do you really want to clear leaderboard results? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            try {
              const allKeys = Array.from(new Set<string>([...SP_KEYS, ...SP_LAST_KEYS, ...MP_BEST_KEYS, ...MP_LAST_KEYS]));
              await AsyncStorage.multiRemove(allKeys);
            } catch {}
          },
        },
      ],
      { cancelable: true }
    );
  };

  const onShare = async () => {
    try {
      await Share.share({ message: 'Check out Holland Mind Game!' });
    } catch {}
  };

  return (
    <ImageBackground source={BG} style={styles.bg} resizeMode="cover">
      <View style={styles.dim} />

      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.centerWrap}>
          <Animated.View
            style={[
              styles.card,
              {
                width: cardW,
                paddingHorizontal: cardPadH,
                paddingVertical: cardPadV,
                opacity: cardA,
                transform: [{ translateY: cardY }, { scale: cardS }],
              },
            ]}
          >
            <View style={styles.cardHeader}>
              <Text style={[styles.cardTitle, { fontSize: headerFont }]}>App Setup</Text>

              <Pressable onPress={() => navigation.goBack()} style={styles.closeBtn} hitSlop={10}>
                <Image source={ICON_CLOSE} style={[styles.closeIcon, { width: iconSize, height: iconSize }]} />
              </Pressable>
            </View>

            <View style={[styles.row, { height: rowH }]}>
              <Text style={[styles.rowText, { fontSize: rowFont }]}>Vibration</Text>
              <Switch
                value={vibration}
                onValueChange={setVibration}
                trackColor={{ false: 'rgba(255,255,255,0.25)', true: 'rgba(255,255,255,0.38)' }}
                thumbColor={Platform.OS === 'android' ? '#FFFFFF' : undefined}
                ios_backgroundColor="rgba(255,255,255,0.25)"
              />
            </View>

            <View style={styles.divider} />

            <Pressable onPress={openRules} style={[styles.row, { height: rowH }]}>
              <Text style={[styles.rowText, { fontSize: rowFont }]}>Game Rules</Text>
              <Image source={ICON_INFO} style={{ width: iconSize, height: iconSize, tintColor: '#fff', opacity: 0.92 }} />
            </Pressable>

            <View style={styles.divider} />

            <Pressable onPress={onReset} style={[styles.row, { height: rowH }]}>
              <Text style={[styles.rowText, { fontSize: rowFont }]}>Reset Progress</Text>
              <Image source={ICON_RESET} style={{ width: iconSize, height: iconSize, tintColor: '#fff', opacity: 0.92 }} />
            </Pressable>

            <View style={styles.divider} />

            <Pressable onPress={onShare} style={[styles.row, { height: rowH }]}>
              <Text style={[styles.rowText, { fontSize: rowFont }]}>Share App</Text>
              <Image source={ICON_SHARE} style={{ width: iconSize, height: iconSize, tintColor: '#fff', opacity: 0.92 }} />
            </Pressable>
          </Animated.View>
        </View>

        {showRules && (
          <View style={StyleSheet.absoluteFillObject} pointerEvents="auto">
            <Animated.View style={[styles.modalOverlay, { opacity: overlayA }]} pointerEvents="none" />

            <View style={styles.modalCenter} pointerEvents="box-none">
              <Animated.View
                style={[
                  styles.rulesModal,
                  {
                    width: modalW,
                    maxHeight: modalMaxH,
                    opacity: modalA,
                    transform: [{ translateY: modalY }, { scale: modalS }],
                    paddingHorizontal: isTiny ? 16 : 18,
                    paddingVertical: isTiny ? 14 : 16,
                  },
                ]}
              >
                <View style={styles.rulesHeader}>
                  <Text style={[styles.rulesTitle, { fontSize: modalTitle }]}>Game Rules</Text>

                  <Pressable onPress={closeRules} style={styles.rulesClose} hitSlop={10}>
                    <Image source={ICON_CLOSE} style={[styles.closeIcon, { width: iconSize, height: iconSize }]} />
                  </Pressable>
                </View>

                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 6 }}>
                  <Text style={[styles.rulesText, { fontSize: modalText, lineHeight: modalLine }]}>{RULES_TEXT}</Text>
                </ScrollView>
              </Animated.View>
            </View>
          </View>
        )}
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

  centerWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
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
        shadowOpacity: 0.28,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 12 },
      },
      android: { elevation: 7 },
    }),
  },

  cardHeader: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 10,
  },

  cardTitle: {
    color: '#FFFFFF',
    fontWeight: '900',
    textAlign: 'center',
  },

  closeBtn: {
    position: 'absolute',
    right: 0,
    top: -2,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },

  closeIcon: {
    tintColor: '#FFFFFF',
    opacity: 0.92,
  },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 6,
  },

  rowText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },

  divider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.10)',
  },

  modalOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },

  modalCenter: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },

  rulesModal: {
    borderRadius: 16,
    backgroundColor: 'rgba(10, 70, 120, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOpacity: 0.30,
        shadowRadius: 18,
        shadowOffset: { width: 0, height: 14 },
      },
      android: { elevation: 9 },
    }),
  },

  rulesHeader: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 10,
  },

  rulesTitle: {
    color: '#FFFFFF',
    fontWeight: '900',
    textAlign: 'center',
  },

  rulesClose: {
    position: 'absolute',
    right: 0,
    top: -2,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },

  rulesText: {
    color: 'rgba(255,255,255,0.90)',
    textAlign: 'left',
  },
});
