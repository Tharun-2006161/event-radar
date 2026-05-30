import React, { useMemo, useCallback } from "react";
import { View, Text, StyleSheet, ActivityIndicator, SafeAreaView, Platform } from "react-native";
import { FlashList } from "@shopify/flash-list";
import { useStore } from "../../store/useStore";
import { useForYouFeed } from "../../hooks/useForYouFeed";
import EventCard from "../../components/EventCard";
import LoadingSkeleton from "../../components/LoadingSkeleton";
import EmptyState from "../../components/EmptyState";
import ErrorState from "../../components/ErrorState";
import type { EventItem } from "../../types";

export default function ForYouScreen() {
  const userId = useStore((s) => s.userId);
  const query = useForYouFeed({ userId });

  const events = useMemo(() => {
    if (!query.data?.pages) return [];
    return query.data.pages.flatMap((page) => page.events);
  }, [query.data]);

  const categoryScores = query.data?.pages[0]?.categoryScores || [];

  const handleLoadMore = useCallback(() => {
    if (query.hasNextPage && !query.isFetchingNextPage) query.fetchNextPage();
  }, [query]);

  const renderItem = useCallback(
    ({ item }: { item: EventItem }) => <EventCard event={item} />,
    []
  );

  const renderHeader = () => (
    <View style={styles.sectionHeader}>
      {categoryScores.length > 0 && (
        <View style={styles.interestsBox}>
          <Text style={styles.interestsTitle}>Your Interests</Text>
          <View style={styles.chips}>
            {categoryScores.slice(0, 5).map((cs) => (
              <View key={cs.category} style={styles.chip}>
                <Text style={styles.chipLabel}>{cs.category}</Text>
                <View style={styles.scoreBadge}>
                  <Text style={styles.scoreText}>{cs.score.toFixed(1)}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      )}
      <Text style={styles.sectionTitle}>Recommended for You</Text>
    </View>
  );

  const renderFooter = () =>
    query.isFetchingNextPage ? (
      <View style={styles.footer}><ActivityIndicator color="#8347FF" /></View>
    ) : null;

  const renderEmpty = () => {
    if (query.isLoading) return <LoadingSkeleton count={4} />;
    if (query.isError) return <ErrorState message={query.error?.message} onRetry={() => query.refetch()} />;
    return <EmptyState icon="sparkles-outline" title="Start Exploring!" message="Browse events in Nearby tab to get personalized picks." />;
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>For You</Text>
        <Text style={styles.headerSub}>Personalized event picks</Text>
      </View>
      <FlashList
        data={events}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        estimatedItemSize={280}
        ListHeaderComponent={renderHeader}
        ListFooterComponent={renderFooter}
        ListEmptyComponent={renderEmpty}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.5}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        testID="event-feed-list"
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0F0D23" },
  header: { paddingHorizontal: 16, paddingTop: Platform.OS === "android" ? 48 : 12, paddingBottom: 4 },
  headerTitle: { color: "#FFF", fontSize: 28, fontWeight: "800", letterSpacing: -0.5 },
  headerSub: { color: "#776C90", fontSize: 13, marginTop: 2 },
  sectionHeader: { paddingTop: 12 },
  interestsBox: { paddingHorizontal: 16, paddingVertical: 12, marginHorizontal: 16, marginBottom: 12, backgroundColor: "rgba(131,71,255,0.06)", borderRadius: 16, borderWidth: 1, borderColor: "rgba(131,71,255,0.12)" },
  interestsTitle: { color: "#B794FF", fontSize: 12, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 10 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { flexDirection: "row", alignItems: "center", backgroundColor: "rgba(131,71,255,0.15)", paddingLeft: 12, paddingRight: 4, paddingVertical: 5, borderRadius: 20, gap: 6 },
  chipLabel: { color: "#FFF", fontSize: 12, fontWeight: "600" },
  scoreBadge: { backgroundColor: "#8347FF", paddingHorizontal: 7, paddingVertical: 2, borderRadius: 10 },
  scoreText: { color: "#FFF", fontSize: 10, fontWeight: "700" },
  sectionTitle: { color: "#FFF", fontSize: 18, fontWeight: "700", paddingHorizontal: 16, paddingBottom: 8 },
  footer: { paddingVertical: 20, alignItems: "center" },
  listContent: { paddingBottom: 20 },
});
