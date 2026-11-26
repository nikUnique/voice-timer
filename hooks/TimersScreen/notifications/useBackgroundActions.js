import notifee, { EventType } from "@notifee/react-native";

import { useCallback, useEffect } from "react";
import { NativeModules } from "react-native";

import { useRefsData, useSettingsData } from "../../../context/VoiceRecognizerContext";
import { STOP as RU_STOP } from "../../../utils/ru_commands";
import { STOP as DEFAULT_STOP } from "../../../utils/en_commands";
import { emitter, resetTimerEmitter } from "../../../utils/EventEmitter";
import { cleanStop } from "../../../utils/helpers";
import {
  getSharedObject,
  updateSharedObject,
} from "../../../utils/sharedVariables";

export function useBackgroundActions() {
  const { workingTimersRef, leastTimeTimerRef, currentActivityRef, commandsRef } =
    useRefsData();
  const { language } = useSettingsData();

  const resetTimer = useCallback(function resetTimer(name) {
    resetTimerEmitter.emit(`${commandsRef.current?.STOP ?? (language === "ru" ? RU_STOP : DEFAULT_STOP)} ${name}`);
  }, [commandsRef, language]);

  const resetAllTimers = useCallback(
    function resetAllTimers() {
      workingTimersRef.current.map((timerName) => {
        resetTimerEmitter.emit(
          `${commandsRef.current?.STOP ?? (language === "ru" ? RU_STOP : DEFAULT_STOP)} ${timerName}`,
        );
      });
    },
[workingTimersRef, commandsRef, language],
  );

  const resetAllFinishedTimers = useCallback(function resetAllTimers() {
    updateSharedObject({ resetAllFinishedFromApp: true });
    getSharedObject()?.alertingTimerNames?.map((timerName) => {
      resetTimerEmitter.emit(
        `${commandsRef.current?.STOP ?? (language === "ru" ? RU_STOP : DEFAULT_STOP)} ${timerName}`,
      );
    });
  }, [commandsRef, language]);

  const pauseTimer = useCallback(
    async function pauseTimer() {
      emitter.emit(`pauseBackground-${leastTimeTimerRef.current?.timerName}`);
    },
    [leastTimeTimerRef],
  );

  const resumeTimer = useCallback(
    function resumeTimer() {
      emitter.emit(`resumeBackground-${leastTimeTimerRef.current?.timerName}`);
    },
    [leastTimeTimerRef],
  );

  useEffect(
    function () {
      let unsubcsribeForeground;
      async function load() {
        unsubcsribeForeground?.();
        unsubcsribeForeground = notifee.onForegroundEvent(
          async ({ type, detail }) => {
            if (type === EventType.ACTION_PRESS) {
              const { timerName } = detail.notification.data;

              switch (detail.pressAction.id) {
                case "resetTimer":
                  resetTimer(timerName);
                  break;

                case "resetAllTimers":
                  resetAllTimers();
                  break;

                case "resetAllFinishedTimers":
                  resetAllFinishedTimers();
                  break;

                default:
                  break;
              }
            }
          },
        );

        notifee.onBackgroundEvent(async ({ type, detail }) => {
          try {
            const activity =
              await NativeModules.NativeUtilsModule.getCurrentActivityName();

            currentActivityRef.current = activity;

            if (type === EventType.PRESS) {
              updateSharedObject({ notificationTap: true });
            }

            if (type === EventType.DISMISSED) {
              cleanStop();
            }

            if (type === EventType.ACTION_PRESS) {
              const { timerName } = detail.notification.data;
              let notificationId;

              switch (detail.pressAction.id) {
                case "resetTimer":
                  notificationId = detail.notification?.id;
                  notifee.cancelDisplayedNotification(notificationId);

                  resetTimer(timerName);
                  break;

                case "pauseTimer":
                  pauseTimer(timerName);
                  break;

                case "resumeTimer":
                  resumeTimer(timerName);
                  break;

                case "resetAllTimers":
                  resetAllTimers();
                  break;

                case "resetAllFinishedTimers":
                  resetAllFinishedTimers();
                  break;

                default:
                  break;
              }
            }
          } catch (err) {
            console.error(
              `An error occurred in onBackgroundEvent handler 🔴`,
              err,
            );
          }
        });
      }

      load();

      return () => unsubcsribeForeground?.();
      // Cleanup unsubscribes the foreground listener only: notifee exposes no
      // handle for onBackgroundEvent (single global handler by design), so this
      // effect must stay register-once — never add an unstable dep here.
    },
    [
      resetTimer,
      resetAllTimers,
      resetAllFinishedTimers,
      pauseTimer,
      resumeTimer,
      currentActivityRef,
    ],
  );
}
