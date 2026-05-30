import React, { memo } from "react";
import {
  View,
  Text,
  Image,
  Pressable,
  StyleSheet,
  Dimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useStore } from "../store/useStore";
import { useSignals } from "../hooks/useSignals";
import type { EventItem } from "../types";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const CARD_WIDTH = SCREEN_WIDTH - 32;

interface EventCardProps {
  event: EventItem;
}

function formatDate(dateString: string): string {
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return dateString;
  }
}

function formatDistance(meters?: number): string {
  if (!meters) return "";
  if (meters < 1000) return `${Math.round(meters)}m away`;
  return `${(meters / 1000).toFixed(1)}km away`;
}

function getCategoryColor(category: string): string {
  const colors: Record<string, string> = {
    Music: "#8347FF",
    Sports: "#FF6B6B",
    "Arts & Theatre": "#4ECDC4",
    Film: "#FFB347",
    Comedy: "#45B7D1",
    Family: "#95E879",
    Other: "#B794FF",
  };
  return colors[category] || "#B794FF";
}

const EventCard = memo(function EventCard({ event }: EventCardProps) {
  const router = useRouter();
  const { trackClick, trackSave, trackUnsave } = useSignals();
  const savedEventIds = useStore((s) => s.savedEventIds);
  const isSaved = savedEventIds.has(event.id);

  const handlePress = () => {
    trackClick(event.id, event.category);
    router.push(`/event/${event.id}`);
  };

  const handleSave = () => {
    if (isSaved) {
      trackUnsave(event.id, event.category);
    } else {
      trackSave(event.id, event.category);
    }
  };

  return (
    <Pressable
      onPress={handlePress}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      {/* Image */}
      <View style={styles.imageContainer}>
        {event.image ? (
          <Image
            source={{ uri: event.image }}
            style={styles.image}
            resizeMode="cover"
          />
        ) : (
          <View style={[styles.image, styles.imagePlaceholder]}>
            <Ionicons name="calendar" size={40} color="#594D78" />
          </View>
        )}

        {/* Category Badge */}
        <View
          style={[
            styles.categoryBadge,
            { backgroundColor: getCategoryColor(event.category) },
          ]}
        >
          <Text style={styles.categoryText}>{event.category}</Text>
        </View>

        {/* Save Button */}
        <Pressable
          onPress={handleSave}
          style={styles.saveButton}
          hitSlop={12}
        >
          <Ionicons
            name={isSaved ? "bookmark" : "bookmark-outline"}
            size={22}
            color={isSaved ? "#8347FF" : "#FFFFFF"}
          />
        </Pressable>
      </View>

      {/* Content */}
      <View style={styles.content}>
        <Text style={styles.title} numberOfLines={2}>
          {event.name}
        </Text>

        <View style={styles.metaRow}>
          <Ionicons name="location-outline" size={14} color="#9E96B0" />
          <Text style={styles.metaText} numberOfLines={1}>
            {event.venue}
          </Text>
        </View>

        <View style={styles.bottomRow}>
          <View style={styles.metaRow}>
            <Ionicons name="time-outline" size={14} color="#9E96B0" />
            <Text style={styles.metaText}>{formatDate(event.eventDate)}</Text>
          </View>

          {event.geoDistanceMeters !== undefined && (
            <View style={styles.distanceBadge}>
              <Ionicons name="navigate-outline" size={12} color="#8347FF" />
              <Text style={styles.distanceText}>
                {formatDistance(event.geoDistanceMeters)}
              </Text>
            </View>
          )}
        </View>
      </View>
    </Pressable>
  );
});

export default EventCard;

// ─── Styles ─────────────────────────────────────────────────

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#1E1A36",
    borderRadius: 16,
    marginHorizontal: 16,
    marginVertical: 8,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(131, 71, 255, 0.12)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  cardPressed: {
    opacity: 0.92,
    transform: [{ scale: 0.985 }],
  },
  imageContainer: {
    position: "relative",
    width: "100%",
    height: 180,
  },
  image: {
    width: "100%",
    height: "100%",
  },
  imagePlaceholder: {
    backgroundColor: "#2D234E",
    justifyContent: "center",
    alignItems: "center",
  },
  categoryBadge: {
    position: "absolute",
    top: 12,
    left: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  categoryText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  saveButton: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(15, 13, 35, 0.65)",
    justifyContent: "center",
    alignItems: "center",
  },
  content: {
    padding: 14,
    gap: 6,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
    lineHeight: 22,
    letterSpacing: 0.1,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  metaText: {
    color: "#9E96B0",
    fontSize: 13,
    flex: 1,
  },
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 2,
  },
  distanceBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "rgba(131, 71, 255, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  distanceText: {
    color: "#B794FF",
    fontSize: 11,
    fontWeight: "600",
  },
});
