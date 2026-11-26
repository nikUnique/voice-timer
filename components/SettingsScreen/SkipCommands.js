import { memo, useState } from "react";
import { Switch, View } from "react-native";

import { Colors } from "../../constants/colors";
import { useSettingsData } from "../../context/VoiceRecognizerContext";
import useSettingsFunctions from "../../hooks/SettingsScreen/useSettingsFunctions";
import useSettingsStyles from "../../hooks/SettingsScreen/useSettingsStyles";
import { ExpandableSetting } from "../../ui/ExpandableSetting";
import { useTranslation } from "react-i18next";

export default memo(function SkipCommands({ last = false }) {
  const { t } = useTranslation();
  const { setting, settingLabel, switchBox, settingDescription } =
    useSettingsStyles();
  const { isSkipCommandsEnabledRef } = useSettingsData();
  const { updateSettingsInStorage } = useSettingsFunctions();

  const [isSkipCommandsEnabled, setIsSkipCommandsEnabled] = useState(
    isSkipCommandsEnabledRef.current,
  );

  return (
    <View style={[switchBox, setting, last && { borderBottomWidth: 0, marginBottom: 0 }]}>
      <ExpandableSetting
        label={t("settings.skipCommands.enable")}
        labelStyle={settingLabel}
        descriptionStyle={settingDescription}
        description={t("settings.skipCommands.description")}
      />

      <Switch
        value={isSkipCommandsEnabled}
        onValueChange={(value) => {
          setIsSkipCommandsEnabled(value);
          isSkipCommandsEnabledRef.current = value;
          updateSettingsInStorage("isSkipCommandsEnabled", value);
        }}
        thumbColor={Colors.primaryTint90}
        trackColor={{
          true: Colors.primaryTint40,
        }}
      />
    </View>
  );
});
