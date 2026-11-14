import { useCallback, useEffect } from "react";

import { useRefsData } from "../../../context/VoiceRecognizerContext";
import {
  getRunningTimerCounts,
  isAlarmTimer,
} from "../../../utils/helpers";
import {
  MAX_HISTORY,
  MAX_RUNNING_ALARMS,
  MAX_RUNNING_TIMERS,
} from "../../../utils/config";
import { emitter } from "../../../utils/EventEmitter";
import { setItemInStorage } from "../../../utils/helpers";
import {
  getSharedObject,
  updateSharedObject,
} from "../../../utils/sharedVariables";
import { useUpdateControlButtons } from "./useUpdateControlButtons";

export function useStartTimer({
  isActive,
  timeLeftRef,
  setIsActive,
  setIsReset,
  setIsPaused,
  timerIsActiveRef,
  timerStartedRef,
  soundIsPlayedRef,
  isPausedRef,
  startNewTimerRef,
  activateTimerRef,
  pauseTimerRef,
  resumeTimerRef,
  timerStateRef,
  time,
  name,
  type,
  index,
  updateLeastTimer,
  updatePersistentNotification,
  updateTimerLabel,
  pauseListener,
  updateTime,
  isPaused,
}) {
  const {
    workingTimersRef,
    freshlyCreatedTimerRef,
    lastTimerStartedRef,
    setTimersHistory,
    timers,
  } = useRefsData();

  const { updateControlButtons } = useUpdateControlButtons({
    isActive,
    isPaused,
  });

  const startTimer = useCallback(
    async function (repeat) {
      try {
        const isFreshlyConfigured =
          freshlyCreatedTimerRef.current?.name === name &&
          Date.now() - freshlyCreatedTimerRef.current?.createdAt < 3000;

        if (
          (!isActive || repeat) &&
          (timeLeftRef.current > 0 || isFreshlyConfigured)
        ) {
          const runningCounts = getRunningTimerCounts(
            timers,
            workingTimersRef.current,
          );
          const isAlarm = isAlarmTimer({ name, type });
          const atCapacity = isAlarm
            ? runningCounts.alarms >= MAX_RUNNING_ALARMS
            : runningCounts.timers >= MAX_RUNNING_TIMERS;
          if (atCapacity) {
            console.log("You have reached the maximum number of active timers.");
            return;
          }

          if (isFreshlyConfigured) {
            timeLeftRef.current = time;
          }

          setIsActive(true);
          setIsReset(false);
          updateControlButtons(true, false);
          setIsPaused(false);

          setTimersHistory((cur) => [
            {
              id: Math.random() + Date.now(),
              label: name,
              time,
              duration: time - timeLeftRef.current,
              startTime: new Date(),
            },
            ...cur,
          ]);

          timerIsActiveRef.current = true;

          if (freshlyCreatedTimerRef.current?.name === name) {
            timerStartedRef.current = lastTimerStartedRef.current;
          }

          if (freshlyCreatedTimerRef.current?.name !== name) {
            timerStartedRef.current = Date.now();
          }

          timeLeftRef.current = time;
          soundIsPlayedRef.current = false;
          isPausedRef.current = false;
          timerStateRef.current = "running";
          updateSharedObject({
            runningTimerNames: [
              ...new Set([...getSharedObject().runningTimerNames, name]),
            ],
            timers: [
              {
                id: Math.random() + Date.now(),
                label: name,
                duration: time - timeLeftRef.current,
                time,
                startTime: new Date(),
              },
              ...getSharedObject().timers,
            ],
          });

          setItemInStorage("timerHistory", getSharedObject().timers);

          if (getSharedObject().timers.length > MAX_HISTORY) {
            updateSharedObject({
              timers: getSharedObject().timers.slice(0, MAX_HISTORY),
            });

            setTimersHistory(getSharedObject().timers.slice(0, MAX_HISTORY));
          }

          if (!workingTimersRef.current?.includes(name)) {
            workingTimersRef.current = [...workingTimersRef.current, name];
          }

          updateLeastTimer();
          updateTimerLabel(true);

          emitter.all.delete(`pause-${name}`);
          emitter.on(`pause-${name}`, pauseListener);

          emitter.all.delete(`updateNotification-${name}`);
          emitter.on(
            `updateNotification-${name}`,
            updatePersistentNotification,
          );

          emitter.all.delete(`pauseBackground-${name}`);
          emitter.on(`pauseBackground-${name}`, pauseTimerRef.current);

          emitter.all.delete(`resumeBackground-${name}`);
          emitter.on(`resumeBackground-${name}`, resumeTimerRef.current);

          setItemInStorage("workingTimers", workingTimersRef.current);

          startNewTimerRef.current = true;

          await updateTime();

          setTimeout(function () {
            setItemInStorage(`timerState-${name}`, {
              timerState: timerStateRef.current,
              name: name,
            });

            setItemInStorage(`timerStarted-${name}`, {
              timeStarted: timerStartedRef.current,
              name: name,
              timePaused: null,
            });
          }, 1000);

          activateTimerRef.current(index);
        }
      } catch (error) {
        console.error(`An error happened in the startTimer function 🤩`, error);
      }
    },
    [
      isActive,
      timeLeftRef,
      workingTimersRef,
      setIsActive,
      setIsReset,
      updateControlButtons,
      setIsPaused,
      setTimersHistory,
      timerIsActiveRef,
      freshlyCreatedTimerRef,
      name,
      time,
      soundIsPlayedRef,
      isPausedRef,
      timerStateRef,
      updateLeastTimer,
      updateTimerLabel,
      pauseListener,
      updatePersistentNotification,
      pauseTimerRef,
      resumeTimerRef,
      startNewTimerRef,
      updateTime,
      activateTimerRef,
      index,
      timerStartedRef,
      lastTimerStartedRef,
      timers,
      type,
    ],
  );

  useEffect(
    function () {
      async function load() {
        if (
          Date.now() - freshlyCreatedTimerRef.current?.createdAt < 3000 &&
          name === freshlyCreatedTimerRef.current?.name
        ) {
          startTimer();
          freshlyCreatedTimerRef.current = null;
        }
      }

      load();
    },
    [freshlyCreatedTimerRef, name, startTimer],
  );

  return { startTimer };
}
