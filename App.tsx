import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

type Category = 'Work' | 'Family' | 'Social' | 'Self' | 'Other';
type TabKey = 'dashboard' | 'history';

type LieEntry = {
  id: string;
  note: string;
  category: Category;
  impact: number;
  happenedAt: string;
  createdAt: string;
};

const STORAGE_KEY = 'ilie.entries.v2';
const CATEGORY_OPTIONS: Category[] = ['Work', 'Family', 'Social', 'Self', 'Other'];
const IMPACT_OPTIONS = [1, 2, 3, 4, 5] as const;

const DEMO_ENTRIES: LieEntry[] = [
  {
    id: 'demo-1',
    note: 'Said I was five minutes away when I had not left yet.',
    category: 'Social',
    impact: 2,
    happenedAt: '2026-08-29',
    createdAt: '2026-08-29T08:30:00.000Z',
  },
  {
    id: 'demo-2',
    note: 'Told the team the deck was basically done before I had finished the last section.',
    category: 'Work',
    impact: 4,
    happenedAt: '2026-08-27',
    createdAt: '2026-08-27T17:45:00.000Z',
  },
  {
    id: 'demo-3',
    note: 'Pretended I had already read the article in the group chat.',
    category: 'Self',
    impact: 1,
    happenedAt: '2026-08-24',
    createdAt: '2026-08-24T12:15:00.000Z',
  },
];

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

function formatDisplayDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(`${value}T12:00:00`));
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function daysAgo(dateString: string) {
  const eventDate = startOfDay(new Date(`${dateString}T12:00:00`));
  const now = startOfDay(new Date());
  return Math.round((now.getTime() - eventDate.getTime()) / 86_400_000);
}

function sortEntries(entries: LieEntry[]) {
  return [...entries].sort((a, b) => {
    if (a.happenedAt === b.happenedAt) {
      return b.createdAt.localeCompare(a.createdAt);
    }
    return b.happenedAt.localeCompare(a.happenedAt);
  });
}

function buildWeeklyBuckets(entries: LieEntry[]) {
  const today = startOfDay(new Date());
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() - (6 - index));
    const iso = date.toISOString().slice(0, 10);
    const total = entries.filter((entry) => entry.happenedAt === iso).length;
    return {
      iso,
      label: date.toLocaleDateString(undefined, { weekday: 'narrow' }),
      total,
    };
  });
}

