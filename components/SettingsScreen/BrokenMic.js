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

export default memo(function BrokenMic() {
  const { t } = useTranslation();
  const { setting, settingLabel, switchBox, settingDescription } =
    useSettingsStyles();
  const { isHeadsetBroken, setIsHeadsetBroken } = useSettingsData();
  const { updateSettingsInStorage } = useSettingsFunctions();
  const { commandsRef } = useRefsData();

  const { STOP_MEDIA, PLAY_MEDIA } =
    commandsRef?.current ? commandsRef.current : {};

  if (
    Platform.OS === "android" &&
    UIManager.setLayoutAnimationEnabledExperimental
  ) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
  }

  return (
    <View style={[switchBox, setting]}>
      <ExpandableSetting
        label={t("settings.brokenMic.label")}
        labelStyle={settingLabel}
        descriptionStyle={settingDescription}
        description={t("settings.brokenMic.description", { stopMedia: STOP_MEDIA, playMedia: PLAY_MEDIA })}
      />

      <Switch
        value={isHeadsetBroken}
        onValueChange={(value) => {
          setIsHeadsetBroken(value);
          updateSettingsInStorage("isHeadsetBroken", value);
        }}
        thumbColor={Colors.primaryTint90}
        trackColor={{
          true: Colors.primaryTint40,
        }}
      />
    </View>
  );
});
