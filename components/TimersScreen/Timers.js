import BackgroundService from "react-native-background-actions";

import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, StyleSheet, View } from "react-native";

import {
  useRecognizerData,
  useRefsData,
  useSoundData,
} from "../../context/VoiceRecognizerContext";
import { useTTS } from "../../hooks/shared/useTTS";
import { useOngoingNotification } from "../../hooks/TimersScreen/notifications/useOngoingNotification";
import { useTimers } from "../../hooks/TimersScreen/timers/useTimers";
import { options } from "../../utils/config";
import { emitter } from "../../utils/EventEmitter";
import {
  backgroundTask,
  getItemFromStorage,
  removeItemFromStorage,
} from "../../utils/helpers";
import {
  getSharedObject,
  updateSharedObject,
} from "../../utils/sharedVariables";
import TimerList from "./TimerList";
import VoiceCommandsControl from "./VoiceCommandsControl";
import { useAppStateChange } from "../../hooks/shared/useAppStateChange";
import { updatePausedTimerNames } from "../../utils/storageHelpers";

export default function Timers({ navigation }) {
  const [setIsTaskStopped] = useState(false);
  const [isTimerSleeping, setIsTimerSleeping] = useState(false);

  const lastCommandRef = useRef(null);

  const { allTimers, allActions, alertingTimerNamesRef, alertingTimerNames } =
    useRecognizerData();

  const { soundRef, soundIsPlayingRef } = useSoundData();

  const { setAlertingTimerNames, workingTimersRef } = useRefsData();

  useOngoingNotification();
  useTTS();

  const { playSoundWrapper, stopSoundWrapper } = useTimers();

  useAppStateChange(updatePausedTimerNames);
  const handleTimerSleepChange = useCallback(function (isSleeping) {
    setIsTimerSleeping(isSleeping);
  }, []);

  const prepareAlertingTimerNames = useCallback(
    async function () {
      try {
        if (
          AppState.currentState !== "active" ||
          getSharedObject()?.resetAllFinishedFromApp
        ) {
          updateSharedObject({ resetAllFinishedFromApp: false });
          return;
        }

        let parsedValue = await getItemFromStorage("alertingTimerNames");

        if (!parsedValue) {
          alertingTimerNamesRef.current = getSharedObject().alertingTimerNames;
          setAlertingTimerNames(alertingTimerNamesRef.current);
        }

        if (
          parsedValue?.length &&
          getSharedObject()?.alertingTimerNames?.length
        ) {
          alertingTimerNamesRef.current = [
            ...new Set([
              ...parsedValue,
              ...getSharedObject().alertingTimerNames,
            ]),
          ];
        }

        if (
          parsedValue?.length &&
          !getSharedObject()?.alertingTimerNames?.length
        ) {
          alertingTimerNamesRef.current = [...new Set([...parsedValue])];
        }

        if (parsedValue?.length) {
          updateSharedObject({
            alertingTimerNames: alertingTimerNamesRef.current,
          });

          setAlertingTimerNames(alertingTimerNamesRef.current);
        }
      } catch (error) {
        console.error(
          "An error occurred in the prepareAlertingTimerNames function: ",
          error,
        );
      }
    },
    [alertingTimerNamesRef, setAlertingTimerNames],
  );

  useEffect(
    function () {
      prepareAlertingTimerNames();
      const appStateListener = AppState.addEventListener(
        "change",
        prepareAlertingTimerNames,
      );

      return () => {
        appStateListener.remove();
      };
    },
    [alertingTimerNamesRef, prepareAlertingTimerNames, setAlertingTimerNames],
  );

  useEffect(
    function () {
      () => {
        if (workingTimersRef.current.length === 0) {
          soundIsPlayingRef.current = false;
          removeItemFromStorage("workingTimers");
          removeItemFromStorage("alertingTimerNames");
          soundRef.current?.stopAsync();
          soundRef.current?.unloadAsync();
        }
      };
    },
    [soundIsPlayingRef, soundRef, workingTimersRef],
  );

  useEffect(
    function () {
      async function load() {
        const parsedValue = await getItemFromStorage("workingTimers");
        workingTimersRef.current = parsedValue || [];

        // This listener becomes stale after a transition from background to foreground, but by passing all the values directly from the event, it works as expected. Instead of doing it this way I could just keep the sound reference in the simple shared object which persists even if the app is in the background, but back then I didn't thought about this and therefore to not waste time I leave it like this
        if (!emitter.all.has("stopSound")) {
          console.log("We add new listener :)");
          emitter.all.delete("playSound");
          emitter.all.delete("stopSound");
          emitter.on("playSound", playSoundWrapper);
          emitter.on("stopSound", stopSoundWrapper);
        }

        emitter.all.delete("startForegroundService");
        emitter.on("startForegroundService", async () => {
          console.log("foreground service is restarted with microphone");
          updateSharedObject({ isTaskRunning: true });
          await BackgroundService.start(backgroundTask, options);
        });
      }
      load();
    },
    [playSoundWrapper, stopSoundWrapper, workingTimersRef],
  );

  useEffect(
    function () {
      emitter.all.delete("navigation");
      emitter.all.delete("goBack");
      emitter.on("navigation", (params) => {
        updateSharedObject({ changeTimerNameParams: params });
        navigation.navigate(params.screen);
      });
      emitter.on("goBack", () => {
        navigation.goBack();
      });
    },
    [navigation],
  );

  useEffect(
    function () {
      if (alertingTimerNames?.length > 0) {
        emitter.emit("navigation", { screen: "ModalScreen" });
      }
    },
    [alertingTimerNames],
  );

  return (
    <>
      {
        <TimerList
          lastCommandRef={lastCommandRef}
          setIsTaskStopped={setIsTaskStopped}
          isTimerSleeping={isTimerSleeping}
          onTimerSleepChange={handleTimerSleepChange}
        />
      }
      <View style={styles.voiceRecognizerContainer}>
        <VoiceCommandsControl
          actionsDefault={allActions}
          timersDefault={allTimers}
        />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  voiceRecognizerContainer: {
    position: "absolute",
    top: "15%",
    left: "50%",
    transform: "translate(-50%, -50%)",
    // Spoken-command feedback sits above the SleepNotice so it stays legible
    // when the notice is showing at the top of the screen.
    zIndex: 10,
  },
});
