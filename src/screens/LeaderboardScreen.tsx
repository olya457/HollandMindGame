import React, { useCallback, useMemo, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ImageBackground,
  Image,
  Platform,
  ScrollView,
  useWindowDimensions,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useRoute } from '@react-navigation/native';

const BG = require('../assets/background2.png');
const ICON_MEDAL = require('../assets/medal.png');

const BTN_Y = '#F3C41A';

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

const SP_LAST_KEYS = [STORAGE_SINGLE_LAST_RESULT] as const;

const MP_BEST_KEYS = [
  STORAGE_MP_BEST,
  'leaderboard_multi_v1',
  'multiplayer_leaderboard_v1',
  'mp_final_results_v1',
] as const;

const MP_LAST_KEYS = [
  STORAGE_MP_LAST,
  'mp_last_match_v1',
  'mp_last_v1',
] as const;

type Tab = 'single' | 'multi';
type SingleRow = { ts: number; score: number };
type MultiRow = { name: string; score: number };
type SingleLast = {
  mode: 'single';
  totalQuestions: number;
  answered: number;
  correct: number;
  wrong: number;
  ticketsEarned: number;
  finishedAt: number;
};

function pad2(n: number) {
  return String(n).padStart(2, '0');
}

function formatDate(ts: number) {
  const d = new Date(ts);
  return `${pad2(d.getDate())}.${pad2(d.getMonth() + 1)}.${d.getFullYear()}; ${pad2(d.getHours())}:${pad2(
    d.getMinutes()
  )}`;
}

async function readFirstExistingJSON(keys: readonly string[]) {
  for (const k of keys) {
    try {
      const raw = await AsyncStorage.getItem(k);
      if (!raw) continue;
      return JSON.parse(raw);
    } catch {}
  }
  return null;
}

function normalizeSingle(data: any): SingleRow[] {
  if (!Array.isArray(data)) return [];
  const out: SingleRow[] = [];
  for (const it of data) {
    const score = typeof it?.score === 'number' ? it.score : it?.points ?? it?.value ?? null;
    let ts: number | null = typeof it?.ts === 'number' ? it.ts : it?.createdAt ?? it?.date ?? null;
    if (ts === null && typeof it?.date === 'string') {
      const t = Date.parse(it.date);
      ts = Number.isFinite(t) ? t : null;
    }
    if (typeof score === 'number' && typeof ts === 'number') out.push({ ts, score });
  }
  out.sort((a, b) => b.ts - a.ts);
  return out.slice(0, 200);
}

function normalizeMultiBest(data: any): MultiRow[] {
  if (!Array.isArray(data)) return [];
  const out: MultiRow[] = [];
  for (const it of data) {
    const name = typeof it?.name === 'string' ? it.name : null;
    const score = typeof it?.score === 'number' ? it.score : it?.points ?? it?.best ?? null;
    if (name && typeof score === 'number') out.push({ name, score });
  }
  out.sort((a, b) => b.score - a.score);
  return out.slice(0, 200);
}

function normalizeMultiLast(data: any): { ts: number; rounds?: number; players: MultiRow[] } | null {
  if (!data || typeof data !== 'object') return null;
  const ts = typeof data?.ts === 'number' ? data.ts : Date.now();
  const rounds = typeof data?.rounds === 'number' ? data.rounds : undefined;
  if (!Array.isArray(data?.players)) return null;
  const players: MultiRow[] = [];
  for (const it of data.players) {
    const name = typeof it?.name === 'string' ? it.name : null;
    const score = typeof it?.score === 'number' ? it.score : it?.points ?? it?.best ?? null;
    if (name && typeof score === 'number') players.push({ name, score });
  }
  players.sort((a, b) => b.score - a.score);
  return { ts, rounds, players };
}

function Pill({ title, onPress, width }: { title: string; onPress: () => void; width: number }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.menuBtn, { width }, pressed && styles.menuBtnPressed]}>
      <Text style={styles.menuBtnText}>{title}</Text>
    </Pressable>
  );
}

