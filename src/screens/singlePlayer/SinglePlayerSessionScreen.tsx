import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ImageBackground,
  Pressable,
  useWindowDimensions,
  Animated,
  Easing,
  Image,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/types';
import {
  CATEGORIES,
  CATEGORY_QUESTION_CARD,
  pickQuestion,
  type CategoryId,
  type Difficulty,
  type Question,
} from '../../data/singlePlayerData';
import { makeKeyboardLetters } from '../../utils/keyboard';
import { vibrateWrong } from '../../utils/haptics';

type Props = NativeStackScreenProps<RootStackParamList, 'SinglePlayerSession'>;

const BG = require('../../assets/background2.png');
const ICON_CLOSE = require('../../assets/icon_close.png');

const BTN_Y = '#F3C41A';
const STORAGE_TICKETS = 'tickets_count_v1';
const STORAGE_SINGLE_LAST_RESULT = 'single_last_result_v1';
const STORAGE_SINGLE_LEADERBOARD = 'sp_leaderboard_v1';

type Phase = 'intro' | 'randomizer' | 'difficulty' | 'question' | 'result' | 'final';

type SessionResult = {
  mode: 'single';
  totalQuestions: number;
  answered: number;
  correct: number;
  wrong: number;
  ticketsEarned: number;
  finishedAt: number;
};

type SingleLbRow = { ts: number; score: number };

async function addTicketsToStorage(add: number) {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_TICKETS);
    const n = raw ? Number(raw) : 0;
    const next = (Number.isFinite(n) ? n : 0) + add;
    await AsyncStorage.setItem(STORAGE_TICKETS, String(next));
  } catch {}
}

async function saveLastResult(result: SessionResult) {
  try {
    await AsyncStorage.setItem(STORAGE_SINGLE_LAST_RESULT, JSON.stringify(result));
  } catch {}
}

async function appendSingleLeaderboard(row: SingleLbRow) {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_SINGLE_LEADERBOARD);
    const list: SingleLbRow[] = raw ? JSON.parse(raw) : [];
    const safe = Array.isArray(list) ? list : [];
    const next = [row, ...safe].slice(0, 200);
    await AsyncStorage.setItem(STORAGE_SINGLE_LEADERBOARD, JSON.stringify(next));
  } catch {}
}


