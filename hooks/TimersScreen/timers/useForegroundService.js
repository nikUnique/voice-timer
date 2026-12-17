import { useEffect, useRef } from "react";
import { AppState, NativeModules, PermissionsAndroid } from "react-native";
import BackgroundService from "react-native-background-actions";
import { options } from "../../../utils/config";
import { backgroundTask, sleep } from "../../../utils/helpers";
import { updateSharedObject } from "../../../utils/sharedVariables";
import { useSettingsData } from "../../../context/VoiceRecognizerContext";

export function useForegroundService() {
  const startedRef = useRef(false);
  const { isSkipCommandsEnabledRef } = useSettingsData();

  useEffect(() => {
    let isMounted = true;
    let subscription;

    async function load() {
      const localMicroGranted = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
      );

      if (!isMounted) return;

      const updatedOptions = localMicroGranted
        ? options
        : { ...options, foregroundServiceType: ["specialUse"] };

      const start = async () => {
        if (startedRef.current) return;

        if (BackgroundService.isRunning()) {
          startedRef.current = true;
          return;
        }

        startedRef.current = true;

        try {
          await sleep(0.5);

          if (!isMounted) {
            startedRef.current = false;
            return;
          }

          if (AppState.currentState !== "active") {
            startedRef.current = false;
            return;
          }

          updateSharedObject({ isTaskRunning: true });

          console.log("[ForegroundService] About to start", {
            appState: AppState.currentState,
            alreadyRunning: BackgroundService.isRunning(),
          });

          await BackgroundService.start(backgroundTask, updatedOptions);

          console.log("[ForegroundService] Started successfully");
        } catch (error) {
          startedRef.current = false;
          console.error("BackgroundService.start failed", error);
        }
      };

      if (AppState.currentState === "active") {
        start();
      } else {
        subscription = AppState.addEventListener("change", (state) => {
          if (state === "active") {
            start();
            subscription.remove();
          }
        });
      }
    }

    load();

    return () => {
      isMounted = false;
      subscription?.remove();
      startedRef.current = false;
    };
  }, []);

  // Keep the media-session listener component enabled only while the app
  // window is open (foreground or minimized), skip commands are on, and
  // notification access is granted. Disabling it when the app window closes
  // stops the background process drain; we intentionally do NOT disable on
  // AppState "background" since listening keeps working while minimized.
  useEffect(() => {
    let isMounted = true;

    async function reconcile() {
      const skipEnabled = isSkipCommandsEnabledRef.current;
      if (!skipEnabled) {
        if (isMounted) {
          NativeModules.NativeUtilsModule.setMediaSessionListenerEnabled(false).catch(
            () => {},
          );
        }
        return;
      }
      const granted =
        await NativeModules.NativeUtilsModule.isMediaSessionAccessGranted().catch(
          () => false,
        );
      if (isMounted) {
        NativeModules.NativeUtilsModule.setMediaSessionListenerEnabled(
          Boolean(granted),
        ).catch(() => {});
      }
    }

    reconcile();

    return () => {
      isMounted = false;
      NativeModules.NativeUtilsModule.setMediaSessionListenerEnabled(false).catch(
        () => {},
      );
    };
  }, [isSkipCommandsEnabledRef]);
}