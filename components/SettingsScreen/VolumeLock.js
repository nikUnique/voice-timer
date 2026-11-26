import { memo } from "react";
import { Platform, Switch, UIManager, View } from "react-native";

import { Colors } from "../../constants/colors";
import {
  useRefsData,
  useSettingsData,
} from "../../context/VoiceRecognizerContext";
import useSettingsFunctions from "../../hooks/SettingsScreen/useSettingsFunctions";
import useSettingsStyles from "../../hooks/SettingsScreen/useSettingsStyles";
import { ExpandableSetting } from "../../ui/ExpandableSetting";
import { useTranslation } from "react-i18next";

export default memo(function VolumeLock() {
  const { t } = useTranslation();
  const { setting, settingLabel, switchBox, settingDescription } =
    useSettingsStyles();
  const { isVolumeLocked, setIsVolumeLocked } = useSettingsData();
  const { updateSettingsInStorage } = useSettingsFunctions();
  const { commandsRef } = useRefsData();

  const { VOLUME_UP, VOLUME_DOWN } = commandsRef?.current
    ? commandsRef.current
    : {};

  if (
    Platform.OS === "android" &&
    UIManager.setLayoutAnimationEnabledExperimental
  ) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
  }

  return (
    <View style={[switchBox, setting]}>
      <ExpandableSetting
        label={t("settings.volumeLock.label")}
        labelStyle={settingLabel}
        descriptionStyle={settingDescription}
        description={t("settings.volumeLock.description", { volumeUp: VOLUME_UP, volumeDown: VOLUME_DOWN })}
      />

      <Switch
        value={isVolumeLocked}
        onValueChange={(value) => {
          setIsVolumeLocked(value);
          updateSettingsInStorage("isVolumeLocked", value);
        }}
        thumbColor={Colors.primaryTint90}
        trackColor={{
          true: Colors.primaryTint40,
        }}
      />
    </View>
  );
});
