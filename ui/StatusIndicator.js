import { StyleSheet, View } from "react-native";

import { Text } from "./AppText";
import { RADIUS } from "../constants/radius";
import { SPACE } from "../constants/spacing";

// At-a-glance state readout: a color dot plus a short label, colored
// to match the state (for example granted/hidden vs not yet).
export function StatusIndicator({ color, text }) {
  return (
    <View style={styles.row}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={[styles.text, { color }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexShrink: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: SPACE.md,
  },
  dot: {
    width: SPACE.lg,
    height: SPACE.lg,
    borderRadius: RADIUS.full,
  },
  text: {
    fontWeight: "bold",
  },
});
