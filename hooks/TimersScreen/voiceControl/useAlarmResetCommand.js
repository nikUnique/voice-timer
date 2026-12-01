import {
  useRecognizerData,
  useRefsData,
  useSettingsData,
} from "../../../context/VoiceRecognizerContext";
import { resetTimerEmitter } from "../../../utils/EventEmitter";
import { STOP as DEFAULT_STOP } from "../../../utils/en_commands";
import { formatRingingResetSpeech, hasPhrase } from "../../../utils/helpers";
import { useCommandFeedback } from "../../shared/useCommandFeedback";

export function useAlarmResetCommand() {
  const { alertingTimerNamesRef } = useRecognizerData();
  const { secretIdentifierRef, recognizedCommandRef, commandsRef } =
    useRefsData();
  const { language } = useSettingsData();

  const { chimeThenSpeak } = useCommandFeedback();

  async function handleResetAlarm() {
    const { STOP_FINISHED } = commandsRef?.current ?? {};
    const identifier = secretIdentifierRef.current
      ?.split(" ")
      .slice(2, -1)
      .join(" ");
    const target = `${STOP_FINISHED} ${identifier}`;

    if (!hasPhrase(recognizedCommandRef.current, target)) return;

    await chimeThenSpeak(
      formatRingingResetSpeech(alertingTimerNamesRef.current, language),
    );

    alertingTimerNamesRef.current?.forEach((alertingTimer) =>
      resetTimerEmitter.emit(`${DEFAULT_STOP} ${alertingTimer}`),
    );
  }

  return { handleResetAlarm };
}
