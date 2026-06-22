import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { AnimatedBackground } from '../../src/components/AnimatedBackground';
import { Button } from '../../src/components/Button';
import { api } from '../../src/services/api';
import { useAdminStore } from '../../src/stores/session';
import { COLORS, RADIUS, SHADOW } from '../../src/constants/config';
import type { Event, EventAnalyticsSummary } from '@arae/shared';

type Tab = 'events' | 'analytics' | 'moderation' | 'storage';

export default function AdminDashboard() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWide = width > 900;
  const { admin, token, logout } = useAdminStore();

  const [tab, setTab] = useState<Tab>('events');
  const [events, setEvents] = useState<Event[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [analytics, setAnalytics] = useState<EventAnalyticsSummary | null>(null);
  const [blockedWords, setBlockedWords] = useState<Array<{ id: string; word: string }>>([]);
  const [storage, setStorage] = useState<{ used_mb: number } | null>(null);

  useEffect(() => {
    if (!token) {
      router.replace('/admin');
      return;
    }
    api.setAdminToken(token);
    loadEvents();
  }, [token]);

  const loadEvents = async () => {
    try {
      const data = await api.getAdminEvents();
      setEvents(data);
      if (data.length > 0 && !selectedEvent) {
        setSelectedEvent(data[0]);
        loadAnalytics(data[0].id);
      }
    } catch {
      // handle silently
    }
  };

  const loadAnalytics = async (eventId: string) => {
    try {
      const data = await api.getEventAnalytics(eventId);
      setAnalytics(data as EventAnalyticsSummary);
    } catch {
      setAnalytics(null);
    }
  };

  const loadModeration = async () => {
    try {
      const data = await api.getBlockedWords();
      setBlockedWords(data as Array<{ id: string; word: string }>);
    } catch {
      setBlockedWords([]);
    }
  };

  const loadStorage = async () => {
    try {
      const data = await api.getStorageInfo();
      setStorage(data);
    } catch {
      setStorage(null);
    }
  };

  useEffect(() => {
    if (tab === 'moderation') loadModeration();
    if (tab === 'storage') loadStorage();
  }, [tab]);

  const handleLogout = () => {
    api.setAdminToken(null);
    logout();
    router.replace('/admin');
  };

  const StatCard = ({ label, value }: { label: string; value: number | string }) => (
    <View style={styles.statCard}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );

  return (
    <View style={styles.screen}>
      <AnimatedBackground />
      <View style={[styles.layout, isWide && styles.layoutWide]}>
        <View style={styles.sidebar}>
          <Text style={styles.brand}>Shutter Studio</Text>
          <Text style={styles.adminEmail}>{admin?.email}</Text>

          {(['events', 'analytics', 'moderation', 'storage'] as Tab[]).map((t) => (
            <TouchableOpacity
              key={t}
              style={[styles.navItem, tab === t && styles.navActive]}
              onPress={() => setTab(t)}
            >
              <Text style={[styles.navText, tab === t && styles.navTextActive]}>
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}

          <Button title="Logout" onPress={handleLogout} variant="ghost" size="sm" />
        </View>

        <ScrollView style={styles.main} contentContainerStyle={styles.mainContent}>
          {tab === 'events' && (
            <>
              <Text style={styles.pageTitle}>Events</Text>
              {events.map((event) => (
                <TouchableOpacity
                  key={event.id}
                  style={styles.eventCard}
                  onPress={() => {
                    setSelectedEvent(event);
                    loadAnalytics(event.id);
                  }}
                >
                  <Text style={styles.eventName}>{event.name}</Text>
                  <Text style={styles.eventSlug}>/event/{event.slug}</Text>
                  <View style={[styles.statusDot, { backgroundColor: event.is_active ? COLORS.success : COLORS.error }]} />
                </TouchableOpacity>
              ))}
              {events.length === 0 && (
                <Text style={styles.empty}>No events yet. Create one via API or Supabase.</Text>
              )}
            </>
          )}

          {tab === 'analytics' && analytics && (
            <>
              <Text style={styles.pageTitle}>
                Analytics {selectedEvent ? `— ${selectedEvent.name}` : ''}
              </Text>
              <View style={styles.statsGrid}>
                <StatCard label="Sessions" value={analytics.total_sessions} />
                <StatCard label="Images" value={analytics.total_images} />
                <StatCard label="Videos" value={analytics.total_videos} />
                <StatCard label="Downloads" value={analytics.total_downloads} />
                <StatCard label="QR Scans" value={analytics.total_qr_scans} />
                <StatCard label="Avg Session (s)" value={analytics.average_session_time} />
              </View>
            </>
          )}

          {tab === 'moderation' && (
            <>
              <Text style={styles.pageTitle}>Blocked Words</Text>
              {blockedWords.map((w) => (
                <View key={w.id} style={styles.wordRow}>
                  <Text style={styles.wordText}>{w.word}</Text>
                  <TouchableOpacity onPress={() => api.deleteBlockedWord(w.id).then(loadModeration)}>
                    <Text style={styles.deleteText}>Remove</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </>
          )}

          {tab === 'storage' && (
            <>
              <Text style={styles.pageTitle}>Storage Management</Text>
              <StatCard label="Used (MB)" value={storage?.used_mb ?? 0} />
            </>
          )}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  layout: { flex: 1 },
  layoutWide: { flexDirection: 'row' },
  sidebar: {
    backgroundColor: COLORS.surface,
    padding: 24,
    gap: 8,
    minWidth: 220,
    borderRightWidth: 1,
    borderRightColor: COLORS.border,
  },
  brand: {
    fontSize: 26,
    fontWeight: '900',
    color: COLORS.accent,
    marginBottom: 4,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  adminEmail: { fontSize: 12, color: COLORS.textMuted, marginBottom: 24 },
  navItem: { paddingVertical: 12, paddingHorizontal: 16, borderRadius: RADIUS.md },
  navActive: { backgroundColor: COLORS.surfaceLight, borderWidth: 1, borderColor: COLORS.border },
  navText: { color: COLORS.textMuted, fontSize: 15 },
  navTextActive: { color: COLORS.text, fontWeight: '600' },
  main: { flex: 1 },
  mainContent: { padding: 24, gap: 16 },
  pageTitle: { fontSize: 28, fontWeight: '800', color: COLORS.text, marginBottom: 16 },
  eventCard: {
    backgroundColor: COLORS.surface,
    padding: 20,
    borderRadius: RADIUS.md,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW.soft,
  },
  eventName: { flex: 1, fontSize: 18, fontWeight: '600', color: COLORS.text },
  eventSlug: { color: COLORS.textMuted, fontSize: 13 },
  statusDot: { width: 10, height: 10, borderRadius: 5 },
  empty: { color: COLORS.textMuted, fontSize: 16 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  statCard: {
    backgroundColor: COLORS.surface,
    padding: 24,
    borderRadius: RADIUS.md,
    minWidth: 140,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statValue: { fontSize: 32, fontWeight: '800', color: COLORS.primaryLight },
  statLabel: { fontSize: 14, color: COLORS.textMuted, marginTop: 4 },
  wordRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    padding: 16,
    borderRadius: 8,
    marginBottom: 8,
  },
  wordText: { color: COLORS.text, fontSize: 16 },
  deleteText: { color: COLORS.error },
});
