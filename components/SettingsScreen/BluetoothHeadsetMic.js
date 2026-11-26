import { memo, useState } from "react";
import {
  Alert,
  Linking,
  PermissionsAndroid,
  Platform,
  Switch,
  View,
} from "react-native";

import { Colors } from "../../constants/colors";
import { useSettingsData } from "../../context/VoiceRecognizerContext";
import useSettingsFunctions from "../../hooks/SettingsScreen/useSettingsFunctions";
import useSettingsStyles from "../../hooks/SettingsScreen/useSettingsStyles";
import { ExpandableSetting } from "../../ui/ExpandableSetting";
import { useTranslation } from "react-i18next";

export default memo(function BluetoothHeadsetMic() {
  const { t } = useTranslation();
  const { setting, settingLabel, switchBox, settingDescription } =
    useSettingsStyles();
  const { bluetoothHeadsetMicEnabledRef } = useSettingsData();
  const { updateSettingsInStorage } = useSettingsFunctions();

  const [enabled, setEnabled] = useState(
    bluetoothHeadsetMicEnabledRef.current,
  );

  return (
    <View style={[switchBox, setting]}>
      <ExpandableSetting
        label={t("settings.bluetoothHeadsetMic.label")}
        labelStyle={settingLabel}
        descriptionStyle={settingDescription}
        description={t("settings.bluetoothHeadsetMic.description")}
      />

      <Switch
        value={enabled}
        onValueChange={async (value) => {
          if (!value) {
            bluetoothHeadsetMicEnabledRef.current = false;
            setEnabled(false);
            updateSettingsInStorage("bluetoothHeadsetMicEnabled", false);
            return;
          }

          // Permission only needed on Android 12+.
          if (Platform.OS !== "android" || Platform.Version < 31) {
            bluetoothHeadsetMicEnabledRef.current = true;
            setEnabled(true);
            updateSettingsInStorage("bluetoothHeadsetMicEnabled", true);
            return;
          }

          const result = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
            {
              title: t("settings.bluetoothHeadsetMic.permissionTitle"),
              message: t("settings.bluetoothHeadsetMic.permissionMessage"),
              buttonPositive: t("common.allow"),
              buttonNegative: t("common.deny"),
            },
          );

          if (result === PermissionsAndroid.RESULTS.GRANTED) {
            bluetoothHeadsetMicEnabledRef.current = true;
            setEnabled(true);
            updateSettingsInStorage("bluetoothHeadsetMicEnabled", true);
          } else {
            setEnabled(false);
            if (result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
              Alert.alert(
                t("settings.permissionRequired"),
                t("settings.bluetoothHeadsetMic.permissionRequiredMessage"),
                [
                  { text: t("common.cancel"), style: "cancel" },
                  {
                    text: t("settings.openSettings"),
                    onPress: () => Linking.openSettings(),
                  },
                ],
              );
            }
          }
        }}
        thumbColor={Colors.primaryTint90}
        trackColor={{
          true: Colors.primaryTint40,
        }}
      />
    </View>
  );
});
