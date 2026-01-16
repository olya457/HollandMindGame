import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  CATEGORIES,
  CATEGORY_QUESTION_CARD,
  pickQuestion,
  type CategoryId,
  type Difficulty,
  type Question,
} from '../data/singlePlayerData';

const BG = require('../assets/background2.png');
const PERSON = require('../assets/onboard6.png');
const ICON_CLOSE = require('../assets/icon_close.png');

const STORAGE_TICKETS = 'tickets_count_v1';
const STORAGE_MP_BEST = 'mp_leaderboard_v1';
const STORAGE_MP_LAST = 'mp_last_results_v1';

const BTN_Y = '#F3C41A';

type RoundCount = 5 | 10 | 15 | 20;

type Phase =
  | 'intro'
  | 'setup'
  | 'names'
  | 'turn_randomizer_not_started'
  | 'turn_randomizer_spinning'
  | 'turn_difficulty'
  | 'turn_question'
  | 'turn_result'
  | 'round_scoreboard'
  | 'final';

type Player = {
  id: string;
  name: string;
  score: number;
};

function clamp(n: number, a: number, b: number) {
  return Math.max(a, Math.min(b, n));
}

function uid() {
  return Math.random().toString(16).slice(2) + Date.now().toString(16);
}

async function getTickets(): Promise<number> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_TICKETS);
    const n = raw ? Number(raw) : 0;
    return Number.isFinite(n) ? n : 0;
  } catch {
    return 0;
  }
}

async function addTickets(add: number) {
  try {
    const cur = await getTickets();
    const next = cur + add;
    await AsyncStorage.setItem(STORAGE_TICKETS, String(next));
  } catch {}
}

async function saveMpLastMatch(players: Player[], rounds: number) {
  try {
    const payload = {
      ts: Date.now(),
      rounds,
      players: players.map(p => ({ name: p.name, score: p.score })),
    };
    await AsyncStorage.setItem(STORAGE_MP_LAST, JSON.stringify(payload));
  } catch {}
}

async function upsertMpBest(players: Player[]) {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_MP_BEST);
    const list: Array<{ name: string; best: number }> = raw ? JSON.parse(raw) : [];

    const map = new Map<string, { name: string; best: number }>();
    for (const row of list) {
      if (row?.name && typeof row?.best === 'number') {
        map.set(row.name.toLowerCase(), { name: row.name, best: row.best });
      }
    }

    for (const p of players) {
      const key = p.name.toLowerCase();
      const prev = map.get(key)?.best ?? 0;
      const next = Math.max(prev, p.score);
      map.set(key, { name: p.name, best: next });
    }

    const merged = Array.from(map.values())
      .sort((a, b) => b.best - a.best)
      .slice(0, 200);

    await AsyncStorage.setItem(STORAGE_MP_BEST, JSON.stringify(merged));
  } catch {}
}

function PillButton({
  title,
  onPress,
  width,
  disabled,
  bg,
}: {
  title: string;
  onPress: () => void;
  width: number;
  disabled?: boolean;
  bg?: string;
}) {
  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      style={({ pressed }) => [
        styles.btnPill,
        { width, backgroundColor: bg ?? BTN_Y, opacity: disabled ? 0.55 : 1 },
        !disabled && pressed && styles.btnPressed,
      ]}
    >
      <Text style={styles.btnPillText}>{title}</Text>
    </Pressable>
  );
}

function EmbeddedKeyboard({
  letters,
  onKey,
  onDelete,
  disabled,
  width,
}: {
  letters: string[];
  onKey: (ch: string) => void;
  onDelete: () => void;
  disabled?: boolean;
  width: number;
}) {
  const boxW = Math.min(width - 40, 350);

  return (
    <View style={[styles.kbContainer, { width: boxW }]}>
      <View style={styles.kbWrapFixed}>
        {letters.map((ch, idx) => (
          <Pressable
            key={`${ch}_${idx}`}
            onPress={disabled ? undefined : () => onKey(ch)}
            style={({ pressed }) => [
              styles.kbKey,
              disabled && { opacity: 0.55 },
              !disabled && pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
            ]}
          >
            <Text style={styles.kbKeyText}>{ch}</Text>
          </Pressable>
        ))}

        <Pressable
          onPress={disabled ? undefined : onDelete}
          style={({ pressed }) => [
            styles.kbDel,
            disabled && { opacity: 0.55 },
            !disabled && pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
          ]}
        >
          <Text style={styles.kbDelText}>×</Text>
        </Pressable>
      </View>
    </View>
  );
}

