import { useRefsData, useSettingsData } from "../../../context/VoiceRecognizerContext";
import { hasPhrase } from "../../../utils/helpers";
import { emitter } from "../../../utils/EventEmitter";
import { useCommandFeedback } from "../../shared/useCommandFeedback";
import * as enSpeech from "../../../utils/en_speech";
import * as ruSpeech from "../../../utils/ru_speech";

export function useTimerSleepCommands({ onSleepStateChange } = {}) {
  const { recognizedCommandRef, isTimerSleepingRef, commandsRef } =
    useRefsData();
  const { language } = useSettingsData();
  const speech = language === "ru" ? ruSpeech : enSpeech;

  const { chimeThenSpeak } = useCommandFeedback();

  function handleGoSleep() {
    const { TIMER_GO_SLEEP } = commandsRef?.current ?? {};
    if (
      !hasPhrase(recognizedCommandRef.current, TIMER_GO_SLEEP) ||
      isTimerSleepingRef.current
    )
      return;
    chimeThenSpeak(speech.timerAppWentToSleep());
    isTimerSleepingRef.current = true;
    onSleepStateChange?.(true);
    emitter.emit("timerSleepChange", true);
  }

  function handleWakeUp() {
    const { TIMER_WAKE_UP } = commandsRef?.current ?? {};
    if (
      !hasPhrase(recognizedCommandRef.current, TIMER_WAKE_UP) ||
      !isTimerSleepingRef.current
    )
      return;
    chimeThenSpeak(speech.timerReady());
    isTimerSleepingRef.current = false;
    onSleepStateChange?.(false);
    emitter.emit("timerSleepChange", false);
  }

  return { handleGoSleep, handleWakeUp };
}
