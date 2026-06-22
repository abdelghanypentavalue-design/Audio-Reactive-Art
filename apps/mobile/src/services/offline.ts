import AsyncStorage from '@react-native-async-storage/async-storage';
import type { OfflineQueueItem } from '@arae/shared';

const QUEUE_KEY = '@arae/offline_queue';
const SESSION_KEY = '@arae/session';

export async function saveSession(eventSlug: string, sessionToken: string, sessionId: string): Promise<void> {
  await AsyncStorage.setItem(SESSION_KEY, JSON.stringify({ eventSlug, sessionToken, sessionId }));
}

export async function getSession(): Promise<{ eventSlug: string; sessionToken: string; sessionId: string } | null> {
  const raw = await AsyncStorage.getItem(SESSION_KEY);
  return raw ? JSON.parse(raw) : null;
}

export async function enqueueOfflineItem(item: Omit<OfflineQueueItem, 'id' | 'createdAt' | 'retryCount'>): Promise<void> {
  const queue = await getOfflineQueue();
  const newItem: OfflineQueueItem = {
    ...item,
    id: `offline_${Date.now()}_${Math.random().toString(36).slice(2)}`,
    createdAt: new Date().toISOString(),
    retryCount: 0,
  };
  queue.push(newItem);
  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
}

export async function getOfflineQueue(): Promise<OfflineQueueItem[]> {
  const raw = await AsyncStorage.getItem(QUEUE_KEY);
  return raw ? JSON.parse(raw) : [];
}

export async function removeFromQueue(id: string): Promise<void> {
  const queue = await getOfflineQueue();
  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue.filter((i) => i.id !== id)));
}

export async function processOfflineQueue(
  processor: (item: OfflineQueueItem) => Promise<boolean>
): Promise<void> {
  const queue = await getOfflineQueue();
  for (const item of queue) {
    try {
      const success = await processor(item);
      if (success) {
        await removeFromQueue(item.id);
      } else {
        item.retryCount += 1;
        await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
      }
    } catch {
      item.retryCount += 1;
    }
  }
}

export function useNetworkStatus() {
  // Simplified - in production use @react-native-community/netinfo
  return { isConnected: typeof navigator !== 'undefined' ? navigator.onLine : true };
}