function NamesKeyboard({
  width,
  disabled,
  onKey,
  onDelete,
  onConfirm,
}: {
  width: number;
  disabled?: boolean;
  onKey: (ch: string) => void;
  onDelete: () => void;
  onConfirm: () => void;
}) {
  const boxW = Math.min(width - 32, 420);
  const pad = 12;
  const gap = 8;
  const cols = 7;
  const keyW = Math.floor((boxW - pad * 2 - gap * (cols - 1)) / cols);
  const keyH = 34;

  const letters = useMemo(() => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''), []);

  return (
    <View style={[styles.namesKbContainer, { width: boxW }]}>
      <View style={[styles.namesKbGrid, { gap }]}>
        {letters.map((ch, idx) => (
          <Pressable
            key={`${ch}_${idx}`}
            onPress={disabled ? undefined : () => onKey(ch)}
            style={({ pressed }) => [
              styles.namesKbKey,
              { width: keyW, height: keyH },
              disabled && { opacity: 0.55 },
              !disabled && pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
            ]}
          >
            <Text style={styles.namesKbKeyText}>{ch}</Text>
          </Pressable>
        ))}

        <Pressable
          onPress={disabled ? undefined : onDelete}
          style={({ pressed }) => [
            styles.namesKbAction,
            { width: keyW * 3 + gap * 2, height: keyH },
            disabled && { opacity: 0.55 },
            !disabled && pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
          ]}
        >
          <Text style={styles.namesKbActionText}>DELETE</Text>
        </Pressable>

        <Pressable
          onPress={disabled ? undefined : onConfirm}
          style={({ pressed }) => [
            styles.namesKbConfirm,
            { width: keyW * 4 + gap * 3, height: keyH },
            disabled && { opacity: 0.55 },
            !disabled && pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
          ]}
        >
          <Text style={styles.namesKbConfirmText}>CONFIRM</Text>
        </Pressable>
      </View>
    </View>
  );
}

