import { memo } from "react";
import { View } from "react-native";

import { Text } from "../../ui/AppText";
import { useTranslation } from "react-i18next";
import { styles } from "./CommandsStyles";

function ListHeader() {
  const { t } = useTranslation();
  return (
    <>
      <Text style={styles.title}>{t("commands.title")}</Text>
      <Text style={styles.subtitle}>
        {t("commands.subtitle")}
      </Text>
      <View style={styles.legend}>
        <Text style={styles.legendTitle}>
          {t("commands.legendTitle")}
        </Text>
        <Text style={styles.legendText}>
          {t("commands.legendUnavailable")}
        </Text>
        <Text style={styles.legendText}>
          <Text style={styles.noteLabel}>{t("commands.whileMediaPlayingLabel")}: </Text>
          {t("commands.whileMediaPlaying")}
        </Text>
        <Text style={styles.legendText}>
          <Text style={styles.noteLabel}>
            {t("commands.whileAsleepLabel")}:{" "}
          </Text>
          {t("commands.whileAsleep")}
        </Text>
        <Text style={styles.legendText}>
          {t("commands.liveUpdate")}
        </Text>
      </View>
    </>
  );
}

export default memo(ListHeader);
