import { useRefsData, useSettingsData } from "../../../context/VoiceRecognizerContext";
import {
  formatStatusSpeech,
  getTimePhrase,
  hasPhrase,
} from "../../../utils/helpers";
import { getSharedObject } from "../../../utils/sharedVariables";
import { updatePausedTimerNames } from "../../../utils/storageHelpers";
import { useCommandFeedback } from "../../shared/useCommandFeedback";

export function useReportCommands() {
  const { recognizedCommandRef, commandsRef } = useRefsData();
  const { language } = useSettingsData();

  const { chimeThenSpeak } = useCommandFeedback();

  function handleTimeReport() {
    const { TIME } = commandsRef?.current ?? {};
    if (!hasPhrase(recognizedCommandRef.current, TIME)) return;
    chimeThenSpeak(getTimePhrase(new Date(), language));
  }

  async function handleStatusReport() {
    const { STATUS_REPORT } = commandsRef?.current ?? {};
    if (!hasPhrase(recognizedCommandRef.current, STATUS_REPORT)) return;
    await updatePausedTimerNames();
    chimeThenSpeak(
      formatStatusSpeech(
        getSharedObject()?.runningTimerNames,
        getSharedObject()?.pausedTimerNames,
        getSharedObject()?.alertingTimerNames,
        language,
      ),
    );
  }

  return { handleTimeReport, handleStatusReport };
}
