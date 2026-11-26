import { useCallback, useMemo } from "react";
import { Alert, Linking } from "react-native";

import { setItemInStorage } from "../../utils/helpers";
import { useSettingsData } from "../../context/VoiceRecognizerContext";
import i18n from "../../src/i18n";

export default function useSettingsFunctions() {
  const {
    alarmVolume,
    autoStopAlarmTimeout,
    voiceEnabled,
    language,
    isVoiceFeedbackEnabled,
    keepScreenOnCommand,
    keepScreenOnMinutes,
    voiceFeedbackSpeedRef,
    isVibrating,
    keepScreenDim,
    permitAnswerCallsRef,
    isHeadsetBroken,
    isVolumeLocked,
    isSkipCommandsEnabledRef,
    bluetoothHeadsetMicEnabledRef,
  } = useSettingsData();

  const settings = useMemo(
    () => ({
      alarmVolume,
      autoStopAlarmTimeout,
      voiceEnabled,
      language,
      isVoiceFeedbackEnabled,
      keepScreenOnCommand,
      keepScreenOnMinutes,
      isVibrating,
      keepScreenDim,
      isHeadsetBroken,
      isVolumeLocked,
    }),
    [
      alarmVolume,
       autoStopAlarmTimeout,
       isHeadsetBroken,
       isVolumeLocked,
       isVibrating,
       isVoiceFeedbackEnabled,
       keepScreenDim,
       keepScreenOnCommand,
       keepScreenOnMinutes,
       voiceEnabled,
       language,
     ],
  );
  const updateSettingsInStorage = useCallback(
    function (key, value) {
      // Read the live refs at save time, not in a render-time memo: the memo's
      // ref deps are stable, so it captured stale values and could persist an
      // out-of-date voiceFeedbackSpeed/permitAnswerCalls/isSkipCommandsEnabled
      // whenever a different setting was toggled.
      const updatedSettings = {
        ...settings,
        voiceFeedbackSpeed: voiceFeedbackSpeedRef.current,
        permitAnswerCalls: permitAnswerCallsRef.current,
        isSkipCommandsEnabled: isSkipCommandsEnabledRef.current,
        bluetoothHeadsetMicEnabled: bluetoothHeadsetMicEnabledRef.current,
        [key]: value,
      };
      setItemInStorage("settings", updatedSettings);
      console.log("Settings updated 🫴", updatedSettings);
    },
    [
      settings,
      voiceFeedbackSpeedRef,
      permitAnswerCallsRef,
      isSkipCommandsEnabledRef,
      bluetoothHeadsetMicEnabledRef,
    ],
  );

  const autoStopTimeoutLabel = useCallback(function (secs) {
    if (secs < 60) {
      return i18n.t("settings.timerBehavior.seconds_other", { count: secs, lng: language });
    }

    if (secs >= 60) {
      const minutes = secs / 60;
      return i18n.t("settings.timerBehavior.minutes_other", { count: minutes, lng: language });
    }
  }, [language]);

  const openSettings = useCallback(function () {
    Linking.openSettings().catch(() => {
      Alert.alert(i18n.t("settings.unableToOpenSettings", { lng: language }));
    });
  }, [language]);

  return { updateSettingsInStorage, autoStopTimeoutLabel, openSettings };
}
