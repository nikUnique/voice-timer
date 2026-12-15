import { useCallback, useEffect } from "react";
import { PermissionsAndroid } from "react-native";

import {
  useRefsData,
  useSettingsData,
} from "../../context/VoiceRecognizerContext";
import { getItemFromStorage } from "../../utils/helpers";
import { getLocales } from "expo-localization";
import { emitter } from "../../utils/EventEmitter";

export function useSettings() {
  const {
    setAlarmVolume,
    setAutoStopAlarmTimeout,
    setVoiceEnabled,
    setIsVoiceFeedbackEnabled,
    setKeepScreenOnCommand,
    setKeepScreenOnMinutes,
    setIsVibrating,
    setKeepScreenDim,
    voiceFeedbackSpeedRef,
    voiceFeedbackPitchRef,
    permitAnswerCallsRef,
    setIsHeadsetBroken,
    setIsVolumeLocked,
    isSkipCommandsEnabledRef,
    rewindSecondsRef,
    bluetoothHeadsetMicEnabledRef,
    setLanguage,
    setSettingsLoaded,
  } = useSettingsData();

  const { timers } = useRefsData();

  const requestMicrophone = useCallback(
    async function () {
      try {
        let localMicroGranted;

        localMicroGranted = await PermissionsAndroid.check(
          PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
        );

        if (!localMicroGranted) {
          const granted = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
          );
          if (granted === PermissionsAndroid.RESULTS.GRANTED) {
            emitter.emit("startForegroundService");
            setVoiceEnabled(true);
          } else {
            setVoiceEnabled(false);
          }
        }
      } catch (error) {
        console.warn(error);
      }
    },
    [setVoiceEnabled],
  );

  useEffect(
    function () {
      async function load() {
        try {
          if (timers.length > 0) {
            requestMicrophone();
          }
          const retrievedSettings = await getItemFromStorage("settings");

          if (!retrievedSettings) {
            const deviceLang = getLocales()?.[0]?.languageCode;
            setLanguage(deviceLang === "ru" ? "ru" : "en");
            setSettingsLoaded(true);
            return;
          }
          console.log(retrievedSettings);

          setAlarmVolume(+retrievedSettings.alarmVolume);
          setAutoStopAlarmTimeout(+retrievedSettings.autoStopAlarmTimeout);
          setVoiceEnabled(retrievedSettings.voiceEnabled);
          setIsVoiceFeedbackEnabled(retrievedSettings.isVoiceFeedbackEnabled);
          setKeepScreenOnCommand(retrievedSettings.keepScreenOnCommand);
          setKeepScreenOnMinutes(retrievedSettings.keepScreenOnMinutes);
          setIsVibrating(retrievedSettings.isVibrating);
          setKeepScreenDim(retrievedSettings.keepScreenDim);
          voiceFeedbackSpeedRef.current = +retrievedSettings.voiceFeedbackSpeed;
          voiceFeedbackPitchRef.current =
            +retrievedSettings.voiceFeedbackPitch || 1;
          permitAnswerCallsRef.current = retrievedSettings.permitAnswerCalls;
          isSkipCommandsEnabledRef.current =
            retrievedSettings.isSkipCommandsEnabled;
          rewindSecondsRef.current = +retrievedSettings.rewindSeconds || 15;
          bluetoothHeadsetMicEnabledRef.current =
            retrievedSettings.bluetoothHeadsetMicEnabled ?? false;
          setIsHeadsetBroken(retrievedSettings.isHeadsetBroken);
          setIsVolumeLocked(
            retrievedSettings.isVolumeLocked ??
              retrievedSettings.isHeadsetBroken ??
              false,
          );
          if (
            retrievedSettings.language === "ru" ||
            retrievedSettings.language === "en"
          ) {
            setLanguage(retrievedSettings.language);
          } else {
            const deviceLang = getLocales()?.[0]?.languageCode;
            setLanguage(deviceLang === "ru" ? "ru" : "en");
          }
        } catch (error) {
          console.error(
            `An error occurred in the load settings function`,
            error,
          );
        } finally {
          setSettingsLoaded(true);
        }
      }

      load();
    },
    [
      isSkipCommandsEnabledRef,
      rewindSecondsRef,
      bluetoothHeadsetMicEnabledRef,
      permitAnswerCallsRef,
      requestMicrophone,
      setAlarmVolume,
      setAutoStopAlarmTimeout,
      setIsHeadsetBroken,
      setIsVolumeLocked,
      setIsVibrating,
      setIsVoiceFeedbackEnabled,
      setKeepScreenDim,
      setKeepScreenOnCommand,
      setKeepScreenOnMinutes,
      setVoiceEnabled,
      setLanguage,
      setSettingsLoaded,
      timers.length,
      voiceFeedbackSpeedRef,
      voiceFeedbackPitchRef,
    ],
  );
}