export default function SinglePlayerSessionScreen({ navigation }: Props) {
  const { width: W, height: H } = useWindowDimensions();
  
  const isTiny = H < 700;
  const promptW = Math.min(W - 32, 420);
  const promptFont = isTiny ? 15 : 17;
  
  const cardW = Math.min(210, Math.max(140, W * (isTiny ? 0.52 : 0.56)));
  const cardH = Math.round(cardW / (210 / 289));

  const kbKeySize = Math.floor((Math.min(W, 400) - 60) / 10);
  const kbGap = isTiny ? 6 : 8;

  const TOTAL = 10;

  const [phase, setPhase] = useState<Phase>('intro');
  const [qIndex, setQIndex] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [ticketsEarned, setTicketsEarned] = useState(0);

  const used = useRef(new Set<string>()).current;
  const cards8 = useMemo(() => CATEGORIES.slice(0, 8), []);
  const [category, setCategory] = useState<CategoryId>(cards8[0]?.id ?? 'history');
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [question, setQuestion] = useState<Question | null>(null);

  const [letters, setLetters] = useState<string[]>([]);
  const [input, setInput] = useState<string[]>([]);
  const [confirmed, setConfirmed] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);

  const fadeA = useRef(new Animated.Value(0)).current;
  const fadeY = useRef(new Animated.Value(10)).current;
  const fadeS = useRef(new Animated.Value(0.985)).current;

  const enter = useCallback(() => {
    fadeA.setValue(0);
    fadeY.setValue(10);
    fadeS.setValue(0.985);
    Animated.parallel([
      Animated.timing(fadeA, { toValue: 1, duration: 320, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(fadeY, { toValue: 0, duration: 320, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(fadeS, { toValue: 1, duration: 320, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
  }, [fadeA, fadeY, fadeS]);

  useEffect(() => { enter(); }, [enter, phase, qIndex]);

  const [showExit, setShowExit] = useState(false);
  const overlayA = useRef(new Animated.Value(0)).current;
  const dialogA = useRef(new Animated.Value(0)).current;

  const openExit = useCallback(() => {
    setShowExit(true);
    Animated.parallel([
      Animated.timing(overlayA, { toValue: 1, duration: 160, useNativeDriver: true }),
      Animated.timing(dialogA, { toValue: 1, duration: 220, useNativeDriver: true }),
    ]).start();
  }, [overlayA, dialogA]);

  const closeExit = useCallback(() => {
    Animated.parallel([
      Animated.timing(overlayA, { toValue: 0, duration: 150, useNativeDriver: true }),
      Animated.timing(dialogA, { toValue: 0, duration: 180, useNativeDriver: true }),
    ]).start(({ finished }) => { if (finished) setShowExit(false); });
  }, [overlayA, dialogA]);

  const leaveToPrevious = useCallback(() => {
    closeExit();
    if (navigation.canGoBack()) navigation.goBack();
    else navigation.replace('Menu');
  }, [closeExit, navigation]);

  const slideX = useRef(new Animated.Value(0)).current;
  const [spinning, setSpinning] = useState(false);
  const cardGap = 16;
  const step = cardW + cardGap;
  const tape = useMemo(() => [...cards8, ...cards8, ...cards8], [cards8]);

  const runRandomizer = useCallback(() => {
    setPhase('randomizer');
    setSpinning(true);
    const baseIndex = cards8.length;
    slideX.setValue(-baseIndex * step);
    const extraSpins = cards8.length + Math.floor(Math.random() * cards8.length);
    const stopIndex = baseIndex + extraSpins;
    const chosen = tape[stopIndex % tape.length];
    setCategory(chosen.id);

    Animated.timing(slideX, {
      toValue: -stopIndex * step,
      duration: 1100,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(() => {
      setSpinning(false);
      setTimeout(() => setPhase('difficulty'), 220);
    });
  }, [cards8.length, step, tape, slideX]);

  const makeQuestion = useCallback((cat: CategoryId, diff: Difficulty) => {
    const q = pickQuestion(cat, diff, used);
    if (!q) return null;
    used.add(q.id);
    setLetters(makeKeyboardLetters(q.answer, 19));
    setInput(Array(q.answer.length).fill(''));
    setConfirmed(false);
    setIsCorrect(null);
    setQuestion(q);
    return q;
  }, [used]);

  const onStartFromDifficulty = useCallback(() => {
    if (makeQuestion(category, difficulty)) setPhase('question');
  }, [category, difficulty, makeQuestion]);

  const canConfirm = useMemo(() => input.every(x => x !== '') && !confirmed, [input, confirmed]);

  const onPickLetter = (ch: string) => {
    if (confirmed || phase !== 'question') return;
    const i = input.findIndex(x => x === '');
    if (i === -1) return;
    const next = [...input];
    next[i] = ch;
    setInput(next);
  };

  const onDelete = () => {
    if (confirmed || phase !== 'question') return;
    const last = [...input];
    for (let i = last.length - 1; i >= 0; i--) {
      if (last[i]) { last[i] = ''; break; }
    }
    setInput(last);
  };

  const splitA = useRef(new Animated.Value(0)).current;
  const confettiA = useRef(new Animated.Value(0)).current;

  const onConfirm = useCallback(async () => {
    if (!question || !canConfirm) return;
    setConfirmed(true);
    const ok = input.join('') === question.answer;
    setIsCorrect(ok);
    if (!ok) {
      vibrateWrong(true);
      splitA.setValue(0);
      Animated.timing(splitA, { toValue: 1, duration: 420, useNativeDriver: true }).start();
      setWrongCount(v => v + 1);
    } else {
      confettiA.setValue(0);
      Animated.timing(confettiA, { toValue: 1, duration: 900, useNativeDriver: true }).start();
      setCorrectCount(v => v + 1);
      const add = difficulty === 'easy' ? 1 : difficulty === 'medium' ? 2 : 3;
      setTicketsEarned(v => v + add);
      await addTicketsToStorage(add);
    }
    setPhase('result');
  }, [question, canConfirm, input, difficulty]);

  const finishAndGoToResultScreen = useCallback(async (answered: number, correct: number, wrong: number, tickets: number) => {
    const payload: SessionResult = { 
      mode: 'single', 
      totalQuestions: TOTAL, 
      answered, 
      correct, 
      wrong, 
      ticketsEarned: tickets, 
      finishedAt: Date.now() 
    };

    await saveLastResult(payload);

    await appendSingleLeaderboard({ 
      ts: payload.finishedAt, 
      score: payload.correct 
    });

    navigation.replace('Result' as any, { result: payload } as any);
  }, [navigation]);

  const onNext = useCallback(async () => {
    const answered = qIndex + 1;
    if (answered >= TOTAL) {
      setPhase('final');
      await finishAndGoToResultScreen(answered, correctCount, wrongCount, ticketsEarned);
      return;
    }
    setQIndex(v => v + 1);
    runRandomizer();
  }, [qIndex, runRandomizer, correctCount, wrongCount, ticketsEarned, finishAndGoToResultScreen]);

  const topText = useMemo(() => {
    if (phase === 'intro' || phase === 'randomizer') return 'Tap “Start” to run\ncategory randomizer.';
    if (phase === 'difficulty') return 'Choose the question\ndifficulty.';
    if (phase === 'question') return question?.prompt ?? '';
    if (phase === 'result') return isCorrect ? 'Correct!' : `The answer is wrong.\nCorrect answer is ${question?.answer ?? ''}.`;
    if (phase === 'final') return 'Well done.';
    return '';
  }, [phase, question, isCorrect]);

  return (
    <ImageBackground source={BG} style={styles.bg} resizeMode="cover">
      <View style={styles.dim} />
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
    
        <View style={styles.topBar}>
          <Pressable onPress={openExit} style={styles.topClose} hitSlop={12}>
            <Image source={ICON_CLOSE} style={styles.closeIcon} resizeMode="contain" />
          </Pressable>
        </View>

        <Animated.View style={{ opacity: fadeA, transform: [{ translateY: fadeY }, { scale: fadeS }], alignItems: 'center', paddingHorizontal: 16 }}>
          <View style={[styles.promptCard, { width: promptW, paddingVertical: isTiny ? 10 : 14 }]}>
            <Text style={[styles.promptText, { fontSize: promptFont }]}>{topText}</Text>
            {phase === 'question' && question && (
              <View style={[styles.dotsRow, { marginTop: isTiny ? 6 : 10 }]}>
                {Array.from({ length: question.answer.length }).map((_, i) => (
                  <View key={`dot_${i}`} style={styles.dot} />
                ))}
              </View>
            )}
          </View>
        </Animated.View>

        <ScrollView 
          contentContainerStyle={styles.scrollContent} 
          scrollEnabled={isTiny} 
          bounces={false}
          showsVerticalScrollIndicator={false}
        >
          {phase === 'intro' && (
            <Animated.View style={{ opacity: fadeA, transform: [{ translateY: fadeY }], alignItems: 'center' }}>
              <Image source={CATEGORY_QUESTION_CARD.icon} style={{ width: cardW, height: cardH }} resizeMode="contain" />
            </Animated.View>
          )}

          {phase === 'randomizer' && (
            <View style={[styles.tapeViewport, { width: W, height: cardH + 20 }]}>
              <Animated.View style={{ flexDirection: 'row', alignItems: 'center', transform: [{ translateX: slideX }], paddingLeft: (W - cardW) / 2 }}>
                {tape.map((c, idx) => (
                  <View key={`${c.id}_${idx}`} style={{ marginRight: cardGap, opacity: c.id === category ? 1 : 0.6 }}>
                    <Image source={c.icon} style={{ width: cardW, height: cardH }} resizeMode="contain" />
                  </View>
                ))}
              </Animated.View>
            </View>
          )}

          {phase === 'difficulty' && (
            <Animated.View style={{ opacity: fadeA, alignItems: 'center' }}>
              <Image source={CATEGORIES.find(c => c.id === category)?.icon ?? CATEGORY_QUESTION_CARD.icon} style={{ width: cardW * 0.8, height: cardH * 0.8 }} resizeMode="contain" />
              <View style={{ marginTop: isTiny ? 10 : 20, gap: 10 }}>
                {([
                  { key: 'hard', title: 'Hard', color: '#FF6B6B' },
                  { key: 'medium', title: 'Medium', color: '#FFF2A8' },
                  { key: 'easy', title: 'Easy', color: '#4DFF72' }
                ] as const).map(b => (
                  <Pressable key={b.key} onPress={() => setDifficulty(b.key)} style={[styles.diffBtn, { width: Math.min(180, W * 0.5), backgroundColor: b.color, opacity: difficulty === b.key ? 1 : 0.7 }]}>
                    <Text style={styles.diffText}>{b.title}</Text>
                  </Pressable>
                ))}
              </View>
            </Animated.View>
          )}

          {(phase === 'question' || phase === 'result') && question && (
            <Animated.View style={{ opacity: fadeA, alignItems: 'center', width: '100%' }}>
              <View style={[styles.slotsRow, { marginBottom: isTiny ? 15 : 25 }]}>
                {input.map((ch, i) => {
                  const isWrong = phase === 'result' && !isCorrect;
                  const dir = i < input.length / 2 ? -1 : 1;
                  const dx = splitA.interpolate({ inputRange: [0, 1], outputRange: [0, dir * 15] });
                  return (
                    <Animated.View key={`s_${i}`} style={[
                      styles.slot, 
                      { width: isTiny ? 30 : 36, height: isTiny ? 32 : 38 },
                      phase === 'result' && { backgroundColor: isCorrect ? '#4DFF72' : '#FF3B3B' },
                      isWrong && { transform: [{ translateX: dx }] }
                    ]}>
                      <Text style={[styles.slotText, phase === 'result' && !isCorrect && { color: '#fff' }]}>{ch}</Text>
                    </Animated.View>
                  );
                })}
              </View>

              {phase === 'question' && (
                <View style={[styles.kbWrap, { width: Math.min(W - 20, 380), gap: kbGap }]}>
                  {letters.map((ch, idx) => (
                    <Pressable key={`${ch}_${idx}`} onPress={() => onPickLetter(ch)} style={[styles.kbKey, { width: kbKeySize, height: kbKeySize }]}>
                      <Text style={[styles.kbKeyText, { fontSize: kbKeySize * 0.4 }]}>{ch}</Text>
                    </Pressable>
                  ))}
                  <Pressable onPress={onDelete} style={[styles.kbDel, { width: kbKeySize, height: kbKeySize }]}>
                    <Text style={styles.kbDelText}>×</Text>
                  </Pressable>
                </View>
              )}
              {isCorrect && <ConfettiOverlay anim={confettiA} width={W} height={H} />}
            </Animated.View>
          )}

          {phase === 'final' && (
            <View style={[styles.promptCard, { width: promptW }]}>
              <Text style={styles.finalText}>
                Results:{'\n'}Correct: {correctCount} | Wrong: {wrongCount}{'\n'}Tickets: +{ticketsEarned}
              </Text>
            </View>
          )}
        </ScrollView>

        <View style={[styles.bottom, { paddingBottom: isTiny ? 10 : 20 }]}>
          <Pressable
            onPress={() => {
              if (phase === 'intro') runRandomizer();
              else if (phase === 'randomizer' && !spinning) runRandomizer();
              else if (phase === 'difficulty') onStartFromDifficulty();
              else if (phase === 'question') onConfirm();
              else if (phase === 'result') onNext();
              else if (phase === 'final') navigation.goBack();
            }}
            disabled={phase === 'question' && !canConfirm}
            style={({ pressed }) => [
              styles.btn, 
              { width: Math.min(W - 60, 240), height: isTiny ? 40 : 48 },
              (phase === 'question' && !canConfirm) && { opacity: 0.5 },
              pressed && styles.btnPressed
            ]}
          >
            <Text style={styles.btnText}>
              {phase === 'question' ? 'Confirm' : phase === 'final' ? 'Finish' : 'Continue'}
            </Text>
          </Pressable>
          
          <Pressable onPress={() => navigation.goBack()} style={{ marginTop: 8 }}>
            <Text style={{ color: '#fff', opacity: 0.6, fontWeight: '700' }}>Back</Text>
          </Pressable>
        </View>

        {showExit && (
          <View style={StyleSheet.absoluteFillObject}>
            <Pressable style={styles.exitOverlay} onPress={closeExit}>
              <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#000', opacity: overlayA.interpolate({ inputRange: [0, 1], outputRange: [0, 0.5] }) }]} />
            </Pressable>
            <View style={styles.exitCenter}>
              <Animated.View style={[styles.exitDialog, { width: Math.min(W - 60, 300), opacity: dialogA, transform: [{ scale: dialogA }] }]}>
                <Text style={styles.exitTitle}>Exit Session?</Text>
                <View style={styles.exitRow}>
                  <Pressable onPress={leaveToPrevious} style={[styles.exitBtn, { backgroundColor: '#FF6B6B' }]}><Text style={styles.exitBtnText}>Exit</Text></Pressable>
                  <Pressable onPress={closeExit} style={[styles.exitBtn, { backgroundColor: '#4DFF72' }]}><Text style={styles.exitBtnText}>Stay</Text></Pressable>
                </View>
              </Animated.View>
            </View>
          </View>
        )}
      </SafeAreaView>
    </ImageBackground>
  );
}

function ConfettiOverlay({ anim, width, height }: { anim: Animated.Value; width: number; height: number }) {
  const pieces = useMemo(() => Array.from({ length: 30 }).map((_, i) => ({
    id: i, x: Math.random() * width, delay: Math.random() * 0.2, drift: (Math.random() - 0.5) * 100
  })), [width]);

  return (
    <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
      {pieces.map(p => {
        const t = Animated.subtract(anim, p.delay);
        return (
          <Animated.View key={p.id} style={{
            position: 'absolute', width: 8, height: 10, backgroundColor: BTN_Y,
            opacity: t.interpolate({ inputRange: [0, 0.1, 1], outputRange: [0, 1, 0] }),
            transform: [
              { translateX: t.interpolate({ inputRange: [0, 1], outputRange: [p.x, p.x + p.drift] }) },
              { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [-20, height * 0.6] }) },
              { rotate: t.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }
            ]
          }} />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1 },
  safe: { flex: 1 },
  dim: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.25)' },
  topBar: { height: 44, zIndex: 10 },
  topClose: { position: 'absolute', right: 10, top: 0, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  closeIcon: { width: 20, height: 20, tintColor: '#fff' },
  promptCard: { alignSelf: 'center', borderRadius: 16, backgroundColor: 'rgba(10, 70, 120, 0.85)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)', paddingHorizontal: 16 },
  promptText: { color: '#fff', fontWeight: '900', textAlign: 'center' },
  dotsRow: { flexDirection: 'row', justifyContent: 'center', gap: 5 },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: '#fff', opacity: 0.5 },
  scrollContent: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 10 },
  tapeViewport: { overflow: 'hidden', justifyContent: 'center' },
  diffBtn: { height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  diffText: { color: '#0B0B0B', fontWeight: '900', fontSize: 14 },
  slotsRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, paddingHorizontal: 20 },
  slot: { borderRadius: 8, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  slotText: { color: '#000', fontWeight: '900', fontSize: 16 },
  kbWrap: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  kbKey: { borderRadius: 8, backgroundColor: BTN_Y, alignItems: 'center', justifyContent: 'center' },
  kbKeyText: { color: '#000', fontWeight: '900' },
  kbDel: { borderRadius: 8, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  kbDelText: { fontSize: 22, fontWeight: '700' },
  bottom: { alignItems: 'center' },
  btn: { borderRadius: 24, backgroundColor: BTN_Y, alignItems: 'center', justifyContent: 'center', elevation: 4, shadowColor: '#000', shadowOpacity: 0.3, shadowOffset: { width: 0, height: 4 }, shadowRadius: 5 },
  btnPressed: { transform: [{ scale: 0.97 }], opacity: 0.9 },
  btnText: { color: '#000', fontWeight: '900', fontSize: 16 },
  exitOverlay: { ...StyleSheet.absoluteFillObject },
  exitCenter: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', pointerEvents: 'box-none' },
  exitDialog: { backgroundColor: '#0A4678', borderRadius: 20, padding: 20, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  exitTitle: { color: '#fff', fontWeight: '900', fontSize: 18, marginBottom: 20 },
  exitRow: { flexDirection: 'row', gap: 15 },
  exitBtn: { flex: 1, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  exitBtnText: { fontWeight: '900' },
  finalText: { color: '#fff', textAlign: 'center', fontWeight: '900', lineHeight: 22 }
});