export default function PlayWithFriendsScreen({ navigation }: any) {
  const { width: W, height: H } = useWindowDimensions();
  const isTiny = H < 690;

  const cardW = Math.min(W - 32, 420);
  const topTextSize = isTiny ? 16 : 17;

  const catCardW = clamp(Math.round(W * 0.56), 190, 240);
  const catCardH = Math.round(catCardW * (289 / 210));

  const gap = 14;
  const step = catCardW + gap;

  const bottomBtnW = Math.min(W - 72, 210);

  const [phase, setPhase] = useState<Phase>('intro');

  const [rounds, setRounds] = useState<RoundCount>(10);
  const [playersCount, setPlayersCount] = useState<number>(2);

  const initialActive = useMemo(() => {
    const map = new Map<CategoryId, boolean>();
    CATEGORIES.slice(0, 8).forEach((c, idx) => map.set(c.id, idx < 4));
    return map;
  }, []);

  const [activeCats, setActiveCats] = useState<Map<CategoryId, boolean>>(initialActive);

  const [names, setNames] = useState<string[]>(['', '', '', '', '', '']);
  const [nameTouched, setNameTouched] = useState<boolean[]>([false, false, false, false, false, false]);
  const [activeNameIndex, setActiveNameIndex] = useState<number>(0);

  const [players, setPlayers] = useState<Player[]>([]);
  const [roundIndex, setRoundIndex] = useState<number>(0);
  const [turnIndex, setTurnIndex] = useState<number>(0);

  const [category, setCategory] = useState<CategoryId>(CATEGORIES[0].id);
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [question, setQuestion] = useState<Question | null>(null);

  const [letters, setLetters] = useState<string[]>([]);
  const [input, setInput] = useState<string[]>([]);
  const [confirmed, setConfirmed] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);

  const used = useRef(new Set<string>()).current;

  const fadeA = useRef(new Animated.Value(0)).current;
  const fadeY = useRef(new Animated.Value(10)).current;
  const fadeS = useRef(new Animated.Value(0.985)).current;

  const enter = useCallback(() => {
    fadeA.setValue(0);
    fadeY.setValue(10);
    fadeS.setValue(0.985);

    Animated.parallel([
      Animated.timing(fadeA, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(fadeY, { toValue: 0, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(fadeS, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
  }, [fadeA, fadeY, fadeS]);

  useEffect(() => {
    enter();
  }, [enter, phase, roundIndex, turnIndex]);

  const slideX = useRef(new Animated.Value(0)).current;
  const activeCatList = useMemo(() => {
    const list = CATEGORIES.slice(0, 8).filter(c => activeCats.get(c.id));
    return list.length >= 3 ? list : CATEGORIES.slice(0, 8);
  }, [activeCats]);

  const currentPlayer = players[turnIndex];

  const [showExit, setShowExit] = useState(false);
  const overlayA = useRef(new Animated.Value(0)).current;
  const dialogA = useRef(new Animated.Value(0)).current;

  const openExit = useCallback(() => {
    setShowExit(true);
    overlayA.setValue(0);
    dialogA.setValue(0);
    Animated.parallel([
      Animated.timing(overlayA, { toValue: 1, duration: 140, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.timing(dialogA, { toValue: 1, duration: 200, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
  }, [overlayA, dialogA]);

  const closeExit = useCallback(() => {
    Animated.parallel([
      Animated.timing(overlayA, { toValue: 0, duration: 130, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      Animated.timing(dialogA, { toValue: 0, duration: 160, easing: Easing.in(Easing.cubic), useNativeDriver: true }),
    ]).start(({ finished }) => finished && setShowExit(false));
  }, [overlayA, dialogA]);

  const confirmExit = useCallback(() => {
    setShowExit(false);
    requestAnimationFrame(() => {
      if (navigation.canGoBack?.()) navigation.goBack();
      else navigation.replace('Menu');
    });
  }, [navigation]);

  const topPrompt = useMemo(() => {
    if (phase === 'intro')
      return 'Play together on one device and take turns answering questions.\nEach round brings a new challenge and a shared experience.';
    if (phase === 'setup') return 'Game Setup';
    if (phase === 'names')
      return 'Use unique player names and make sure they match the real players for accurate leaderboard results.';
    if (phase === 'turn_randomizer_not_started' || phase === 'turn_randomizer_spinning') {
      return `${currentPlayer?.name ?? 'Player'}\nTap “Start” to run\ncategory randomizer.`;
    }
    if (phase === 'turn_difficulty') return `${currentPlayer?.name ?? 'Player'}\nChoose the question\ndifficulty.`;
    if (phase === 'turn_question') return question?.prompt ?? '';
    if (phase === 'turn_result') {
      if (isCorrect) {
        const pts = difficulty === 'easy' ? 1 : difficulty === 'medium' ? 2 : 3;
        return `Well Done!\nEarned: ${pts} points`;
      }
      return `The answer is wrong.\nCorrect answer is ${question?.answer ?? ''}`;
    }
    if (phase === 'round_scoreboard') return 'Current Results';
    if (phase === 'final') return 'Final Results';
    return '';
  }, [phase, currentPlayer?.name, question?.prompt, question?.answer, isCorrect, difficulty]);

  const activeCount = useMemo(() => {
    let n = 0;
    activeCats.forEach(v => v && (n += 1));
    return n;
  }, [activeCats]);

  const canContinueNames = useMemo(() => {
    const list = names.slice(0, playersCount).map(s => s.trim());
    if (list.some(s => s.length === 0)) return false;
    const low = list.map(s => s.toLowerCase());
    const set = new Set(low);
    if (set.size !== low.length) return false;
    return true;
  }, [names, playersCount]);

  const dupes = useMemo(() => {
    const list = names.slice(0, playersCount).map(s => s.trim().toLowerCase());
    const counts = new Map<string, number>();
    list.forEach(x => counts.set(x, (counts.get(x) ?? 0) + 1));
    return new Set(Array.from(counts.entries()).filter(([, c]) => c > 1).map(([k]) => k));
  }, [names, playersCount]);

  const nameHasError = useCallback(
    (i: number) => {
      if (i >= playersCount) return false;
      const v = names[i].trim();
      if (!nameTouched[i]) return false;
      if (!v) return true;
      if (dupes.has(v.toLowerCase())) return true;
      return false;
    },
    [names, playersCount, nameTouched, dupes]
  );

  const onIntroBegin = () => setPhase('setup');
  const onSetupNext = () => setPhase('names');

  const toggleCategory = (id: CategoryId) => {
    setActiveCats(prev => {
      const next = new Map(prev);
      const cur = !!next.get(id);
      if (cur && activeCount <= 3) return next;
      next.set(id, !cur);
      return next;
    });
  };

  const startGame = () => {
    const list = names
      .slice(0, playersCount)
      .map(s => s.trim())
      .map(nm => ({ id: uid(), name: nm, score: 0 }));

    setPlayers(list);
    setRoundIndex(0);
    setTurnIndex(0);

    used.clear();
    setQuestion(null);
    setConfirmed(false);
    setIsCorrect(null);

    setPhase('turn_randomizer_not_started');
  };

  const runRandomizer = () => {
    setPhase('turn_randomizer_spinning');

    slideX.setValue(0);

    const pool = activeCatList;
    const target = pool[Math.floor(Math.random() * pool.length)];
    setCategory(target.id);

    const base = pool.length;
    const targetIndex = pool.findIndex(c => c.id === target.id);
    const actualStop = base * 2 + targetIndex;
    const toValue = -actualStop * step;

    Animated.timing(slideX, {
      toValue,
      duration: 1050,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(() => {
      setPhase('turn_difficulty');
    });
  };

  const makeKeyboardLetters = (answer: string, count: number) => {
    const ALPH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const need = Math.max(count, answer.length);
    const arr = answer.split('');
    while (arr.length < need) {
      arr.push(ALPH[Math.floor(Math.random() * ALPH.length)]);
    }
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr.slice(0, need);
  };

  const prepareQuestion = (cat: CategoryId, diff: Difficulty) => {
    const q = pickQuestion(cat, diff, used);
    if (!q) return null;

    used.add(q.id);
    setQuestion(q);
    setLetters(makeKeyboardLetters(q.answer, 19));
    setInput(Array(q.answer.length).fill(''));
    setConfirmed(false);
    setIsCorrect(null);
    return q;
  };

  const onStartFromDifficulty = () => {
    const q = prepareQuestion(category, difficulty);
    if (!q) return;
    setPhase('turn_question');
  };

  const canConfirm = useMemo(() => input.every(x => x !== '') && !confirmed, [input, confirmed]);

  const onPickLetter = (ch: string) => {
    if (phase !== 'turn_question' || confirmed) return;
    const i = input.findIndex(x => x === '');
    if (i === -1) return;
    const next = [...input];
    next[i] = ch;
    setInput(next);
  };

  const onDelete = () => {
    if (phase !== 'turn_question' || confirmed) return;
    const last = [...input];
    for (let i = last.length - 1; i >= 0; i--) {
      if (last[i]) {
        last[i] = '';
        break;
      }
    }
    setInput(last);
  };

  const splitA = useRef(new Animated.Value(0)).current;
  const runWrongSplit = () => {
    splitA.setValue(0);
    Animated.timing(splitA, {
      toValue: 1,
      duration: 360,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  };

  const onConfirmAnswer = async () => {
    if (!question || !canConfirm) return;

    setConfirmed(true);

    const typed = input.join('');
    const ok = typed === question.answer;
    setIsCorrect(ok);

    if (!ok) {
      runWrongSplit();
      setPhase('turn_result');
      return;
    }

    const add = difficulty === 'easy' ? 1 : difficulty === 'medium' ? 2 : 3;

    setPlayers(prev => prev.map((p, idx) => (idx === turnIndex ? { ...p, score: p.score + add } : p)));
    await addTickets(add);

    setPhase('turn_result');
  };

  const goNextTurnOrRound = () => {
    const nextTurn = turnIndex + 1;

    if (nextTurn < playersCount) {
      setTurnIndex(nextTurn);
      setQuestion(null);
      setConfirmed(false);
      setIsCorrect(null);
      setPhase('turn_randomizer_not_started');
      return;
    }

    setPhase('round_scoreboard');
  };

  const goNextRoundOrFinal = async () => {
    const nextRound = roundIndex + 1;

    if (nextRound < rounds) {
      setRoundIndex(nextRound);
      setTurnIndex(0);
      setQuestion(null);
      setConfirmed(false);
      setIsCorrect(null);
      setPhase('turn_randomizer_not_started');
      return;
    }

    setPhase('final');
    await saveMpLastMatch(players, rounds);
    await upsertMpBest(players);
  };

  const diffButtons = [
    { key: 'hard' as const, title: 'Hard', color: '#FF6B6B' },
    { key: 'medium' as const, title: 'Medium', color: '#FFF2A8' },
    { key: 'easy' as const, title: 'Easy', color: '#4DFF72' },
  ];

  const renderTopCard = () => (
    <Animated.View
      style={{
        opacity: fadeA,
        transform: [{ translateY: fadeY }, { scale: fadeS }],
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingTop: isTiny ? 10 : 14,
      }}
    >
      <View style={[styles.promptCard, { width: cardW }]}>
        <Text style={[styles.promptText, { fontSize: topTextSize }]}>{topPrompt}</Text>
      </View>
    </Animated.View>
  );

  const renderIntro = () => {
    const imgH = isTiny ? Math.min(340, H * 0.48) : Math.min(420, H * 0.54);
    return (
      <View style={styles.contentCenter}>
        <Animated.View style={{ opacity: fadeA, transform: [{ translateY: fadeY }] }}>
          <Image source={PERSON} style={{ width: Math.min(W * 0.86, 520), height: imgH }} resizeMode="contain" />
        </Animated.View>
      </View>
    );
  };

  const renderSetup = () => {
    const setupW = Math.min(W - 32, 420);
    const rowH = isTiny ? 36 : 38;

    const setPlayersSafe = (n: number) => setPlayersCount(clamp(n, 2, 6));
    const setRoundsSafe = (r: RoundCount) => setRounds(r);

    return (
      <View style={styles.contentCenter}>
        <View style={[styles.setupCard, { width: setupW }]}>
          <Text style={styles.setupTitle}>Game Setup</Text>

          <View style={{ height: 10 }} />

          <Text style={styles.setupLabel}>How many Players?</Text>
          <View style={[styles.setupRow, { height: rowH }]}>
            <Pressable onPress={() => setPlayersSafe(playersCount - 1)} style={styles.circleBtn}>
              <Text style={styles.circleBtnText}>‹</Text>
            </Pressable>
            <Text style={styles.setupValue}>{playersCount}</Text>
            <Pressable onPress={() => setPlayersSafe(playersCount + 1)} style={styles.circleBtn}>
              <Text style={styles.circleBtnText}>›</Text>
            </Pressable>
          </View>

          <View style={{ height: 14 }} />

          <Text style={styles.setupLabel}>Rounds:</Text>
          <View style={styles.roundsRow}>
            {[5, 10, 15, 20].map(v => (
              <Pressable
                key={v}
                onPress={() => setRoundsSafe(v as RoundCount)}
                style={[styles.roundPill, { backgroundColor: rounds === v ? BTN_Y : 'rgba(255,255,255,0.12)' }]}
              >
                <Text style={[styles.roundPillText, { color: rounds === v ? '#0B0B0B' : '#fff' }]}>{v}</Text>
              </Pressable>
            ))}
          </View>

          <View style={{ height: 14 }} />

          <Text style={styles.setupLabel}>Categories</Text>
          <Text style={styles.setupSub}>3 minimum</Text>

          <View style={styles.catsGrid}>
            {CATEGORIES.slice(0, 8).map(c => {
              const on = !!activeCats.get(c.id);
              const disabledOff = on && activeCount <= 3;
              return (
                <Pressable key={c.id} onPress={() => toggleCategory(c.id)} style={styles.catToggleRow} hitSlop={6}>
                  <View
                    style={[
                      styles.checkBox,
                      on && { backgroundColor: '#4DFF72', borderColor: 'rgba(255,255,255,0.35)' },
                      disabledOff && { opacity: 0.65 },
                    ]}
                  >
                    {on && <Text style={styles.checkMark}>✓</Text>}
                  </View>
                  <Text style={styles.catToggleText}>{c.title}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    );
  };

  const onNameKey = (ch: string) => {
    if (phase !== 'names') return;
    const idx = clamp(activeNameIndex, 0, playersCount - 1);
    setNames(prev => {
      const next = [...prev];
      const cur = (next[idx] ?? '').toString();
      if (cur.length >= 14) return next;
      next[idx] = cur + ch;
      return next;
    });
  };

  const onNameDelete = () => {
    if (phase !== 'names') return;
    const idx = clamp(activeNameIndex, 0, playersCount - 1);
    setNames(prev => {
      const next = [...prev];
      const cur = (next[idx] ?? '').toString();
      next[idx] = cur.slice(0, Math.max(0, cur.length - 1));
      return next;
    });
  };

  const onNameConfirm = () => {
    if (phase !== 'names') return;
    const idx = clamp(activeNameIndex, 0, playersCount - 1);

    setNameTouched(prev => {
      const next = [...prev];
      next[idx] = true;
      return next;
    });

    if (idx < playersCount - 1) {
      setActiveNameIndex(idx + 1);
      return;
    }

    if (canContinueNames) startGame();
  };

  const renderNames = () => {
    const formW = Math.min(W - 32, 420);
    const fieldH = isTiny ? 30 : 34;

    return (
      <ScrollView
        style={{ flex: 1, width: '100%' }}
        contentContainerStyle={{ paddingTop: 10, paddingBottom: 18, alignItems: 'center' }}
      >
        <View style={[styles.namesCard, { width: formW }]}>
          <Text style={styles.namesTitle}>Players Names</Text>

          <View style={{ height: 10 }} />

          {Array.from({ length: playersCount }).map((_, idx) => {
            const err = nameHasError(idx);
            const isActive = idx === activeNameIndex;
            return (
              <View key={idx} style={styles.nameRow}>
                <Text style={styles.nameLabel}>Player {idx + 1}</Text>

                <Pressable
                  onPress={() => setActiveNameIndex(idx)}
                  style={[
                    styles.nameFieldFake,
                    { height: fieldH },
                    isActive && { borderColor: 'rgba(255,255,255,0.45)', backgroundColor: 'rgba(255,255,255,0.11)' },
                    err && { borderColor: '#FF6B6B', backgroundColor: 'rgba(255,107,107,0.12)' },
                  ]}
                >
                  <Text
                    style={[styles.nameFieldText, !names[idx]?.trim() && { color: 'rgba(255,255,255,0.35)' }]}
                    numberOfLines={1}
                  >
                    {names[idx]?.length ? names[idx] : 'Name'}
                  </Text>
                </Pressable>
              </View>
            );
          })}

          <View style={{ height: isTiny ? 12 : 14 }} />

          <NamesKeyboard width={W} onKey={onNameKey} onDelete={onNameDelete} onConfirm={onNameConfirm} />
        </View>
      </ScrollView>
    );
  };

  const renderTurnRandomizerNotStarted = () => (
    <View style={styles.contentCenter}>
      <Animated.View style={{ opacity: fadeA, transform: [{ translateY: fadeY }], alignItems: 'center' }}>
        <Image source={CATEGORY_QUESTION_CARD.icon} style={{ width: catCardW, height: catCardH }} resizeMode="contain" />
      </Animated.View>
    </View>
  );

  const renderTurnRandomizerSpinning = () => {
    const pool = activeCatList;
    const repeated = [...pool, ...pool, ...pool, ...pool];
    const currentCategory = CATEGORIES.find(c => c.id === category);

    return (
      <View style={styles.contentCenter}>
        <View style={{ height: catCardH + 10, justifyContent: 'center' }}>
          <Animated.View
            style={{
              flexDirection: 'row',
              gap,
              transform: [{ translateX: slideX }],
              paddingLeft: (W - catCardW) / 2,
            }}
          >
            {repeated.map((c, idx) => (
              <Image key={`${c.id}_${idx}`} source={c.icon} style={{ width: catCardW, height: catCardH }} resizeMode="contain" />
            ))}
          </Animated.View>

          <View style={styles.centerOverlay} pointerEvents="none">
            {!!currentCategory?.icon && (
              <Image source={currentCategory.icon} style={{ width: catCardW, height: catCardH }} resizeMode="contain" />
            )}
          </View>
        </View>
      </View>
    );
  };

  const renderDifficulty = () => {
    const currentCategory = CATEGORIES.find(c => c.id === category);

    return (
      <View style={styles.contentCenter}>
        <Animated.View style={{ opacity: fadeA, transform: [{ translateY: fadeY }], alignItems: 'center' }}>
          {!!currentCategory?.icon && (
            <Image source={currentCategory.icon} style={{ width: catCardW, height: catCardH, marginBottom: 14 }} resizeMode="contain" />
          )}

          <View style={{ marginTop: 2, gap: 10 }}>
            {diffButtons.map(b => {
              const selected = difficulty === b.key;
              return (
                <Pressable
                  key={b.key}
                  onPress={() => setDifficulty(b.key)}
                  style={[styles.diffBtn, { backgroundColor: b.color, opacity: selected ? 1 : 0.92 }]}
                >
                  <Text style={styles.diffText}>{b.title}</Text>
                </Pressable>
              );
            })}
          </View>
        </Animated.View>
      </View>
    );
  };

  const renderQuestion = () => {
    if (!question) return null;

    const slotW = clamp(Math.floor((W - 56) / Math.max(question.answer.length, 6)), 32, 40);
    const slotH = isTiny ? 32 : 34;

    return (
      <View style={styles.contentCenter}>
        <Animated.View style={{ opacity: fadeA, transform: [{ translateY: fadeY }], alignItems: 'center' }}>
          <View style={[styles.slotsRow, { marginBottom: isTiny ? 10 : 14 }]}>
            {input.map((ch, i) => (
              <View key={`slot_${i}`} style={[styles.slot, { width: slotW, height: slotH }]}>
                <Text style={styles.slotText}>{ch}</Text>
              </View>
            ))}
          </View>

          <EmbeddedKeyboard letters={letters} onKey={onPickLetter} onDelete={onDelete} disabled={confirmed} width={W} />
        </Animated.View>
      </View>
    );
  };

  const renderResult = () => {
    if (!question) return null;

    const ok = isCorrect === true;
    const slotW = clamp(Math.floor((W - 56) / Math.max(question.answer.length, 6)), 32, 40);
    const slotH = isTiny ? 32 : 34;

    return (
      <View style={styles.contentCenter}>
        <Animated.View style={{ opacity: fadeA, transform: [{ translateY: fadeY }], alignItems: 'center' }}>
          <View style={[styles.slotsRow, { marginBottom: isTiny ? 10 : 14 }]}>
            {input.map((ch, i) => {
              const bg = ok ? '#4DFF72' : '#FF3B3B';
              const tx = ok ? '#0B0B0B' : '#FFFFFF';

              const dir = i < input.length / 2 ? -1 : 1;
              const dx = splitA.interpolate({ inputRange: [0, 1], outputRange: [0, dir * 22] });

              return (
                <Animated.View
                  key={`res_${i}`}
                  style={[
                    styles.slot,
                    { width: slotW, height: slotH, backgroundColor: bg },
                    !ok && { transform: [{ translateX: dx }] },
                  ]}
                >
                  <Text style={[styles.slotText, { color: tx }]}>{ch}</Text>
                </Animated.View>
              );
            })}
          </View>

          <EmbeddedKeyboard letters={letters} onKey={() => {}} onDelete={() => {}} disabled width={W} />
        </Animated.View>
      </View>
    );
  };

  const renderScoreboard = (title: string) => {
    const boxW = Math.min(W - 44, 340);
    const sorted = [...players].sort((a, b) => b.score - a.score);

    return (
      <View style={styles.contentCenter}>
        <View style={[styles.scoreBox, { width: boxW }]}>
          <Text style={styles.scoreTitle}>{title}</Text>

          <View style={{ height: 10 }} />

          {sorted.map(p => (
            <View key={p.id} style={styles.scoreRow}>
              <Text style={styles.scoreName}>{p.name}</Text>
              <Text style={styles.scoreVal}>{p.score}</Text>
            </View>
          ))}
        </View>
      </View>
    );
  };

  const renderBottom = () => {
    if (phase === 'intro') {
      return (
        <View style={styles.bottom}>
          <PillButton title="Begin" onPress={onIntroBegin} width={bottomBtnW} />
          <PillButton title="Menu" onPress={() => navigation.replace('Menu')} width={bottomBtnW} />
        </View>
      );
    }

    if (phase === 'setup') {
      return (
        <View style={styles.bottom}>
          <PillButton title="Next" onPress={onSetupNext} width={bottomBtnW} />
          <PillButton title="Menu" onPress={() => navigation.replace('Menu')} width={bottomBtnW} />
        </View>
      );
    }

    if (phase === 'names') {
      return (
        <View style={styles.bottom}>
          <PillButton title="Continue" onPress={startGame} width={bottomBtnW} disabled={!canContinueNames} />
          <PillButton title="Menu" onPress={() => navigation.replace('Menu')} width={bottomBtnW} />
        </View>
      );
    }

    if (phase === 'turn_randomizer_not_started') {
      return (
        <View style={styles.bottom}>
          <PillButton title="Start" onPress={runRandomizer} width={bottomBtnW} />
          <PillButton title="Menu" onPress={openExit} width={bottomBtnW} />
        </View>
      );
    }

    if (phase === 'turn_randomizer_spinning') {
      return (
        <View style={styles.bottom}>
          <PillButton title="Start" onPress={() => {}} width={bottomBtnW} disabled />
          <PillButton title="Menu" onPress={openExit} width={bottomBtnW} />
        </View>
      );
    }

    if (phase === 'turn_difficulty') {
      return (
        <View style={styles.bottom}>
          <PillButton title="Start" onPress={onStartFromDifficulty} width={bottomBtnW} />
          <PillButton title="Menu" onPress={openExit} width={bottomBtnW} />
        </View>
      );
    }

    if (phase === 'turn_question') {
      return (
        <View style={styles.bottom}>
          <PillButton title="Confirm" onPress={onConfirmAnswer} width={bottomBtnW} disabled={!canConfirm} />
          <PillButton title="Menu" onPress={openExit} width={bottomBtnW} />
        </View>
      );
    }

    if (phase === 'turn_result') {
      return (
        <View style={styles.bottom}>
          <PillButton title="Next" onPress={goNextTurnOrRound} width={bottomBtnW} />
          <PillButton title="Menu" onPress={openExit} width={bottomBtnW} />
        </View>
      );
    }

    if (phase === 'round_scoreboard') {
      return (
        <View style={styles.bottom}>
          <PillButton title="Next" onPress={goNextRoundOrFinal} width={bottomBtnW} />
          <PillButton title="Menu" onPress={openExit} width={bottomBtnW} />
        </View>
      );
    }

    if (phase === 'final') {
      return (
        <View style={styles.bottom}>
          <PillButton
            title="Play Again"
            onPress={() => {
              used.clear();
              setPlayers([]);
              setRoundIndex(0);
              setTurnIndex(0);
              setQuestion(null);
              setConfirmed(false);
              setIsCorrect(null);
              setActiveNameIndex(0);
              setPhase('intro');
            }}
            width={bottomBtnW}
          />
          <PillButton title="Menu" onPress={() => navigation.replace('Menu')} width={bottomBtnW} />
        </View>
      );
    }

    return null;
  };

  const showClose = phase !== 'intro';

  return (
    <ImageBackground source={BG} style={styles.bg} resizeMode="cover">
      <View style={styles.dim} />

      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.topBar}>
          {showClose && (
            <Pressable onPress={openExit} style={styles.topClose} hitSlop={14}>
              <Image source={ICON_CLOSE} style={styles.closeIcon} />
            </Pressable>
          )}
        </View>

        {renderTopCard()}

        <View style={styles.content}>
          {phase === 'intro' && renderIntro()}
          {phase === 'setup' && renderSetup()}
          {phase === 'names' && renderNames()}

          {phase === 'turn_randomizer_not_started' && renderTurnRandomizerNotStarted()}
          {phase === 'turn_randomizer_spinning' && renderTurnRandomizerSpinning()}

          {phase === 'turn_difficulty' && renderDifficulty()}
          {phase === 'turn_question' && renderQuestion()}
          {phase === 'turn_result' && renderResult()}

          {phase === 'round_scoreboard' && renderScoreboard('Current Results')}
          {phase === 'final' && renderScoreboard('Final Results')}
        </View>

        <View style={{ paddingBottom: (isTiny ? 10 : 14) + (Platform.OS === 'android' ? 20 : 0) }}>
          {renderBottom()}
        </View>

        {showExit && (
          <View style={StyleSheet.absoluteFillObject} pointerEvents="box-none">
            <Pressable style={StyleSheet.absoluteFillObject} onPress={closeExit}>
              <Animated.View style={[styles.exitOverlay, { opacity: overlayA }]} />
            </Pressable>

            <View style={styles.exitCenter} pointerEvents="box-none">
              <Animated.View
                pointerEvents="auto"
                style={[
                  styles.exitDialog,
                  {
                    width: Math.min(W - 52, 340),
                    opacity: dialogA,
                    transform: [{ scale: dialogA.interpolate({ inputRange: [0, 1], outputRange: [0.985, 1] }) }],
                  },
                ]}
              >
                <Text style={styles.exitTitle}>Interrupt the Session?</Text>
                <Text style={styles.exitSub}>Are you sure?</Text>

                <View style={styles.exitRow}>
                  <Pressable onPress={confirmExit} style={[styles.exitBtn, { backgroundColor: '#FF6B6B' }]}>
                    <Text style={styles.exitBtnText}>Confirm</Text>
                  </Pressable>
                  <Pressable onPress={closeExit} style={[styles.exitBtn, { backgroundColor: '#4DFF72' }]}>
                    <Text style={styles.exitBtnText}>Cancel</Text>
                  </Pressable>
                </View>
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
  dim: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.22)' },

  topBar: { height: 44, justifyContent: 'center' },
  topClose: {
    position: 'absolute',
    right: 14,
    top: 6,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeIcon: { width: 18, height: 18, tintColor: '#fff', opacity: 0.92 },

  promptCard: {
    borderRadius: 14,
    backgroundColor: 'rgba(10, 70, 120, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  promptText: { color: '#fff', fontWeight: '800', textAlign: 'center', lineHeight: 22 },

  namesHint: {
    marginTop: 10,
    color: 'rgba(255,255,255,0.85)',
    textAlign: 'center',
    paddingHorizontal: 20,
    fontWeight: '700',
  },

  content: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  contentCenter: { alignItems: 'center', justifyContent: 'center' },

  setupCard: {
    borderRadius: 16,
    backgroundColor: 'rgba(10, 70, 120, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    padding: 16,
  },
  setupTitle: { color: '#fff', fontWeight: '900', fontSize: 16, textAlign: 'center' },
  setupLabel: { color: '#fff', fontWeight: '800', marginTop: 4, textAlign: 'center' },
  setupSub: {
    color: 'rgba(255,255,255,0.75)',
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 6,
  },

  setupRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14, marginTop: 8 },
  circleBtn: {
    width: 26,
    height: 26,
    borderRadius: 99,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleBtnText: { color: '#fff', fontWeight: '900', fontSize: 18, marginTop: -2 },
  setupValue: { color: '#fff', fontWeight: '900', fontSize: 16, minWidth: 20, textAlign: 'center' },

  roundsRow: { flexDirection: 'row', justifyContent: 'center', gap: 10, marginTop: 8 },
  roundPill: { width: 44, height: 26, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  roundPillText: { fontWeight: '900' },

  catsGrid: { marginTop: 8, flexDirection: 'row', flexWrap: 'wrap' },
  catToggleRow: { width: '50%', flexDirection: 'row', alignItems: 'center', paddingVertical: 6, gap: 8 },
  checkBox: {
    width: 14,
    height: 14,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.5)',
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkMark: { color: '#0B0B0B', fontWeight: '900', fontSize: 11, marginTop: -1 },
  catToggleText: { color: '#fff', fontWeight: '800', fontSize: 12 },

  namesCard: {
    borderRadius: 16,
    backgroundColor: 'rgba(10, 70, 120, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    padding: 16,
  },
  namesTitle: { color: '#fff', fontWeight: '900', fontSize: 16, textAlign: 'center' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 },
  nameLabel: { color: '#fff', fontWeight: '800', width: 70 },

  nameFieldFake: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: 10,
    justifyContent: 'center',
  },
  nameFieldText: { color: '#fff', fontWeight: '800' },

  namesKbContainer: {
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    padding: 12,
    alignSelf: 'center',
  },
  namesKbGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  namesKbKey: {
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  namesKbKeyText: { color: '#fff', fontWeight: '900', fontSize: 13 },
  namesKbAction: {
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  namesKbActionText: { color: '#0B0B0B', fontWeight: '900', fontSize: 12 },
  namesKbConfirm: {
    borderRadius: 10,
    backgroundColor: BTN_Y,
    alignItems: 'center',
    justifyContent: 'center',
  },
  namesKbConfirmText: { color: '#0B0B0B', fontWeight: '900', fontSize: 12 },

  centerOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },

  diffBtn: { width: 160, height: 34, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  diffText: { color: '#0B0B0B', fontWeight: '900', fontSize: 13 },

  slotsRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  slot: { borderRadius: 8, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  slotText: { color: '#0B0B0B', fontWeight: '900', fontSize: 14 },

  kbContainer: {
    borderRadius: 14,
    backgroundColor: 'rgba(10, 70, 120, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    padding: 12,
  },
  kbWrapFixed: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' },
  kbKey: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: BTN_Y,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kbKeyText: { color: '#0B0B0B', fontWeight: '900', fontSize: 13 },
  kbDel: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  kbDelText: { color: '#0B0B0B', fontWeight: '900', fontSize: 18, marginTop: -2 },

  scoreBox: {
    borderRadius: 16,
    backgroundColor: 'rgba(10, 70, 120, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    padding: 14,
  },
  scoreTitle: { color: '#fff', fontWeight: '900', fontSize: 16, textAlign: 'center' },
  scoreRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  scoreName: { color: '#fff', fontWeight: '800' },
  scoreVal: { color: '#fff', fontWeight: '900' },

  bottom: { alignItems: 'center', gap: 10, marginTop: 8 },
  btnPill: {
    height: 42,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 10, shadowOffset: { width: 0, height: 6 } },
      android: { elevation: 4 },
    }),
  },
  btnPressed: { opacity: 0.92, transform: [{ scale: 0.985 }] },
  btnPillText: { color: '#0B0B0B', fontWeight: '900', fontSize: 14 },

  exitOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.45)' },
  exitCenter: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  exitDialog: {
    borderRadius: 16,
    backgroundColor: 'rgba(10, 70, 120, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    padding: 16,
  },
  exitTitle: { color: '#fff', fontWeight: '900', textAlign: 'center', fontSize: 18 },
  exitSub: {
    color: 'rgba(255,255,255,0.85)',
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 12,
    fontWeight: '700',
  },
  exitRow: { flexDirection: 'row', justifyContent: 'center', gap: 12 },
  exitBtn: { width: 120, height: 32, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  exitBtnText: { color: '#0B0B0B', fontWeight: '900', fontSize: 13 },
});
