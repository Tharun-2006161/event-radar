import React from "react";
import { View, StyleSheet, Dimensions } from "react-native";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

interface LoadingSkeletonProps {
  count?: number;
}

function SkeletonCard() {
  return (
    <View style={styles.card}>
      <View style={styles.imageSkeleton} />
      <View style={styles.content}>
        <View style={[styles.line, { width: "80%" }]} />
        <View style={[styles.line, { width: "60%", height: 12 }]} />
        <View style={styles.bottomRow}>
          <View style={[styles.line, { width: "40%", height: 12 }]} />
          <View style={[styles.line, { width: "20%", height: 12 }]} />
        </View>
      </View>
    </View>
  );
}

export default function LoadingSkeleton({ count = 3 }: LoadingSkeletonProps) {
  return (
    <View style={styles.container}>
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    gap: 16,
  },
  card: {
    backgroundColor: "#1E1A36",
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(131, 71, 255, 0.08)",
  },
  imageSkeleton: {
    width: "100%",
    height: 180,
    backgroundColor: "#2D234E",
  },
  content: {
    padding: 14,
    gap: 10,
  },
  line: {
    height: 16,
    borderRadius: 8,
    backgroundColor: "#2D234E",
  },
  bottomRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 4,
  },
});
