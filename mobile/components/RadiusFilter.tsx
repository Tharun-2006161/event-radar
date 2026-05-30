import React from "react";
import { View, ScrollView, Text, Pressable, StyleSheet } from "react-native";
import type { RadiusOption } from "../types";
import { RADIUS_OPTIONS } from "../types";

interface RadiusFilterProps {
  selected: RadiusOption;
  onSelect: (radius: RadiusOption) => void;
}

export default function RadiusFilter({ selected, onSelect }: RadiusFilterProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {RADIUS_OPTIONS.map((r) => {
        const isActive = r === selected;
        return (
          <Pressable
            key={r}
            onPress={() => onSelect(r)}
            style={[styles.chip, isActive && styles.chipActive]}
          >
            <Text style={[styles.chipText, isActive && styles.chipTextActive]}>
              {r} km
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
    paddingVertical: 8,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#1E1A36",
    borderWidth: 1,
    borderColor: "rgba(131, 71, 255, 0.18)",
  },
  chipActive: {
    backgroundColor: "#8347FF",
    borderColor: "#8347FF",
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
