import { NativeModules } from "react-native";
import { useRefsData, useSettingsData } from "../../../context/VoiceRecognizerContext";
import { SKIP_DOUBLE_UTTERANCE_WINDOW_MS } from "../../../utils/config";
import { hasPhrase, normalize } from "../../../utils/helpers";
import { useCommandFeedback } from "../../shared/useCommandFeedback";
import { useSound } from "../../shared/useSound";
import * as enSpeech from "../../../utils/en_speech";
import * as ruSpeech from "../../../utils/ru_speech";

// Skip commands change the track in another app, so a single utterance is
// not enough: the same skip must be said twice in a row (either stated
// twice in one utterance, or repeated as the next skip utterance within
// the window) before anything happens. A lone utterance only arms the
// command. This mirrors the module-level pending call confirmation.
let pendingSkip = null;

function countPhraseOccurrences(text, phrase) {
  const normalizedText = normalize(text);
  const normalizedPhrase = normalize(phrase);

  if (!normalizedText || !normalizedPhrase) return 0;

  const paddedText = ` ${normalizedText} `;
  const paddedPhrase = ` ${normalizedPhrase} `;
  let count = 0;
  let index = paddedText.indexOf(paddedPhrase);

  while (index !== -1) {
    count += 1;
    index = paddedText.indexOf(paddedPhrase, index + 1);
  }

  return count;
}

export function useMediaCommands({ pauseMedia, resumeMedia }) {
  const { recognizedCommandRef, isMediaPlayingRef, commandsRef } =
    useRefsData();

  const {
    isHeadsetBroken,
    isSkipCommandsEnabledRef,
    rewindSecondsRef,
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
    const { SKIP_NEXT, SKIP_BACK, REWIND } = commandsRef?.current ?? {};
    if (!isMediaPlayingRef.current || !isSkipCommandsEnabledRef.current) {
      pendingSkip = null;
      return;
    }

    const command = recognizedCommandRef.current;
    const now = Date.now();
    const isPendingFresh =
      pendingSkip !== null &&
      now - pendingSkip.at <= SKIP_DOUBLE_UTTERANCE_WINDOW_MS;
    const pendingKind = isPendingFresh ? pendingSkip.kind : null;

    const skips = [
      {
        kind: "next",
        phrase: SKIP_NEXT,
        run: function () {
          NativeModules.NativeUtilsModule.skipNext();
          chimeThenSpeak(speech.nextShort());
        },
      },
      {
        kind: "back",
        phrase: SKIP_BACK,
        run: function () {
          NativeModules.NativeUtilsModule.skipPrevious();
          chimeThenSpeak(speech.previousShort());
        },
      },
      {
        kind: "rewind",
        phrase: REWIND,
        run: async function () {
          // Fixed seek via the active media session when notification
          // access is granted; otherwise the player interprets the key.
          const seeked =
            await NativeModules.NativeUtilsModule.rewindSeekBack(
              rewindSecondsRef.current,
            ).catch(() => false);
          if (!seeked) {
            NativeModules.NativeUtilsModule.rewindKey();
          }
          chimeThenSpeak(speech.rewindShort());
        },
      },
    ];

    let sawSkipPhrase = false;

    for (const skip of skips) {
      if (!hasPhrase(command, skip.phrase)) continue;
      sawSkipPhrase = true;

      const statedTwice = countPhraseOccurrences(command, skip.phrase) >= 2;
      const repeatedPending = pendingKind === skip.kind;

      if (statedTwice || repeatedPending) {
        pendingSkip = null;
        skip.run();
      } else {
        // First utterance only: arm this direction, execute nothing.
        pendingSkip = { kind: skip.kind, at: now };
      }
    }

    // Opportunistic cleanup only: expiry itself is enforced above via
    // isPendingFresh/pendingKind, so a stale armed direction can never
    // trigger. Here we just drop an already-expired pendingSkip when an
    // unrelated utterance arrives; a still-fresh one is left untouched.
    if (!sawSkipPhrase && !isPendingFresh) {
      pendingSkip = null;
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
