import React from "react";
import { View, ScrollView, Text, Pressable, StyleSheet } from "react-native";
import { CATEGORY_OPTIONS, type CategoryFilter } from "../types";

interface CategoryFilterBarProps {
  selected: string;
  onSelect: (category: string) => void;
}

const CATEGORY_ICONS: Record<string, string> = {
  All: "🎯",
  Music: "🎵",
  Sports: "⚽",
  "Arts & Theatre": "🎭",
  Film: "🎬",
  Comedy: "😂",
  Family: "👨‍👩‍👧‍👦",
  Other: "✨",
};

export default function CategoryFilterBar({
  selected,
  onSelect,
}: CategoryFilterBarProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {CATEGORY_OPTIONS.map((cat) => {
        const isActive = cat === selected;
        return (
          <Pressable
            key={cat}
            onPress={() => onSelect(cat)}
            style={[styles.chip, isActive && styles.chipActive]}
          >
            <Text style={styles.emoji}>{CATEGORY_ICONS[cat] || "📌"}</Text>
            <Text style={[styles.chipText, isActive && styles.chipTextActive]}>
              {cat}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingBottom: 8,
    gap: 8,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#1E1A36",
    borderWidth: 1,
    borderColor: "rgba(131, 71, 255, 0.18)",
    gap: 5,
  },
  chipActive: {
    backgroundColor: "rgba(131, 71, 255, 0.2)",
    borderColor: "#8347FF",
  },
  emoji: {
    fontSize: 14,
  },
  chipText: {
    color: "#9E96B0",
    fontSize: 13,
    fontWeight: "600",
  },
  chipTextActive: {
    color: "#FFFFFF",
  },
});
