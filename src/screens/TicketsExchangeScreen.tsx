import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ImageBackground,
  Image,
  Pressable,
  useWindowDimensions,
  Platform,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';

const BG = require('../assets/background2.png');
const ICON_TICKET = require('../assets/ticket.png');

const STORAGE_TICKETS = 'tickets_count_v1';
const STORAGE_UNLOCKED_CATEGORIES = 'tx_unlocked_categories_v1';
const STORAGE_UNLOCKED_WALLPAPERS = 'tx_unlocked_wallpapers_v1';

type Tab = 'categories' | 'wallpapers';

type CollectItem = {
  id: string;
  image: any;
  cost: number;
};

async function readStringArray(key: string): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(key);
    const arr = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(arr) ? arr.filter(x => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

async function writeStringArray(key: string, arr: string[]) {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(arr));
  } catch {}
}

async function readNumber(key: string) {
  try {
    const raw = await AsyncStorage.getItem(key);
    const n = raw ? Number(raw) : 0;
    return Number.isFinite(n) ? n : 0;
  } catch {
    return 0;
  }
}

async function writeNumber(key: string, n: number) {
  try {
    await AsyncStorage.setItem(key, String(n));
  } catch {}
}

export default function TicketsExchangeScreen({ navigation }: any) {
  const { width: W, height: H } = useWindowDimensions();
  const isTiny = H < 690;

  const gridW = Math.min(W - 34, 390);
  const gap = 14;
  const cellW = Math.floor((gridW - gap) / 2);
  const cardH = isTiny ? 158 : 172;

  const tabH = 38;
  const tabW = Math.min(W - 34, 360);
  const menuBtnW = Math.min(W - 120, 180);

  const [tab, setTab] = useState<Tab>('categories');
  const [tickets, setTickets] = useState(0);

  const [unlockedCategories, setUnlockedCategories] = useState<string[]>([]);
  const [unlockedWallpapers, setUnlockedWallpapers] = useState<string[]>([]);

  const CATEGORY_ITEMS: CollectItem[] = useMemo(
    () => [
      { id: 'topic_art', image: require('../assets/sp_art.png'), cost: 50 },
      { id: 'topic_royal', image: require('../assets/sp_royal.png'), cost: 50 },
      { id: 'topic_lang', image: require('../assets/sp_language.png'), cost: 50 },
      { id: 'topic_facts', image: require('../assets/sp_funfacts.png'), cost: 50 },
    ],
    []
  );

  const WALLPAPER_ITEMS: CollectItem[] = useMemo(
    () => [
      { id: 'wp_1', image: require('../assets/wallpaper_1.png'), cost: 30 },
      { id: 'wp_2', image: require('../assets/wallpaper_2.png'), cost: 30 },
      { id: 'wp_3', image: require('../assets/wallpaper_3.png'), cost: 30 },
      { id: 'wp_4', image: require('../assets/wallpaper_4.png'), cost: 30 },
    ],
    []
  );

  const loadAll = useCallback(async () => {
    const t = await readNumber(STORAGE_TICKETS);
    setTickets(t);

    const cats = await readStringArray(STORAGE_UNLOCKED_CATEGORIES);
    setUnlockedCategories(cats);

    const wps = await readStringArray(STORAGE_UNLOCKED_WALLPAPERS);
    setUnlockedWallpapers(wps);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadAll();
    }, [loadAll])
  );

  const isUnlockedCategory = (id: string) => unlockedCategories.includes(id);
  const isUnlockedWallpaper = (id: string) => unlockedWallpapers.includes(id);

  const showNotEnoughTickets = useCallback(() => {
    Alert.alert('Not enough tickets', 'Play the game to earn more tickets.');
  }, []);

  const spendTickets = useCallback(async (cost: number) => {
    const cur = await readNumber(STORAGE_TICKETS);
    const next = Math.max(0, cur - cost);
    await writeNumber(STORAGE_TICKETS, next);
    setTickets(next);
  }, []);

  const unlockItem = useCallback(
    async (item: CollectItem, kind: 'category' | 'wallpaper') => {
      const owned = kind === 'category' ? isUnlockedCategory(item.id) : isUnlockedWallpaper(item.id);
      if (owned) return;

      if (tickets < item.cost) {
        showNotEnoughTickets();
        return;
      }

      await spendTickets(item.cost);

      if (kind === 'category') {
        const next = Array.from(new Set([...unlockedCategories, item.id]));
        setUnlockedCategories(next);
        await writeStringArray(STORAGE_UNLOCKED_CATEGORIES, next);
      } else {
        const next = Array.from(new Set([...unlockedWallpapers, item.id]));
        setUnlockedWallpapers(next);
        await writeStringArray(STORAGE_UNLOCKED_WALLPAPERS, next);
      }
    },
    [
      tickets,
      showNotEnoughTickets,
      spendTickets,
      unlockedCategories,
      unlockedWallpapers,
    ]
  );

  const SegmentedTabs = () => {
    const isCats = tab === 'categories';
    const isWps = tab === 'wallpapers';

    return (
      <View style={[styles.tabsWrap, { width: tabW, height: tabH }]}>
        <Pressable
          onPress={() => setTab('categories')}
          style={[styles.tab, isCats ? styles.tabActive : styles.tabInactive, { height: tabH - 2 }]}
        >
          <Text style={[styles.tabText, isCats ? styles.tabTextActive : styles.tabTextInactive]}>
            Categories
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setTab('wallpapers')}
          style={[styles.tab, isWps ? styles.tabActive : styles.tabInactive, { height: tabH - 2 }]}
        >
          <Text style={[styles.tabText, isWps ? styles.tabTextActive : styles.tabTextInactive]}>
            Wallpapers
          </Text>
        </Pressable>
      </View>
    );
  };

  const Pill = ({
    text,
    variant,
    onPress,
    disabled,
  }: {
    text: string;
    variant: 'yellow' | 'green' | 'dark';
    onPress?: () => void;
    disabled?: boolean;
  }) => {
    const bg =
      variant === 'green'
        ? '#4DFF72'
        : variant === 'yellow'
          ? '#F3C41A'
          : 'rgba(0,0,0,0.35)';

    const color = variant === 'dark' ? 'rgba(255,255,255,0.85)' : '#0B0B0B';

    return (
      <Pressable
        onPress={disabled ? undefined : onPress}
        style={[styles.pill, { backgroundColor: bg, opacity: disabled ? 0.7 : 1 }]}
      >
        <Text style={[styles.pillText, { color }]}>{text}</Text>
      </Pressable>
    );
  };

  const CollectionGrid = ({
    items,
    kind,
  }: {
    items: CollectItem[];
    kind: 'category' | 'wallpaper';
  }) => {
    return (
      <View style={[styles.grid, { width: gridW }]}>
        {items.map(item => {
          const owned = kind === 'category' ? isUnlockedCategory(item.id) : isUnlockedWallpaper(item.id);
          const canBuy = tickets >= item.cost;

          return (
            <View key={item.id} style={{ width: cellW }}>
              <View style={[styles.imageCard, { width: cellW, height: cardH }]}>
                <Image
                  source={item.image}
                  resizeMode="contain"
                  style={[
                    styles.imageContainScaled,
                    !owned && styles.lockedImage,
                  ]}
                />
                {!owned && <View style={styles.lockOverlay} pointerEvents="none" />}
              </View>

              <View style={{ height: 10 }} />

              {owned ? (
                <Pill text="Unlocked" variant="green" disabled />
              ) : canBuy ? (
                <Pill
                  text={`Unlock (${item.cost})`}
                  variant="yellow"
                  onPress={() => unlockItem(item, kind)}
                />
              ) : (
                <Pill
                  text={`Unlock (${item.cost})`}
                  variant="dark"
                  onPress={showNotEnoughTickets}
                />
              )}

              <View style={{ height: 12 }} />
            </View>
          );
        })}
      </View>
    );
  };

  return (
    <ImageBackground source={BG} style={styles.bg} resizeMode="cover">
      <View style={styles.dim} />

      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.topTickets}>
          <Image source={ICON_TICKET} style={styles.ticketIcon} resizeMode="contain" />
          <Text style={styles.ticketText}>x {tickets}</Text>
        </View>

        <View style={styles.tabsContainer}>
          <SegmentedTabs />
        </View>

        <View style={styles.content}>
          {tab === 'categories' ? (
            <CollectionGrid items={CATEGORY_ITEMS} kind="category" />
          ) : (
            <CollectionGrid items={WALLPAPER_ITEMS} kind="wallpaper" />
          )}
        </View>

        <View style={styles.bottom}>
          <Pressable
            onPress={() => navigation.replace('Menu')}
            style={({ pressed }) => [styles.menuBtn, { width: menuBtnW }, pressed && styles.menuBtnPressed]}
          >
            <Text style={styles.menuBtnText}>Menu</Text>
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

  topTickets: {
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    marginTop: Platform.OS === 'android' ? 26 : 6,
  },
  ticketIcon: { width: 22, height: 22, marginRight: 8 },
  ticketText: { color: '#fff', fontWeight: '900', fontSize: 16 },

  tabsContainer: {
    alignItems: 'center', 
    marginTop: Platform.OS === 'android' ? 36 : 16
  },
  tabsWrap: {
    borderRadius: 10,
    backgroundColor: 'rgba(10, 70, 120, 0.55)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    padding: 3,
    flexDirection: 'row',
  },
  tab: {
    flex: 1,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabActive: { backgroundColor: 'rgba(10, 70, 120, 0.95)' },
  tabInactive: { backgroundColor: 'transparent' },
  tabText: { fontWeight: '900', fontSize: 13 },
  tabTextActive: { color: '#fff' },
  tabTextInactive: { color: 'rgba(255,255,255,0.45)' },

  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 14,
  },

  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },

  imageCard: {
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    backgroundColor: 'rgba(0,0,0,0.18)',
    padding: 10,
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 10, shadowOffset: { width: 0, height: 6 } },
      android: { elevation: 3 },
    }),
  },

  imageContainScaled: {
    width: '100%',
    height: '100%',
    transform: [{ scale: 0.92 }],
  },

  lockedImage: {
    opacity: 0.45,
  },

  lockOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.12)',
  },

  pill: {
    height: 22,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    alignSelf: 'center',
    minWidth: 110,
  },
  pillText: { fontWeight: '900', fontSize: 11 },

  bottom: {
    alignItems: 'center',
    paddingBottom: Platform.OS === 'android' ? 44 : 14,
  },
  menuBtn: {
    height: 34,
    borderRadius: 999,
    backgroundColor: '#F3C41A',
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOpacity: 0.22, shadowRadius: 12, shadowOffset: { width: 0, height: 8 } },
      android: { elevation: 4 },
    }),
  },
  menuBtnPressed: { opacity: 0.92, transform: [{ scale: 0.985 }] },
  menuBtnText: { color: '#0B0B0B', fontWeight: '900', fontSize: 13 },
});