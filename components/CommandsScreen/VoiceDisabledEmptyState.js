import { Ionicons } from "@expo/vector-icons";
import { memo } from "react";
import { View } from "react-native";

import { Colors } from "../../constants/colors";
import { Text } from "../../ui/AppText";
import { useTranslation } from "react-i18next";
import { styles } from "./CommandsStyles";

function VoiceDisabledEmptyState() {
  const { t } = useTranslation();
  return (
    <View style={styles.emptyStateContainer}>
      <View style={styles.emptyState}>
        <View style={styles.emptyStateIconBox}>
          <Ionicons
            name="mic-off-outline"
            size={32}
            color={Colors.dangerColor}
          />
        </View>
        <Text style={styles.emptyStateTitle}>{t("commands.voiceDisabledTitle")}</Text>
        <Text style={styles.emptyStateSubtitle}>
          {t("commands.voiceDisabledSubtitle")}
        </Text>
      </View>
    </View>
  );
}

export default memo(VoiceDisabledEmptyState);
