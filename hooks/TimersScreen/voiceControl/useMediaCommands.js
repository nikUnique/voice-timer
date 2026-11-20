import { NativeModules } from "react-native";
import { useRefsData, useSettingsData } from "../../../context/VoiceRecognizerContext";
import { hasPhrase } from "../../../utils/helpers";
import { useCommandFeedback } from "../../shared/useCommandFeedback";
import { useSound } from "../../shared/useSound";
import * as enSpeech from "../../../utils/en_speech";
import * as ruSpeech from "../../../utils/ru_speech";

export function useMediaCommands({ pauseMedia, resumeMedia }) {
  const { recognizedCommandRef, isMediaPlayingRef, commandsRef } =
    useRefsData();

  const {
    isHeadsetBroken,
    isSkipCommandsEnabledRef,
    permitAnswerCallsRef,
    successSound,
    language,
  } = useSettingsData();

  const speech = language === "ru" ? ruSpeech : enSpeech;

  const { chimeThenSpeak } = useCommandFeedback();

  const { playSoundGeneral } = useSound();

  async function refreshMediaState() {
    isMediaPlayingRef.current =
      await NativeModules.AudioFocusModule.isMediaPlaying();
  }

  async function handleStopMedia() {
    const { STOP_MEDIA } = commandsRef?.current ?? {};
    if (!isMediaPlayingRef.current) return;
    if (!hasPhrase(recognizedCommandRef.current, STOP_MEDIA)) return;

    if (!isHeadsetBroken) {
      await NativeModules.NativeUtilsModule.pressHeadsetButton();
      pauseMedia();
      return;
    }

    NativeModules.AudioFocusModule.requestMediaAudioFocus(async (granted) => {
      if (granted) pauseMedia();
    });
  }

  function handleSkip() {
    const { SKIP_NEXT, SKIP_BACK } = commandsRef?.current ?? {};
    if (!isMediaPlayingRef.current || !isSkipCommandsEnabledRef.current) return;

    if (hasPhrase(recognizedCommandRef.current, SKIP_NEXT)) {
      NativeModules.NativeUtilsModule.skipNext();
      chimeThenSpeak(speech.nextShort());
    }

    if (hasPhrase(recognizedCommandRef.current, SKIP_BACK)) {
      NativeModules.NativeUtilsModule.skipPrevious();
      chimeThenSpeak(speech.previousShort());
    }
  }

  async function handlePlayMedia() {
    const { PLAY_MEDIA } = commandsRef?.current ?? {};
    if (isMediaPlayingRef.current) return;
    if (!hasPhrase(recognizedCommandRef.current, PLAY_MEDIA)) return;

    await resumeMedia();

    if (isHeadsetBroken) {
      await NativeModules.AudioFocusModule.releaseMediaAudioFocus();
    } else {
      await NativeModules.NativeUtilsModule.pressHeadsetButton();
    }
  }

  function handleAnswerCall() {
    const { ANSWER_CALL } = commandsRef?.current ?? {};
    // Same switch as call and phone: it is labelled "Make and answer calls with
    // voice", so answering is off with the rest of them.
    if (permitAnswerCallsRef?.current !== true) return;

    if (hasPhrase(recognizedCommandRef.current, ANSWER_CALL)) {
      playSoundGeneral({ fileName: successSound, shouldStop: false });
      NativeModules.NativeUtilsModule.answerCall();
    }
  }

  return {
    refreshMediaState,
    handleStopMedia,
    handleSkip,
    handlePlayMedia,
    handleAnswerCall,
  };
}
