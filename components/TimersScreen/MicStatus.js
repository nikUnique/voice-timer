import {
  Alert,
  Linking,
  NativeModules,
  PermissionsAndroid,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { useCallback, useEffect, useState } from "react";

import { Colors } from "../../constants/colors";
import {
  useRecognizerData,
  useSettingsData,
} from "../../context/VoiceRecognizerContext";
import useSettingsFunctions from "../../hooks/SettingsScreen/useSettingsFunctions";
import { Text } from "../../ui/AppText";
import IconButton from "../../ui/IconButton";
import { FONT } from "../../constants/typography";
import { SPACE } from "../../constants/spacing";
import { RADIUS } from "../../constants/radius";
import { useTranslation } from "react-i18next";

export default function MicStatus() {
  const { t } = useTranslation();
  const [anotherAppUsesMic, setAnotherAppUsesMic] = useState(false);
  const { isListening } = useRecognizerData();
  const { voiceEnabled, setVoiceEnabled, microGranted, setMicroGranted } =
    useSettingsData();

  const { updateSettingsInStorage } = useSettingsFunctions();

  useEffect(
    function () {
      if (isListening) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setAnotherAppUsesMic(false);
      }
    },
    [isListening],
  );

  const toggleListeningBackground =
    voiceEnabled && isListening
      ? { backgroundColor: Colors.primaryTint70 }
      : { backgroundColor: Colors.primaryTint90 };

  const openSettings = useCallback(() => {
    Linking.openSettings().catch(() => {
      Alert.alert(t("settings.unableToOpenSettings"));
    });
  }, [t]);

  const toggleListening = useCallback(
    async function toggleListening() {
      let permission;

      let localMicroGranted;

      const anotherAppUsesMic =
        (await NativeModules.AudioFocusModule.isMicInUseByOtherApp()) &&
        !isListening;

      setAnotherAppUsesMic(anotherAppUsesMic);

      if (anotherAppUsesMic) {
        console.log(
          "You cannot use voice commands when another app is using the mic",
        );

        return;
      }

      if (!microGranted) {
        permission = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
        );

        // Required manual ask if never ask again was chosen before
        if (permission === "never_ask_again") {
          permission = null;
          Alert.alert(
            t("settings.voiceControl.microphonePermissionRequired"),
            t("settings.voiceControl.microphonePermissionMessage"),
            [
              { text: t("common.cancel"), style: "cancel" },
              { text: t("settings.voiceControl.settings"), onPress: openSettings },
            ],
          );
        }

        localMicroGranted = await PermissionsAndroid.check(
          PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
        );

        if (!localMicroGranted && !microGranted) {
          return;
        }
      }

      setMicroGranted(localMicroGranted);
      setVoiceEnabled((prevState) => !prevState);
      updateSettingsInStorage("voiceEnabled", !voiceEnabled);
    },
    [
      isListening,
      microGranted,
      setMicroGranted,
      setVoiceEnabled,
      updateSettingsInStorage,
      voiceEnabled,
      openSettings,
      t,
    ],
  );

  const isListeningText = {
    fontSize: FONT.body,
    color: Colors.grayShade20,
    textAlignVertical: "center",
    textAlign: "left",
  };

  return (
    <Pressable
      onPress={() => {
        toggleListening();
      }}
      style={styles.pressable}
    >
      <View style={[styles.toggleListening, toggleListeningBackground]}>
        <View style={styles.isListeningStatus}>
          <IconButton
            icon={voiceEnabled && isListening ? "mic" : "mic-outline"}
            size={FONT.title}
            color={Colors.primary}
          />
          <Text style={isListeningText}>
            {voiceEnabled && isListening
              ? t("voice.listening")
              : anotherAppUsesMic
                ? t("micStatus.anotherAppUsingMic")
                : t("voice.notListening")}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressable: {
    width: "100%",
    zIndex: 1000,
  },
  toggleListening: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: SPACE.lg,
    borderRadius: RADIUS.sm,
  },

  isListeningStatus: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: SPACE.sm,
    textAlign: "left",
  },
});
