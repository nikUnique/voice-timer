import { useEffect } from "react";

import * as Brightness from "expo-brightness";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";

import { useSettingsData } from "../../context/VoiceRecognizerContext";
import { DIM_PERCENTAGE, DIM_TIMEOUT } from "../../utils/config";

// Shared state: all hook instances manage the same keep-awake session.
const store = {
  activeTimeRef: { current: null },
  dimScreenRef: { current: null },
  settings: null,
};

function clearTimer(timerRef) {
  if (timerRef.current !== null) {
    clearTimeout(timerRef.current);
    timerRef.current = null;
  }
}

async function forceKeepAwake(tag) {
  await deactivateKeepAwake(tag);
  await activateKeepAwakeAsync(tag);
}

async function confirmKeepScreen() {
  const settings = store.settings;
  if (!settings) return;

  const { keepScreenOnCommand, keepScreenOnMinutes, keepScreenDim } = settings;

  const hasActiveSession =
    store.activeTimeRef.current !== null || store.dimScreenRef.current !== null;

  // Cancel the previous session before starting a new one.
  if (hasActiveSession) {
    clearTimer(store.activeTimeRef);
    clearTimer(store.dimScreenRef);

    if (!keepScreenDim) {
      try {
        await Brightness.restoreSystemBrightnessAsync();
      } catch (error) {
        console.error("An error occurred restoring system brightness", error);
      }
    }
  }

  // Make sure an existing keep-awake session cannot remain active
  // after the feature has been disabled.
  if (!keepScreenOnCommand) {
    try {
      await deactivateKeepAwake("sleep");
    } catch (error) {
      console.error("An error occurred deactivating keep-awake", error);
    }
    return;
  }

  await forceKeepAwake("sleep");

  // Automatically deactivate keep-awake after the configured duration.
  store.activeTimeRef.current = setTimeout(
    async function () {
      store.activeTimeRef.current = null;

      // Don't allow the dim timeout to execute after the session ends.
      clearTimer(store.dimScreenRef);

      try {
        await deactivateKeepAwake("sleep");
      } catch (error) {
        console.error("An error occurred in the active screen timeout", error);
      }
    },
    keepScreenOnMinutes * 60 * 1000,
  );

  // Dim the screen after the configured delay.
  store.dimScreenRef.current = setTimeout(async function () {
    store.dimScreenRef.current = null;

    try {
      await Brightness.setBrightnessAsync(DIM_PERCENTAGE);
    } catch (error) {
      console.error("An error occurred in the dim screen timeout", error);
    }
  }, DIM_TIMEOUT * 1000);
}

export function useKeepScreenConfirm() {
  const { keepScreenOnCommand, keepScreenOnMinutes, keepScreenDim } =
    useSettingsData();

  useEffect(() => {
    store.settings = {
      keepScreenOnCommand,
      keepScreenOnMinutes,
      keepScreenDim,
    };
  }, [keepScreenOnCommand, keepScreenOnMinutes, keepScreenDim]);

  return { confirm: confirmKeepScreen };
}
