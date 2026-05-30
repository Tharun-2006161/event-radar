import React, { useMemo, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  SafeAreaView,
  Platform,
} from "react-native";
import { FlashList } from "@shopify/flash-list";
import { useStore } from "../../store/useStore";
import { useLocation } from "../../hooks/useLocation";
import { useNearbyEvents } from "../../hooks/useNearbyEvents";
import { useSearchEvents } from "../../hooks/useSearchEvents";
import { useDebounce } from "../../hooks/useDebounce";
import EventCard from "../../components/EventCard";
import SearchBar from "../../components/SearchBar";
import RadiusFilter from "../../components/RadiusFilter";
import CategoryFilterBar from "../../components/CategoryFilterBar";
import LoadingSkeleton from "../../components/LoadingSkeleton";
import EmptyState from "../../components/EmptyState";
import ErrorState from "../../components/ErrorState";
import type { EventItem, RadiusOption } from "../../types";

export default function NearbyScreen() {
  const { location, loading: locationLoading, error: locationError, refresh: refreshLocation } =
    useLocation();

  const radius = useStore((s) => s.radius);
  const setRadius = useStore((s) => s.setRadius);
  const searchQuery = useStore((s) => s.searchQuery);
  const setSearchQuery = useStore((s) => s.setSearchQuery);
  const selectedCategory = useStore((s) => s.selectedCategory);
  const setSelectedCategory = useStore((s) => s.setSelectedCategory);

  const debouncedQuery = useDebounce(searchQuery, 400);
  const isSearching = debouncedQuery.trim().length > 0;

  // ─── Queries ────────────────────────────────────────────
  const nearbyQuery = useNearbyEvents({
    lat: location?.latitude,
    lon: location?.longitude,
    radius,
    enabled: !isSearching,
  });

  const searchQueryResult = useSearchEvents({
    query: debouncedQuery,
    category: selectedCategory,
    enabled: isSearching,
  });

  const activeQuery = isSearching ? searchQueryResult : nearbyQuery;

  // ─── Flatten pages ──────────────────────────────────────
  const events = useMemo(() => {
    if (!activeQuery.data?.pages) return [];
    return activeQuery.data.pages.flatMap((page) => page.events);
  }, [activeQuery.data]);

  // ─── Handlers ───────────────────────────────────────────
  const handleLoadMore = useCallback(() => {
    if (activeQuery.hasNextPage && !activeQuery.isFetchingNextPage) {
      activeQuery.fetchNextPage();
    }
  }, [activeQuery]);

  const handleRadiusChange = useCallback(
    (r: RadiusOption) => {
      setRadius(r);
    },
    [setRadius]
  );

  // ─── Render ─────────────────────────────────────────────
  const renderItem = useCallback(
    ({ item }: { item: EventItem }) => <EventCard event={item} />,
    []
  );

  const renderHeader = useCallback(
    () => (
      <View>
        <SearchBar value={searchQuery} onChangeText={setSearchQuery} />
        {isSearching ? (
          <CategoryFilterBar
            selected={selectedCategory}
            onSelect={setSelectedCategory}
          />
        ) : (
          <RadiusFilter selected={radius} onSelect={handleRadiusChange} />
        )}
        {isSearching && events.length > 0 && (
          <Text style={styles.resultCount}>
            {activeQuery.data?.pages[0]?.found || 0} results for "{debouncedQuery}"
          </Text>
        )}
      </View>
    ),
    [
      searchQuery,
      isSearching,
      radius,
      selectedCategory,
      events.length,
      debouncedQuery,
    ]
  );

  const renderFooter = useCallback(() => {
    if (activeQuery.isFetchingNextPage) {
      return (
        <View style={styles.footer}>
          <ActivityIndicator color="#8347FF" size="small" />
        </View>
      );
    }
    return null;
  }, [activeQuery.isFetchingNextPage]);

  const renderEmpty = useCallback(() => {
    if (activeQuery.isLoading || locationLoading) {
      return <LoadingSkeleton count={4} />;
    }
    if (activeQuery.isError) {
      return (
        <ErrorState
          message={activeQuery.error?.message}
          onRetry={() => activeQuery.refetch()}
        />
      );
    }
    if (locationError) {
      return (
        <ErrorState
          message={locationError}
          onRetry={refreshLocation}
        />
      );
    }
    if (isSearching) {
      return (
        <EmptyState
          icon="search-outline"
          title="No results"
          message={`No events found for "${debouncedQuery}". Try a different search.`}
        />
      );
    }
    return (
      <EmptyState
        icon="location-outline"
        title="No nearby events"
        message="Try increasing the radius to discover more events."
      />
    );
  }, [
    activeQuery.isLoading,
    activeQuery.isError,
    locationLoading,
    locationError,
    isSearching,
    debouncedQuery,
  ]);

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Evently</Text>
        <Text style={styles.headerSubtitle}>
          {location
            ? `📍 ${location.latitude.toFixed(2)}, ${location.longitude.toFixed(2)}`
            : "Getting location..."}
        </Text>
      </View>

      {/* Event List */}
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
  container: {
    flex: 1,
    backgroundColor: "#0F0D23",
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: Platform.OS === "android" ? 48 : 12,
    paddingBottom: 4,
  },
  headerTitle: {
    color: "#FFFFFF",
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    color: "#776C90",
    fontSize: 13,
    marginTop: 2,
  },
  resultCount: {
    color: "#776C90",
    fontSize: 13,
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  footer: {
    paddingVertical: 20,
    alignItems: "center",
  },
  listContent: {
    paddingBottom: 20,
  },
});
