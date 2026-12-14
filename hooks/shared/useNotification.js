import notifee, {
  AndroidCategory,
  AndroidImportance,
  TriggerType,
} from "@notifee/react-native";

import { useCallback } from "react";
import { AppState, NativeModules } from "react-native";

import { useRefsData, useSettingsData } from "../../context/VoiceRecognizerContext";
import i18n from "../../src/i18n";
import { emitter } from "../../utils/EventEmitter";
import { getSharedObject } from "../../utils/sharedVariables.js";

let stopServiceTimeout;

export function useNotification() {
  const {
    notificationIdRef,
    workingTimersRef,
    leastTimeTimerRef,
    alertingTimerNamesRef,
  } = useRefsData();
  const { language } = useSettingsData();

  const onCreateTriggerNotification = useCallback(
    async function onCreateTriggerNotification(title, body, timerName) {
      try {
        if (!title) return;

        const date = new Date(Date.now() + 1000);

        const trigger = {
          type: TriggerType.TIMESTAMP,
          timestamp: date.getTime(),
        };

        let isPhoneLocked =
          await NativeModules.NativeUtilsModule.isPhoneLocked();

        emitter.emit(`updateList`);

        let notificationCategory = AndroidCategory.CALL;

        if (
          getSharedObject().alertingTimerNames.length > 1 &&
          !isPhoneLocked &&
          AppState.currentState === "active"
        ) {
          notificationCategory = AndroidCategory.SERVICE;
        }

        const selectedChannelId =
          AppState.currentState === "active" && !isPhoneLocked;

        await notifee.createTriggerNotification(
          {
            id: "ALARM_NOTIFICATION",
            title,
            body,

            android: {
              channelId: selectedChannelId
                ? "channel-with-silent-mode"
                : "full-screen-channel",
              category: notificationCategory,
              importance: AndroidImportance.HIGH,
              autoCancel: false,

              showChronometer: true,
              ongoing: true,
              lightUpScreen: true,
              smallIcon: "ic_launcher_notification",
              color: "#edf2ff",

              fullScreenAction: {
                id: "default",
                launchActivity: "default",
              },

              actions: [
                {
                  title:
                    alertingTimerNamesRef.current.length > 1
                      ? i18n.t("notifications.stopAll", { lng: language })
                      : i18n.t("notifications.stop", { lng: language }),
                  pressAction: {
                    id: "resetAllFinishedTimers",
                  },
                },
              ],
            },

            data: {
              timerName,
            },
          },
          trigger,
        );
      } catch (err) {
        console.error(
          `An error occurred in onCreateTriggerNotification function 🔴`,
          err,
        );
      }
    },
    [alertingTimerNamesRef, language],
  );

  const onUpdateNotification = useCallback(
    async function onUpdateNotification(title, body, timerName, recursive) {
      try {
        clearTimeout(stopServiceTimeout);

        if (!title) {
          return;
        }

        if (!workingTimersRef.current?.length) {
          return;
        }

        if (
          workingTimersRef.current.length &&
          workingTimersRef.current.length -
            alertingTimerNamesRef.current.length ===
            0
        ) {
          return;
        }

        let actions = workingTimersRef.current.length > 1 && [
          {
            title: i18n.t("notifications.resetAll", { lng: language }),
            pressAction: {
              id: "resetAllTimers",
            },
          },
        ];

        const sum =
          workingTimersRef.current.length -
          alertingTimerNamesRef.current.length;

        const isTimerPaused = leastTimeTimerRef.current?.isPaused === true;

        if (
          (workingTimersRef.current.length === 1 || sum === 1) &&
          leastTimeTimerRef.current?.timeLeft > 0 &&
          isTimerPaused
        ) {
          actions = [
            {
              title: i18n.t("notifications.resume", { lng: language }),
              pressAction: {
                id: "resumeTimer",
              },
            },
            {
              title: i18n.t("notifications.reset", { lng: language }),
              pressAction: {
                id: "resetTimer",
              },
            },
          ];
        }

        if (
          (workingTimersRef.current.length === 1 ||
            workingTimersRef.current.length -
              alertingTimerNamesRef.current.length ===
              1) &&
          !isTimerPaused
        ) {
          actions = [
            {
              title: i18n.t("notifications.pause", { lng: language }),
              pressAction: {
                id: "pauseTimer",
              },
            },
          ];
        }

        const isOneTimerPaused =
          leastTimeTimerRef.current?.isPaused &&
          workingTimersRef.current.length === 1;

        if (isOneTimerPaused && !recursive) {
          stopServiceTimeout = setTimeout(function () {
            if (!workingTimersRef.current.length) return;
            if (AppState.currentState === "active") return;
          }, 5000);
        }

        await notifee.displayNotification({
          ...(notificationIdRef.current && { id: notificationIdRef.current }),

          title,
          body,
          android: {
            color: "#edf2ff",
            channelId: "channel-with-silent-mode",
            category: AndroidCategory.ALARM,
            importance: AndroidImportance.DEFAULT,
            autoCancel: false,
            smallIcon: isTimerPaused
              ? "ic_launcher_notification_pause"
              : "ic_launcher_notification",

            ...(actions && { actions }),

            pressAction: {
              id: "default",
              launchActivity: "default",
            },
          },
          data: {
            timerName,
          },
        });
      } catch (err) {
        console.error(
          `An error occurred in onUpdateNotification function 🔴`,
          err,
        );
      }
    },
    [
      alertingTimerNamesRef,
      language,
      leastTimeTimerRef,
      notificationIdRef,
      workingTimersRef,
    ],
  );

  return { onCreateTriggerNotification, onUpdateNotification };
}
