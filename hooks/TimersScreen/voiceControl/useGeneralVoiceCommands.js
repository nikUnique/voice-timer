import { useEffect, useLayoutEffect, useRef } from "react";

import {
  useRecognizerData,
  useRefsData,
} from "../../../context/VoiceRecognizerContext";

import { useAlarmCommand } from "./useAlarmCommand";
import { useAlarmResetCommand } from "./useAlarmResetCommand";
import { useCallConfirmationFlow } from "./useCallConfirmationFlow";
import { useMediaCommands } from "./useMediaCommands";
import { useReportCommands } from "./useReportCommands";
import { useTimerSleepBlocking } from "./useTimerSleepBlocking";
import { useTimerSleepCommands } from "./useTimerSleepCommands";
import { useVolumeCommands } from "./useVolumeCommands";

export function useGeneralVoiceCommands({
  pauseMedia,
  resumeMedia,
  onTimerSleepChange,
  lastCommandRef,
}) {
  const { recognizedTime } = useRecognizerData();
  const {
    recognizedCommandRef,
    prevRecognizedCommandRef,
    isMediaPlayingRef,
    isTimerSleepingRef,
    commandsRef,
  } = useRefsData();

  const { isTimerSleepBlocking } = useTimerSleepBlocking();

  const media = useMediaCommands({
    pauseMedia,
    resumeMedia,
  });

  const callFlow = useCallConfirmationFlow();

  const volume = useVolumeCommands();

  const timerSleep = useTimerSleepCommands({
    onSleepStateChange: onTimerSleepChange,
  });

  const alarmReset = useAlarmResetCommand();
  const alarm = useAlarmCommand({ lastCommandRef });

  const report = useReportCommands();

  const latestRef = useRef(null);

  useLayoutEffect(function syncLatest() {
    latestRef.current = {
      isTimerSleepBlocking,
      media,
      callFlow,
      volume,
      timerSleep,
      alarmReset,
      alarm,
      report,
    };
  });

  useEffect(
    function () {
      async function load() {
        const { STOP_MEDIA, ANSWER_CALL } = commandsRef?.current ?? {};

        const {
          isTimerSleepBlocking,
          media,
          callFlow,
          volume,
          timerSleep,
          alarmReset,
          alarm,
          report,
        } = latestRef.current;

        await media.refreshMediaState();
        await media.handleStopMedia();

        media.handleSkip();

        if (
          isMediaPlayingRef.current &&
          !recognizedCommandRef.current?.includes(STOP_MEDIA) &&
          !recognizedCommandRef.current?.includes(ANSWER_CALL)
        ) {
          recognizedCommandRef.current = null;
          return;
        }

        await media.handlePlayMedia();
        media.handleAnswerCall();
        await alarmReset.handleResetAlarm();

        if (isTimerSleepBlocking()) {
          if (isTimerSleepingRef.current) {
            prevRecognizedCommandRef.current = null;
          }
          recognizedCommandRef.current = null;
          return;
        }

        await alarm.handleSetAlarm();

        if (await callFlow.handleYes()) return;
        if (await callFlow.handleNo()) return;
        if (await callFlow.startConfirmation()) return;

        prevRecognizedCommandRef.current = recognizedCommandRef.current;

        timerSleep.handleGoSleep();
        timerSleep.handleWakeUp();
        await volume.handleVolumeUp();
        await volume.handleVolumeDown();
        report.handleTimeReport();
        await report.handleStatusReport();

        recognizedCommandRef.current = null;
      }

      load().catch((error) => {
        console.error("useGeneralVoiceCommands load() failed:", error);
      });
    },
    [
      commandsRef,
      isMediaPlayingRef,
      isTimerSleepingRef,
      prevRecognizedCommandRef,
      recognizedCommandRef,
      recognizedTime,
    ],
  );
}
