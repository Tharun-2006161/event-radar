import React, { useEffect } from "react";
import { View, Text, Image, ScrollView, Pressable, StyleSheet, SafeAreaView, Platform, ActivityIndicator } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useEventDetails } from "../../hooks/useEventDetails";
import { useDwellTracker, useSignals } from "../../hooks/useSignals";
import { useStore } from "../../store/useStore";
import ErrorState from "../../components/ErrorState";

function formatFullDate(dateString: string): string {
  try {
    const d = new Date(dateString);
    return d.toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" });
  } catch { return dateString; }
}

function getCategoryColor(cat: string): string {
  const m: Record<string, string> = { Music: "#8347FF", Sports: "#FF6B6B", "Arts & Theatre": "#4ECDC4", Film: "#FFB347", Comedy: "#45B7D1", Family: "#95E879" };
  return m[cat] || "#B794FF";
}

export default function EventDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data, isLoading, isError, error, refetch } = useEventDetails(id!);
  const { trackSave, trackUnsave } = useSignals();
  const savedEventIds = useStore((s) => s.savedEventIds);
  const event = data?.event;
  const isSaved = event ? savedEventIds.has(event.id) : false;

  // Dwell time tracking — fires after 5 seconds
  const { startTracking, stopTracking } = useDwellTracker(id!, event?.category, 5);

  useEffect(() => {
    if (event) startTracking();
    return () => stopTracking();
  }, [event]);

  const handleSave = () => {
    if (!event) return;
    if (isSaved) trackUnsave(event.id, event.category);
    else trackSave(event.id, event.category);
  };

  if (isLoading) return (
    <SafeAreaView style={styles.container}>
      <View style={styles.loadingContainer}><ActivityIndicator size="large" color="#8347FF" /></View>
    </SafeAreaView>
  );

  if (isError || !event) return (
    <SafeAreaView style={styles.container}>
      <View style={styles.backRow}><Pressable onPress={() => router.back()} style={styles.backBtn}><Ionicons name="arrow-back" size={22} color="#FFF" /></Pressable></View>
      <ErrorState message={error?.message || "Event not found"} onRetry={() => refetch()} />
    </SafeAreaView>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Hero Image */}
        <View style={styles.heroContainer}>
          {event.image ? (
            <Image source={{ uri: event.image }} style={styles.heroImage} resizeMode="cover" />
          ) : (
            <View style={[styles.heroImage, styles.heroPlaceholder]}><Ionicons name="calendar" size={60} color="#594D78" /></View>
          )}
          <View style={styles.heroOverlay} />
          <Pressable onPress={() => router.back()} style={styles.backBtnOverlay}><Ionicons name="arrow-back" size={22} color="#FFF" /></Pressable>
          <Pressable onPress={handleSave} style={styles.saveBtnOverlay}>
            <Ionicons name={isSaved ? "bookmark" : "bookmark-outline"} size={22} color={isSaved ? "#8347FF" : "#FFF"} />
          </Pressable>
        </View>

        {/* Content */}
        <View style={styles.content}>
          <View style={[styles.categoryBadge, { backgroundColor: getCategoryColor(event.category) }]}>
            <Text style={styles.categoryText}>{event.category}</Text>
          </View>

          <Text style={styles.title}>{event.name}</Text>

          {/* Meta Cards */}
          <View style={styles.metaCard}>
            <View style={styles.metaRow}><View style={styles.metaIcon}><Ionicons name="calendar-outline" size={18} color="#8347FF" /></View><View><Text style={styles.metaLabel}>Date & Time</Text><Text style={styles.metaValue}>{formatFullDate(event.eventDate)}</Text></View></View>
            <View style={styles.divider} />
            <View style={styles.metaRow}><View style={styles.metaIcon}><Ionicons name="location-outline" size={18} color="#8347FF" /></View><View><Text style={styles.metaLabel}>Venue</Text><Text style={styles.metaValue}>{event.venue}</Text></View></View>
            {event.location && (
              <><View style={styles.divider} /><View style={styles.metaRow}><View style={styles.metaIcon}><Ionicons name="navigate-outline" size={18} color="#8347FF" /></View><View><Text style={styles.metaLabel}>Coordinates</Text><Text style={styles.metaValue}>{event.location[0].toFixed(4)}, {event.location[1].toFixed(4)}</Text></View></View></>
            )}
          </View>

          {/* Description */}
          <Text style={styles.descriptionTitle}>About This Event</Text>
          <Text style={styles.description}>{event.description}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0F0D23" },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  backRow: { paddingHorizontal: 16, paddingTop: Platform.OS === "android" ? 48 : 12 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: "#1E1A36", justifyContent: "center", alignItems: "center" },
  heroContainer: { position: "relative", width: "100%", height: 300 },
  heroImage: { width: "100%", height: "100%" },
  heroPlaceholder: { backgroundColor: "#2D234E", justifyContent: "center", alignItems: "center" },
  heroOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(15,13,35,0.35)" },
  backBtnOverlay: { position: "absolute", top: Platform.OS === "android" ? 48 : 56, left: 16, width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(15,13,35,0.6)", justifyContent: "center", alignItems: "center" },
  saveBtnOverlay: { position: "absolute", top: Platform.OS === "android" ? 48 : 56, right: 16, width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(15,13,35,0.6)", justifyContent: "center", alignItems: "center" },
  content: { padding: 20, marginTop: -24, borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: "#0F0D23" },
  categoryBadge: { alignSelf: "flex-start", paddingHorizontal: 12, paddingVertical: 5, borderRadius: 8, marginBottom: 12 },
  categoryText: { color: "#FFF", fontSize: 11, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5 },
  title: { color: "#FFF", fontSize: 24, fontWeight: "800", lineHeight: 32, letterSpacing: -0.3, marginBottom: 16 },
  metaCard: { backgroundColor: "#1E1A36", borderRadius: 16, padding: 16, borderWidth: 1, borderColor: "rgba(131,71,255,0.12)", marginBottom: 20 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  metaIcon: { width: 36, height: 36, borderRadius: 10, backgroundColor: "rgba(131,71,255,0.12)", justifyContent: "center", alignItems: "center" },
  metaLabel: { color: "#776C90", fontSize: 11, fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.5 },
  metaValue: { color: "#FFF", fontSize: 14, fontWeight: "600", marginTop: 2 },
  divider: { height: 1, backgroundColor: "rgba(131,71,255,0.08)", marginVertical: 12 },
  descriptionTitle: { color: "#FFF", fontSize: 18, fontWeight: "700", marginBottom: 10 },
  description: { color: "#9E96B0", fontSize: 15, lineHeight: 24 },
});
