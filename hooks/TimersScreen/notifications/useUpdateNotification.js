import notifee from "@notifee/react-native";
import { useCallback } from "react";
import { AppState, NativeModules } from "react-native";

import {
  useRefsData,
  useSettingsData,
} from "../../../context/VoiceRecognizerContext";
import i18n from "../../../src/i18n";
import {
  getSharedObject,
  updateSharedObject,
} from "../../../utils/sharedVariables";

import { useNotification } from "../../shared/useNotification";

let timersLabel;

export function useUpdateNotification({
  timeoutRef,
  name,
  timeLabelRef,
  isPausedRef,
}) {
  const {
    leastTimeTimerRef,
    workingTimersRef,
    notificationTitleRef,
    alertingTimerNamesRef,
    ongoingNotificationLabelRef,
  } = useRefsData();
  const { language } = useSettingsData();

  const { onCreateTriggerNotification, onUpdateNotification } =
    useNotification();

  const pauseListener = useCallback(
    function () {
      clearTimeout(timeoutRef.current);
      setTimeout(function () {
        clearTimeout(timeoutRef.current);
      }, 100);

      isPausedRef.current = true;
      timeoutRef.current = null;
    },
    [isPausedRef, timeoutRef],
  );

  const updatePersistentNotification = useCallback(
    async function ({ title, body, time }) {
      try {
        const isAppActive = AppState.currentState === "active";

        const isTimeUp = +time <= 0 || time <= -1;

        const isPhoneLocked =
          await NativeModules.NativeUtilsModule.isPhoneLocked();

        if (isTimeUp) {
          let newBody = i18n.t("notifications.completeWithName", {
            lng: language,
            name,
          });

          if (getSharedObject().alertingTimerNames.length > 1) {
            const alertingCount = getSharedObject().alertingTimerNames.length;
            newBody = i18n.t("notifications.multipleComplete", {
              lng: language,
              count: alertingCount,
            });
          }

          if (isPhoneLocked) {
            NativeModules.NativeUtilsModule.permitShowingWhenLocked();
          }

          await onCreateTriggerNotification(title, newBody, name);
        }

        if (isTimeUp) return;

        if (isAppActive) return;

        const displayedNotifications =
          await notifee.getDisplayedNotifications();

        const isNotificationActive = displayedNotifications.some(
          (not) => not.id === "92901",
        );

        let canUpdateNotification =
          title && notificationTitleRef?.current !== title && !isAppActive;

        if (!canUpdateNotification) {
          canUpdateNotification = !isNotificationActive && !isAppActive;
        }

        if (canUpdateNotification) {
          await onUpdateNotification(title, body, name);
          notificationTitleRef.current = title;
        }
      } catch (err) {
        console.error(
          `An error occurred in updatePersistentNotification function 🔴`,
          err,
        );
      }
    },
    [
      name,
      language,
      notificationTitleRef,
      onCreateTriggerNotification,
      onUpdateNotification,
    ],
  );

  const updateTimerLabel = useCallback(
    function () {
      try {
        if (!leastTimeTimerRef.current) return;
        const rawTimeLeft = leastTimeTimerRef.current?.timeLeft;
        const seconds = Number.isFinite(+rawTimeLeft) ? +rawTimeLeft : 0;

        let basicLabel =
          language === "ru"
            ? `${seconds >= 3600 ? Math.floor(seconds / 3600) + "ч" : ""} ${seconds >= 60 ? (Math.floor(seconds / 60) % 60) + "м" : ""}`.trim()
            : `${seconds >= 3600 ? Math.floor(seconds / 3600) + "h" : ""} ${seconds >= 60 ? (Math.floor(seconds / 60) % 60) + "m" : ""}`.trim();

        const activeCount =
          workingTimersRef.current?.length -
          alertingTimerNamesRef.current?.length;
        const timerWord =
          language === "ru"
            ? activeCount % 10 === 1 && activeCount % 100 !== 11
              ? "таймер"
              : activeCount % 10 >= 2 &&
                  activeCount % 10 <= 4 &&
                  !(activeCount % 100 >= 12 && activeCount % 100 <= 14)
                ? "таймера"
                : "таймеров"
            : activeCount === 1
              ? "timer"
              : "timers";
        timersLabel = `${activeCount} ${timerWord}`;

        updateSharedObject({ timersLabel });

        if (
          workingTimersRef.current?.length -
            alertingTimerNamesRef.current?.length ===
          1
        ) {
          timersLabel =
            language === "ru"
              ? `Таймер: ${leastTimeTimerRef.current?.timerName}`
              : leastTimeTimerRef.current?.timerName;
          updateSharedObject({ timersLabel });
        }

        if (
          leastTimeTimerRef.current?.timeLeft > 60 &&
          leastTimeTimerRef.current?.timerName
        ) {
          timeLabelRef.current =
            language === "ru"
              ? `Осталось ${basicLabel}`
              : `${basicLabel} remains`;
        }

        const isLessThenMinuteRemains =
          Math.floor(leastTimeTimerRef.current?.timeLeft) <= 60 &&
          Math.floor(leastTimeTimerRef.current?.timeLeft) > 0 &&
          !isPausedRef.current &&
          leastTimeTimerRef.current?.timerName;

        if (isLessThenMinuteRemains) {
          timeLabelRef.current = i18n.t("notifications.lessThanMinute", {
            lng: language,
          });
        }

        const activeTimersNumber =
          workingTimersRef.current?.length -
          alertingTimerNamesRef.current?.length;

        timeLabelRef.current = `${timeLabelRef.current} ${
          activeTimersNumber === 1 || workingTimersRef.current?.length === 1
            ? ""
            : `(${name})`
        }`;

        if (leastTimeTimerRef.current?.isPaused === true) {
          timeLabelRef.current =
            language === "ru"
              ? `На паузе, осталось ${leastTimeTimerRef.current?.timeLeft >= 60 ? basicLabel : "меньше минуты"}`
              : `Paused with ${leastTimeTimerRef.current?.timeLeft >= 60 ? basicLabel : "less then a minute"} remaining`;
        }

        if (
          leastTimeTimerRef.current?.timeLeft <= 0 &&
          alertingTimerNamesRef.current.length === 1
        ) {
          timeLabelRef.current =
            language === "ru" ? "Время вышло" : `Time's up`;
        }

        if (
          leastTimeTimerRef.current?.timeLeft <= 0 &&
          alertingTimerNamesRef.current.length > 1
        ) {
          timeLabelRef.current =
            language === "ru"
              ? `Время вышло (${leastTimeTimerRef.current?.timerName})`
              : `Time's up (${leastTimeTimerRef.current?.timerName})`;
        }

        if (
          leastTimeTimerRef.current?.timeLeft > 0 &&
          leastTimeTimerRef.current?.timerName === name
        ) {
          ongoingNotificationLabelRef.current = timeLabelRef?.current;
        }
      } catch (error) {
        console.error(`An error occurred in updateTimerLabel function`, error);
      }
    },
    [
      alertingTimerNamesRef,
      isPausedRef,
      leastTimeTimerRef,
      name,
      language,
      ongoingNotificationLabelRef,
      timeLabelRef,
      workingTimersRef,
    ],
  );

  return {
    pauseListener,
    updatePersistentNotification,
    updateTimerLabel,
  };
}