function validateEntries(value: unknown): LieEntry[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.flatMap((entry) => {
    if (
      typeof entry === 'object' &&
      entry !== null &&
      typeof entry.id === 'string' &&
      typeof entry.note === 'string' &&
      typeof entry.category === 'string' &&
      CATEGORY_OPTIONS.includes(entry.category as Category) &&
      typeof entry.impact === 'number' &&
      entry.impact >= 1 &&
      entry.impact <= 5 &&
      typeof entry.happenedAt === 'string' &&
      typeof entry.createdAt === 'string'
    ) {
      return [entry as LieEntry];
    }
    return [];
  });
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0B1120',
  },
  keyboard: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 40,
  },
  heroCard: {
    backgroundColor: '#111827',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: '#1F2937',
    marginBottom: 16,
  },
  eyebrow: {
    color: '#60A5FA',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  title: {
    color: '#F8FAFC',
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 8,
  },
  subtitle: {
    color: '#CBD5E1',
    fontSize: 15,
    lineHeight: 22,
  },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: '#111827',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#1F2937',
    padding: 4,
    marginBottom: 16,
  },
  tabButton: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
  },
  tabButtonActive: {
    backgroundColor: '#2563EB',
  },
  tabButtonText: {
    color: '#CBD5E1',
    fontWeight: '700',
  },
  tabButtonTextActive: {
    color: '#F8FAFC',
  },
  section: {
    marginBottom: 16,
  },
  sectionCard: {
    backgroundColor: '#111827',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: '#1F2937',
  },
  sectionTitle: {
    color: '#F8FAFC',
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 6,
  },
  sectionDescription: {
    color: '#94A3B8',
    lineHeight: 20,
    marginBottom: 16,
  },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -6,
  },
  statCard: {
    backgroundColor: '#0F172A',
    borderRadius: 18,
    padding: 16,
    marginHorizontal: 6,
    marginBottom: 12,
    minHeight: 108,
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  statLabel: {
    color: '#94A3B8',
    fontSize: 13,
  },
  statValue: {
    color: '#F8FAFC',
    fontSize: 26,
    fontWeight: '800',
    marginTop: 4,
  },
  statHint: {
    color: '#60A5FA',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 8,
  },
  fieldLabel: {
    color: '#E2E8F0',
    fontWeight: '700',
    marginBottom: 10,
  },
  input: {
    backgroundColor: '#0F172A',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#1E293B',
    color: '#F8FAFC',
    paddingHorizontal: 16,
    paddingVertical: 14,
    minHeight: 108,
    textAlignVertical: 'top',
    marginBottom: 16,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -4,
    marginBottom: 12,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: '#1E293B',
    marginHorizontal: 4,
    marginBottom: 8,
  },
  chipActive: {
    backgroundColor: '#1D4ED8',
    borderColor: '#3B82F6',
  },
  chipText: {
    color: '#CBD5E1',
    fontWeight: '600',
  },
  chipTextActive: {
    color: '#F8FAFC',
  },
  buttonRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 4,
  },
  primaryButton: {
    backgroundColor: '#2563EB',
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 14,
    marginRight: 10,
    marginBottom: 10,
  },
  secondaryButton: {
    backgroundColor: '#0F172A',
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 10,
  },
  destructiveButton: {
    backgroundColor: '#3F1D2E',
    borderColor: '#7F1D1D',
  },
  buttonText: {
    color: '#F8FAFC',
    fontWeight: '700',
  },
  emptyState: {
    backgroundColor: '#0F172A',
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  emptyTitle: {
    color: '#F8FAFC',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 8,
  },
  emptyText: {
    color: '#94A3B8',
    lineHeight: 20,
    marginBottom: 16,
  },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    minHeight: 150,
  },
  chartColumn: {
    flex: 1,
    alignItems: 'center',
    marginHorizontal: 4,
  },
  chartTrack: {
    width: '100%',
    height: 112,
    borderRadius: 16,
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: '#1E293B',
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  chartBar: {
    width: '100%',
    borderRadius: 16,
    backgroundColor: '#60A5FA',
    minHeight: 6,
  },
  chartValue: {
    color: '#F8FAFC',
    fontWeight: '700',
    marginBottom: 8,
  },
  chartLabel: {
    color: '#94A3B8',
    marginTop: 8,
    fontSize: 12,
  },
  entryCard: {
    backgroundColor: '#0F172A',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 12,
  },
  entryMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    marginBottom: 10,
  },
  entryCategory: {
    color: '#60A5FA',
    fontWeight: '700',
    marginRight: 12,
    marginBottom: 4,
  },
  entryDate: {
    color: '#94A3B8',
    marginRight: 12,
    marginBottom: 4,
  },
  entryImpact: {
    color: '#FBBF24',
    fontWeight: '600',
    marginBottom: 4,
  },
  entryText: {
    color: '#E2E8F0',
    lineHeight: 21,
  },
  footerText: {
    color: '#64748B',
    lineHeight: 20,
    marginTop: 6,
  },
  centeredLoader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default function App() {
  const { width } = useWindowDimensions();
  const [entries, setEntries] = useState<LieEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>('dashboard');
  const [note, setNote] = useState('');
  const [category, setCategory] = useState<Category>('Work');
  const [impact, setImpact] = useState<number>(3);

  useEffect(() => {
    void (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as unknown;
          setEntries(sortEntries(validateEntries(parsed)));
        }
      } catch {
        Alert.alert('Storage issue', 'We could not load your previous entries.');
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  const persistEntries = async (nextEntries: LieEntry[]) => {
    const sorted = sortEntries(nextEntries);
    setEntries(sorted);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(sorted));
    } catch {
      Alert.alert('Save failed', 'Your change is visible now, but could not be saved locally.');
    }
  };

  const totalEntries = entries.length;
  const entriesThisWeek = entries.filter((entry) => daysAgo(entry.happenedAt) <= 6).length;
  const averageImpact = totalEntries
    ? (entries.reduce((sum, entry) => sum + entry.impact, 0) / totalEntries).toFixed(1)
    : '0.0';
  const topCategory = useMemo(() => {
    if (!entries.length) {
      return 'None yet';
    }

    const counts = entries.reduce<Record<Category, number>>((accumulator, entry) => {
      accumulator[entry.category] += 1;
      return accumulator;
    }, {
      Work: 0,
      Family: 0,
      Social: 0,
      Self: 0,
      Other: 0,
    });

    return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'None yet';
  }, [entries]);
  const weeklyBuckets = useMemo(() => buildWeeklyBuckets(entries), [entries]);
  const maxBucket = Math.max(1, ...weeklyBuckets.map((bucket) => bucket.total));
  const statCardWidth = width > 700 ? (width - 64) / 2 - 12 : width > 420 ? (width - 64) / 2 - 12 : width - 52;

  const handleAddEntry = async () => {
    const trimmedNote = note.trim();
    if (!trimmedNote) {
      Alert.alert('Add a short note', 'Write what happened so the entry is useful later.');
      return;
    }

    const newEntry: LieEntry = {
      id: `${Date.now()}`,
      note: trimmedNote,
      category,
      impact,
      happenedAt: todayIsoDate(),
      createdAt: new Date().toISOString(),
    };

    await persistEntries([newEntry, ...entries]);
    setNote('');
    setImpact(3);
    setActiveTab('history');
  };

  const handleLoadDemo = async () => {
    await persistEntries(DEMO_ENTRIES);
    setActiveTab('dashboard');
  };

  const handleReset = () => {
    Alert.alert('Clear everything?', 'This removes all entries stored on this device.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear',
        style: 'destructive',
        onPress: () => {
          void persistEntries([]);
        },
      },
    ]);
  };

  if (isLoading) {
    return (
      <SafeAreaProvider>
        <SafeAreaView style={styles.safeArea}>
          <StatusBar style="light" />
          <View style={styles.centeredLoader}>
            <ActivityIndicator size="large" color="#60A5FA" />
          </View>
        </SafeAreaView>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safeArea}>
        <StatusBar style="light" />
        <KeyboardAvoidingView
          style={styles.keyboard}
          behavior={Platform.select({ ios: 'padding', default: undefined })}
        >
          <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.heroCard}>
            <Text style={styles.eyebrow}>rebuilt for 2026</Text>
            <Text style={styles.title}>iLie</Text>
            <Text style={styles.subtitle}>
              A simple private tracker that works offline, saves to your phone, and is ready to run in Expo Go tomorrow.
            </Text>
          </View>

          <View style={styles.tabRow}>
            {([
              ['dashboard', 'Dashboard'],
              ['history', 'History'],
            ] as const).map(([key, label]) => {
              const isActive = activeTab === key;
              return (
                <Pressable
                  key={key}
                  accessibilityRole="button"
                  onPress={() => setActiveTab(key)}
                  style={[styles.tabButton, isActive && styles.tabButtonActive]}
                >
                  <Text style={[styles.tabButtonText, isActive && styles.tabButtonTextActive]}>{label}</Text>
                </Pressable>
              );
            })}
          </View>

          {activeTab === 'dashboard' ? (
            <>
              <View style={styles.section}>
                <View style={styles.sectionCard}>
                  <Text style={styles.sectionTitle}>Your snapshot</Text>
                  <Text style={styles.sectionDescription}>
                    Fast stats and a seven-day trend so you can spot patterns without leaving the app.
                  </Text>
                  <View style={styles.statsRow}>
                    {[
                      ['Total entries', String(totalEntries), 'Saved on this device'],
                      ['This week', String(entriesThisWeek), 'Last 7 days'],
                      ['Top category', topCategory, 'Most common pattern'],
                      ['Average impact', averageImpact, 'Scale of 1 to 5'],
                    ].map(([label, value, hint]) => (
                      <View key={label} style={[styles.statCard, { width: statCardWidth }]}> 
                        <Text style={styles.statLabel}>{label}</Text>
                        <Text style={styles.statValue}>{value}</Text>
                        <Text style={styles.statHint}>{hint}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              </View>

              <View style={styles.section}>
                <View style={styles.sectionCard}>
                  <Text style={styles.sectionTitle}>Log it quickly</Text>
                  <Text style={styles.sectionDescription}>
                    Add a short note, tag the context, and keep the data local to the phone for now.
                  </Text>

                  <Text style={styles.fieldLabel}>What happened?</Text>
                  <TextInput
                    accessibilityLabel="What happened"
                    placeholder="Example: Said I had already sent the email."
                    placeholderTextColor="#64748B"
                    value={note}
                    onChangeText={setNote}
                    multiline
                    style={styles.input}
                  />

                  <Text style={styles.fieldLabel}>Category</Text>
                  <View style={styles.chipsRow}>
                    {CATEGORY_OPTIONS.map((option) => {
                      const isActive = category === option;
                      return (
                        <Pressable
                          key={option}
                          onPress={() => setCategory(option)}
                          style={[styles.chip, isActive && styles.chipActive]}
                        >
                          <Text style={[styles.chipText, isActive && styles.chipTextActive]}>{option}</Text>
                        </Pressable>
                      );
                    })}
                  </View>

                  <Text style={styles.fieldLabel}>Impact</Text>
                  <View style={styles.chipsRow}>
                    {IMPACT_OPTIONS.map((value) => {
                      const isActive = impact === value;
                      return (
                        <Pressable
                          key={value}
                          onPress={() => setImpact(value)}
                          style={[styles.chip, isActive && styles.chipActive]}
                        >
                          <Text style={[styles.chipText, isActive && styles.chipTextActive]}>{value}</Text>
                        </Pressable>
                      );
                    })}
                  </View>

                  <View style={styles.buttonRow}>
                    <Pressable accessibilityRole="button" onPress={() => void handleAddEntry()} style={styles.primaryButton}>
                      <Text style={styles.buttonText}>Save entry</Text>
                    </Pressable>
                    <Pressable accessibilityRole="button" onPress={() => void handleLoadDemo()} style={styles.secondaryButton}>
                      <Text style={styles.buttonText}>Load demo data</Text>
                    </Pressable>
                  </View>
                </View>
              </View>

              <View style={styles.section}>
                <View style={styles.sectionCard}>
                  <Text style={styles.sectionTitle}>Last 7 days</Text>
                  <Text style={styles.sectionDescription}>
                    A lightweight built-in chart so you can test the full flow without extra libraries.
                  </Text>
                  <View style={styles.chartRow}>
                    {weeklyBuckets.map((bucket) => (
                      <View key={bucket.iso} style={styles.chartColumn}>
                        <Text style={styles.chartValue}>{bucket.total}</Text>
                        <View style={styles.chartTrack}>
                          <View
                            style={[
                              styles.chartBar,
                              { height: `${Math.max(6, (bucket.total / maxBucket) * 100)}%` },
                            ]}
                          />
                        </View>
                        <Text style={styles.chartLabel}>{bucket.label}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              </View>
            </>
          ) : (
            <View style={styles.section}>
              <View style={styles.sectionCard}>
                <Text style={styles.sectionTitle}>History</Text>
                <Text style={styles.sectionDescription}>
                  Everything is sorted newest first and stored in AsyncStorage so it is still there next time you open the app.
                </Text>
                {entries.length ? (
                  <>
                    {entries.map((entry) => (
                      <View key={entry.id} style={styles.entryCard}>
                        <View style={styles.entryMetaRow}>
                          <Text style={styles.entryCategory}>{entry.category}</Text>
                          <Text style={styles.entryDate}>{formatDisplayDate(entry.happenedAt)}</Text>
                          <Text style={styles.entryImpact}>Impact {entry.impact}/5</Text>
                        </View>
                        <Text style={styles.entryText}>{entry.note}</Text>
                      </View>
                    ))}
                    <View style={styles.buttonRow}>
                      <Pressable onPress={handleReset} style={[styles.secondaryButton, styles.destructiveButton]}>
                        <Text style={styles.buttonText}>Clear local data</Text>
                      </Pressable>
                    </View>
                  </>
                ) : (
                  <View style={styles.emptyState}>
                    <Text style={styles.emptyTitle}>No entries yet</Text>
                    <Text style={styles.emptyText}>
                      Add your first note from the dashboard or load demo data to try the app on your phone immediately.
                    </Text>
                    <View style={styles.buttonRow}>
                      <Pressable onPress={() => setActiveTab('dashboard')} style={styles.primaryButton}>
                        <Text style={styles.buttonText}>Go to dashboard</Text>
                      </Pressable>
                    </View>
                  </View>
                )}
                <Text style={styles.footerText}>
                  Phone test tip: run `npm install`, then `npx expo start --tunnel`, and scan the QR code with Expo Go.
                </Text>
              </View>
            </View>
          )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
