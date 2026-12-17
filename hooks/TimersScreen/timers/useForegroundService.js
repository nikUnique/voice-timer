import { useEffect, useRef } from "react";
import { AppState, NativeModules, PermissionsAndroid } from "react-native";
import BackgroundService from "react-native-background-actions";
import { options } from "../../../utils/config";
import { backgroundTask, sleep } from "../../../utils/helpers";
import { updateSharedObject } from "../../../utils/sharedVariables";

export function useForegroundService() {
  const startedRef = useRef(false);

  useEffect(() => {
    let isMounted = true;
    let subscription;

    NativeModules.NativeUtilsModule.setMediaSessionListenerEnabled(true).catch(
      () => {},
    );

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
      // The app window is closing: stop the media-session listener
      // component too, like all other services.
      NativeModules.NativeUtilsModule.setMediaSessionListenerEnabled(false).catch(
        () => {},
      );
    };
  }, []);
}
