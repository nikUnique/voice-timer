import { useState, useCallback } from "react";
import {
  View,
  Pressable,
  StyleSheet,
  LayoutAnimation,
  Platform,
  UIManager,
} from "react-native";

import { Text } from "./AppText";

import { useTranslation } from "react-i18next";
import { Colors } from "../constants/colors";
import { WEIGHT } from "../constants/weight";

if (
  Platform.OS === "android" &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export function ExpandableSetting({
  label,
  description,
  labelStyle,
  descriptionStyle,
  collapsedLines = 2,
  style,
}) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);

  const toggleExpanded = useCallback(function () {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpanded((prev) => !prev);
  }, []);

    return (
      <View style={[styles.container, style]}>
        {label ? <Text style={labelStyle}>{label}</Text> : null}
        <Text
          style={descriptionStyle}
          numberOfLines={expanded ? undefined : collapsedLines}
        >
          {description}
        </Text>
        <Pressable onPress={toggleExpanded}>
          <Text style={styles.toggleText}>
            {expanded ? t("common.showLess") : t("common.showMore")}
          </Text>
        </Pressable>
      </View>
    );
}

const styles = StyleSheet.create({
  container: {
    width: "90%",
  },
  toggleText: {
    color: Colors.primaryTint90,
    fontWeight: WEIGHT.semibold,
  },
});
