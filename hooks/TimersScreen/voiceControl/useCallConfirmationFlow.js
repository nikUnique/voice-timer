import { callNumber, endCall } from "../../../utils/nativeHelpers";
import { hasPhrase, normalize } from "../../../utils/helpers";
import { toDativeVariants, toAccusativeVariants } from "../../../utils/ru_declension";
import {
  CALL_TIMEOUT,
  MINUTE_CALL_TIMEOUT,
  PHONE_TIMEOUT,
} from "../../../utils/config";
import {
  useContactsData,
  useRefsData,
  useSettingsData,
} from "../../../context/VoiceRecognizerContext";
import { useCommandFeedback } from "../../shared/useCommandFeedback";
import * as enSpeech from "../../../utils/en_speech";
import * as ruSpeech from "../../../utils/ru_speech";
import { useSpeak } from "../../shared/useSpeak";
import { NativeModules } from "react-native";

let callTimeout, callId;

export function useCallConfirmationFlow() {
  const {
    recognizedCommandRef,
    prevRecognizedCommandRef,
    commandsRef,
    isTimerSleepingRef,
  } = useRefsData();

  const { speak } = useSpeak();

  const { isVoiceFeedbackEnabled, permitAnswerCallsRef, language } =
    useSettingsData();
  const speech = language === "ru" ? ruSpeech : enSpeech;

  const { chimeThenSpeak } = useCommandFeedback();

  const { contacts } = useContactsData();

  function isCallCommand(command) {
    const { CALL, SHORT_CALL, MINUTE_CALL } = commandsRef?.current ?? {};
    return (
      hasPhrase(command, CALL) ||
      hasPhrase(command, SHORT_CALL) ||
      hasPhrase(command, MINUTE_CALL)
    );
  }

  // The "Make and answer calls with voice" switch in Settings. Read the ref at
  // dispatch time so flipping it takes effect on the next utterance. The
  // Commands screen already marks call, short call and minute call unavailable
  // when this is off, so the handlers have to agree with it or the screen is
  // lying.
  function isCallPermissionOff() {
    return permitAnswerCallsRef?.current !== true;
  }

  function findContact(command) {
    return contacts.find((contact) => {
      const variants = [
        contact.name,
        ...toDativeVariants(contact.name),
        ...toAccusativeVariants(contact.name),
      ];
      return variants.some((variant) => hasPhrase(command, normalize(variant)));
    });
  }

  async function startConfirmation() {
    const { CALL, SHORT_CALL, MINUTE_CALL } = commandsRef?.current ?? {};
    clearTimeout(callTimeout);

    if (
      !isCallCommand(recognizedCommandRef.current) ||
      !isVoiceFeedbackEnabled ||
      isCallPermissionOff() ||
      isTimerSleepingRef.current
    ) {
      if (isTimerSleepingRef.current) {
        prevRecognizedCommandRef.current = null;
      }
      return false;
    }

    const contactToCall = findContact(recognizedCommandRef.current);

    // if (!contactToCall) {
    //   await speak("I didn't recognize that contact.");
    //   return true;
    // }

    // The spoken example has to contain the command phrase exactly, because
    // handleYes matches it with hasPhrase against the command. "short call"
    // sits naturally inside "make a short call to" (and "minute call" inside
    // "make a minute call to"), but "call" cannot be lengthened the same way,
    // so the two halves are chosen separately. Longest phrase first: "minute
    // call" contains neither rival, but checking it last would be one
    // reorder away from a misroute, so specificity order is load-bearing.
    const isMinuteCall = hasPhrase(recognizedCommandRef.current, MINUTE_CALL);
    const isShortCall =
      !isMinuteCall && hasPhrase(recognizedCommandRef.current, SHORT_CALL);
    const action = isMinuteCall ? MINUTE_CALL : isShortCall ? SHORT_CALL : CALL;
    const wants =
      language === "ru"
        ? isMinuteCall
          ? "совершить минутный звонок"
          : isShortCall
            ? "совершить короткий звонок"
            : "позвонить"
        : isMinuteCall
          ? "make a minute call to"
          : isShortCall
            ? "make a short call to"
            : "call";
    await chimeThenSpeak(speech.callConfirm(wants, contactToCall.name, action));

    callTimeout = setTimeout(async function () {
      prevRecognizedCommandRef.current = null;
      await speak(speech.neverMindShort());
    }, CALL_TIMEOUT);

    prevRecognizedCommandRef.current = recognizedCommandRef.current;
    return true;
  }

  async function handleYes() {
    const { CALL, SHORT_CALL, MINUTE_CALL, YES } = commandsRef?.current ?? {};
    const command = recognizedCommandRef.current;
    const pending = prevRecognizedCommandRef.current;

    if (isTimerSleepingRef.current && isCallCommand(pending)) {
      clearTimeout(callTimeout);
      prevRecognizedCommandRef.current = null;
      return false;
    }

    if (
      !hasPhrase(command, YES) ||
      !isCallCommand(pending) ||
      !isVoiceFeedbackEnabled ||
      isCallPermissionOff() ||
      isTimerSleepingRef.current
    ) {
      return false;
    }

    clearTimeout(callTimeout);

    const contactToCall = findContact(pending);

    if (!contactToCall) {
      prevRecognizedCommandRef.current = null;
      await speak(speech.contactLost());
      return true;
    }

    const wasMinuteCall = hasPhrase(pending, MINUTE_CALL);
    const wasShortCall = !wasMinuteCall && hasPhrase(pending, SHORT_CALL);
    const actionWord = wasMinuteCall
      ? MINUTE_CALL
      : wasShortCall
        ? SHORT_CALL
        : CALL;

    const confirmsAction = hasPhrase(command, actionWord);
    const confirmsName = [
      contactToCall.name,
      ...toDativeVariants(contactToCall.name),
      ...toAccusativeVariants(contactToCall.name),
    ].some((variant) => hasPhrase(command, normalize(variant)));

    if (!confirmsAction || !confirmsName) {
      prevRecognizedCommandRef.current = null;
      await speak(speech.callCancelled());
      return true;
    }

    const action =
      language === "ru"
        ? wasMinuteCall
          ? "Звоню на минуту"
          : wasShortCall
            ? "Звоню ненадолго"
            : "Звоню"
        : wasMinuteCall
          ? "Making a minute call to"
          : wasShortCall
            ? "Making a short call to"
            : "Calling";

    await chimeThenSpeak(speech.callStarted(action, contactToCall.name));
    callNumber(contactToCall.phoneNumber);

    clearTimeout(callId);
    const autoHangupTimeout = wasMinuteCall
      ? MINUTE_CALL_TIMEOUT
      : wasShortCall
        ? PHONE_TIMEOUT
        : null;
    if (autoHangupTimeout !== null) {
      callId = setTimeout(async function () {
        const isMicInUseByOtherApp =
          await NativeModules.AudioFocusModule.isMicInUse();
        console.log(isMicInUseByOtherApp, "Is mic in use?");

        endCall();
      }, autoHangupTimeout);
    }

    prevRecognizedCommandRef.current = null;
    return true;
  }

  async function handleNo() {
    const { NO } = commandsRef?.current ?? {};
    if (
      !hasPhrase(recognizedCommandRef.current, NO) ||
      !isCallCommand(prevRecognizedCommandRef.current) ||
      isCallPermissionOff() ||
      isTimerSleepingRef.current
    ) {
      return false;
    }

    clearTimeout(callTimeout);
    prevRecognizedCommandRef.current = null;
    await speak(speech.callCancelled());
    return true;
  }

  return { startConfirmation, handleYes, handleNo };
}
