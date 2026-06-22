import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import { COLORS, RADIUS } from '../constants/config';
import type { GalleryItem } from '@arae/shared';
import { api } from '../services/api';

interface LiveGalleryProps {
  eventSlug: string;
  columns?: number;
}

export function LiveGallery({ eventSlug, columns: columnsProp }: LiveGalleryProps) {
  const { width } = useWindowDimensions();
  const columns = columnsProp ?? (width > 768 ? 3 : 2);
  const itemWidth = (width - 48 - (columns - 1) * 12) / columns;

  const [items, setItems] = useState<GalleryItem[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);

  const loadGallery = useCallback(async (pageNum: number, append = false) => {
    if (loading) return;
    setLoading(true);
    try {
      const data = await api.getGallery(eventSlug, pageNum);
      setItems((prev) => (append ? [...prev, ...data.items] : data.items));
      setHasMore(data.hasMore);
      setPage(pageNum);
    } catch {
      // silent fail for gallery
    } finally {
      setLoading(false);
    }
  }, [eventSlug, loading]);

  useEffect(() => {
    loadGallery(1);
    const interval = setInterval(() => loadGallery(1), 15000);
    return () => clearInterval(interval);
  }, [eventSlug]);

  const renderItem = ({ item }: { item: GalleryItem }) => (
    <TouchableOpacity style={[styles.item, { width: itemWidth, height: itemWidth }]}>
      <Image
        source={{ uri: item.thumbnail_url || item.media_url }}
        style={styles.image}
        resizeMode="cover"
      />
      {item.type === 'video' && (
        <View style={styles.videoBadge}>
          <Text style={styles.videoBadgeText}>▶</Text>
        </View>
      )}
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={items}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        numColumns={columns}
        columnWrapperStyle={styles.row}
        onEndReached={() => hasMore && !loading && loadGallery(page + 1, true)}
        onEndReachedThreshold={0.5}
        ListFooterComponent={loading ? <ActivityIndicator color={COLORS.primary} /> : null}
        ListEmptyComponent={
          !loading ? (
            <Text style={styles.empty}>Gallery will populate as guests create art</Text>
          ) : null
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, width: '100%' },
  row: { gap: 12, marginBottom: 12 },
  item: {
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  image: { width: '100%', height: '100%' },
  videoBadge: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    backgroundColor: 'rgba(124, 58, 237, 0.75)',
    borderRadius: RADIUS.full,
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  videoBadgeText: { color: COLORS.text, fontSize: 14 },
  empty: {
    color: COLORS.textDim,
    textAlign: 'center',
    padding: 40,
    fontSize: 16,
  },
});
