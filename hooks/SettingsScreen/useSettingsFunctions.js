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
    rewindSecondsRef,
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
        rewindSeconds: rewindSecondsRef.current,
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
      rewindSecondsRef,
      bluetoothHeadsetMicEnabledRef,
    ],
  );

  const autoStopTimeoutLabel = useCallback(function (secs) {
    const isRussian = String(language || "").startsWith("ru");
    const russianSuffix = (count) => {
      const mod10 = count % 10;
      const mod100 = count % 100;
      if (mod10 === 1 && mod100 !== 11) return "one";
      if ([2, 3, 4].includes(mod10) && ![12, 13, 14].includes(mod100)) return "few";
      return "many";
    };
    if (secs < 60) {
      const key = isRussian
        ? `settings.timerBehavior.seconds_${russianSuffix(secs)}`
        : "settings.timerBehavior.seconds";
      return i18n.t(key, { count: secs, lng: language });
    }

    if (secs >= 60) {
      const minutes = secs / 60;
      const key = isRussian
        ? `settings.timerBehavior.minutes_${russianSuffix(minutes)}`
        : "settings.timerBehavior.minutes";
      return i18n.t(key, { count: minutes, lng: language });
    }
  }, [language]);

  const openSettings = useCallback(function () {
    Linking.openSettings().catch(() => {
      Alert.alert(i18n.t("settings.unableToOpenSettings", { lng: language }));
    });
  }, [language]);

  return { updateSettingsInStorage, autoStopTimeoutLabel, openSettings };
}