export default function LeaderboardScreen({ navigation }: any) {
  const { width: W, height: H } = useWindowDimensions();
  const isTiny = H < 690;

  const tabW = Math.min(W - 32, 420);
  const panelW = Math.min(W - 32, 420);
  const menuBtnW = Math.min(W - 72, 210);

  const route = useRoute<any>();

  const [tab, setTab] = useState<Tab>('single');
  const [single, setSingle] = useState<SingleRow[]>([]);
  const [singleLast, setSingleLast] = useState<SingleLast | null>(null);
  const [multiBest, setMultiBest] = useState<MultiRow[]>([]);
  const [multiLast, setMultiLast] = useState<{ ts: number; rounds?: number; players: MultiRow[] } | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const spRaw = await readFirstExistingJSON(SP_KEYS);
      const spLastRaw = await readFirstExistingJSON(SP_LAST_KEYS);
      const mpBestRaw = await readFirstExistingJSON(MP_BEST_KEYS);
      const mpLastRaw = await readFirstExistingJSON(MP_LAST_KEYS);

      setSingle(normalizeSingle(spRaw));
      setSingleLast(
        spLastRaw && typeof spLastRaw === 'object' && typeof spLastRaw.finishedAt === 'number'
          ? (spLastRaw as SingleLast)
          : null
      );

      setMultiBest(normalizeMultiBest(mpBestRaw));
      setMultiLast(normalizeMultiLast(mpLastRaw));
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  useEffect(() => {
    if (!route?.params?.askReset) return;

    navigation.setParams({ askReset: undefined });

    Alert.alert(
      'Clear results?',
      'Are you sure you want to clear all leaderboard results? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            try {
              const allKeys = Array.from(new Set([...SP_KEYS, ...SP_LAST_KEYS, ...MP_BEST_KEYS, ...MP_LAST_KEYS]));
              await AsyncStorage.multiRemove(allKeys);
            } catch {
            } finally {
              load();
            }
          },
        },
      ]
    );
  }, [route?.params?.askReset, navigation, load]);

  const empty = useMemo(() => {
    if (tab === 'single') return single.length === 0 && !singleLast;
    const bestEmpty = multiBest.length === 0;
    const lastEmpty = !multiLast || multiLast.players.length === 0;
    return bestEmpty && lastEmpty;
  }, [tab, single.length, singleLast, multiBest.length, multiLast]);

  const headerTitle = tab === 'single' ? 'Leaderboard' : 'Final Results';

  return (
    <ImageBackground source={BG} style={styles.bg} resizeMode="cover">
      <View style={styles.dim} />

      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={[styles.tabsRow, { width: tabW }]}>
          <Pressable
            onPress={() => setTab('single')}
            style={[styles.tabBtn, tab === 'single' ? styles.tabActive : styles.tabInactive, { flex: 1 }]}
          >
            <Text style={[styles.tabText, tab === 'single' ? styles.tabTextActive : styles.tabTextInactive]}>
              Single Player
            </Text>
          </Pressable>

          <View style={{ width: 10 }} />

          <Pressable
            onPress={() => setTab('multi')}
            style={[styles.tabBtn, tab === 'multi' ? styles.tabActive : styles.tabInactive, { flex: 1 }]}
          >
            <Text style={[styles.tabText, tab === 'multi' ? styles.tabTextActive : styles.tabTextInactive]}>
              Multiplayer
            </Text>
          </Pressable>
        </View>

        <View style={[styles.panel, { width: panelW }]}>
          <Text style={styles.panelTitle}>{headerTitle}</Text>
          <View style={{ height: 12 }} />

          {loading ? (
            <Text style={styles.emptyText}>Loading…</Text>
          ) : empty ? (
            <View style={styles.emptyWrap}>
              <Text style={styles.emptyText}>
                The leaderboard is empty for now.{'\n'}Complete a game to add your first result.
              </Text>
              <View style={{ height: 18 }} />
              <Image
                source={ICON_MEDAL}
                style={{ width: isTiny ? 120 : 150, height: isTiny ? 120 : 150, tintColor: '#fff', opacity: 0.95 }}
                resizeMode="contain"
              />
            </View>
          ) : (
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 10 }}>
              {tab === 'single' ? (
                <View style={{ paddingHorizontal: 6 }}>
                  {!!singleLast && (
                    <View style={styles.section}>
                      <Text style={styles.sectionTitle}>Last Session</Text>
                      <Text style={styles.sectionSub}>{formatDate(singleLast.finishedAt)}</Text>
                      <View style={{ height: 10 }} />
                      <View style={styles.row}>
                        <Text style={styles.rowLeft}>Correct</Text>
                        <Text style={styles.rowRight}>{singleLast.correct}</Text>
                      </View>
                      <View style={styles.row}>
                        <Text style={styles.rowLeft}>Wrong</Text>
                        <Text style={styles.rowRight}>{singleLast.wrong}</Text>
                      </View>
                      <View style={styles.row}>
                        <Text style={styles.rowLeft}>Tickets</Text>
                        <Text style={styles.rowRight}>+{singleLast.ticketsEarned}</Text>
                      </View>
                      <View style={styles.row}>
                        <Text style={styles.rowLeft}>Answered</Text>
                        <Text style={styles.rowRight}>
                          {singleLast.answered}/{singleLast.totalQuestions}
                        </Text>
                      </View>
                    </View>
                  )}

                  {!!single.length && (
                    <View style={styles.section}>
                      <Text style={styles.sectionTitle}>History</Text>
                      <View style={{ height: 10 }} />
                      {single.map((r, idx) => (
                        <View key={`${r.ts}_${idx}`} style={styles.row}>
                          <Text style={styles.rowLeft}>{formatDate(r.ts)}</Text>
                          <Text style={styles.rowRight}>{r.score}</Text>
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              ) : (
                <View style={{ paddingHorizontal: 6 }}>
                  {!!multiLast?.players?.length && (
                    <View style={styles.section}>
                      <Text style={styles.sectionTitle}>
                        Last Match{typeof multiLast.rounds === 'number' ? ` • ${multiLast.rounds} rounds` : ''}
                      </Text>
                      <Text style={styles.sectionSub}>{formatDate(multiLast.ts)}</Text>
                      <View style={{ height: 10 }} />
                      {multiLast.players.map((r, idx) => (
                        <View key={`last_${r.name}_${idx}`} style={styles.row}>
                          <Text style={styles.rowLeft}>{r.name}</Text>
                          <Text style={styles.rowRight}>{r.score}</Text>
                        </View>
                      ))}
                    </View>
                  )}

                  {!!multiBest.length && (
                    <View style={styles.section}>
                      <Text style={styles.sectionTitle}>Best Results</Text>
                      <View style={{ height: 10 }} />
                      {multiBest.map((r, idx) => (
                        <View key={`best_${r.name}_${idx}`} style={styles.row}>
                          <Text style={styles.rowLeft}>{r.name}</Text>
                          <Text style={styles.rowRight}>{r.score}</Text>
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              )}
            </ScrollView>
          )}
        </View>

        <View style={styles.bottom}>
          <Pill title="Menu" onPress={() => navigation.replace('Menu')} width={menuBtnW} />
        </View>
      </SafeAreaView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1 },
  safe: { flex: 1 },
  dim: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.22)' },
  tabsRow: { 
    alignSelf: 'center', 
    marginTop: Platform.OS === 'android' ? 28 : 18, 
    flexDirection: 'row' 
  },
  tabBtn: { height: 44, borderRadius: 10, justifyContent: 'center', alignItems: 'center', borderWidth: 1 },
  tabActive: { backgroundColor: 'rgba(10, 70, 120, 0.90)', borderColor: 'rgba(255,255,255,0.12)' },
  tabInactive: { backgroundColor: 'rgba(10, 70, 120, 0.45)', borderColor: 'rgba(255,255,255,0.08)' },
  tabText: { fontWeight: '900', fontSize: 14 },
  tabTextActive: { color: '#FFFFFF' },
  tabTextInactive: { color: 'rgba(255,255,255,0.45)' },
  panel: {
    alignSelf: 'center',
    marginTop: 16,
    flex: 1,
    borderRadius: 16,
    backgroundColor: 'rgba(10, 70, 120, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    padding: 16,
    marginBottom: Platform.OS === 'android' ? 40 : 0,
  },
  panelTitle: { color: '#fff', fontSize: 18, fontWeight: '900', textAlign: 'center' },
  section: {
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    padding: 12,
    marginBottom: 12,
  },
  sectionTitle: { color: '#fff', fontWeight: '900', fontSize: 16, textAlign: 'center' },
  sectionSub: { color: 'rgba(255,255,255,0.75)', fontWeight: '800', fontSize: 12, textAlign: 'center', marginTop: 4 },
  row: { paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowLeft: { color: '#fff', fontWeight: '900', fontSize: 16 },
  rowRight: { color: '#fff', fontWeight: '900', fontSize: 16 },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
  emptyText: { color: 'rgba(255,255,255,0.85)', textAlign: 'center', fontWeight: '800', fontSize: 14, lineHeight: 20 },
  bottom: { 
    alignItems: 'center', 
    paddingBottom: Platform.OS === 'android' ? 34 : 14, 
    paddingTop: 10 
  },
  menuBtn: {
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
  menuBtnPressed: { opacity: 0.92, transform: [{ scale: 0.985 }] },
  menuBtnText: { color: '#0B0B0B', fontWeight: '900', fontSize: 14 },
});