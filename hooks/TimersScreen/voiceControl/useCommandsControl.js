import { useCallback, useEffect, useRef } from "react";
import { Animated, NativeModules, PermissionsAndroid } from "react-native";
import {
  useRecognizerData,
  useRefsData,
  useSettingsData,
} from "../../../context/VoiceRecognizerContext";
import { ensureBluetoothPermission, normalize } from "../../../utils/helpers";
import { voskModelMutex } from "../../../utils/voskModelMutex";

const FADE_DURATION = 500;
const HOLD_DURATION = 5000;

export function useCommandsControl({
  fadeAnimationRefCur,
  vosk,
  setIsReady,
  isReadyRef,
  setIsRecognizing,
  isReady,
  setResult,
}) {
  const {
    voiceEnabled,
    bluetoothHeadsetMicEnabledRef,
    language,
    setLanguage,
    setIsLanguageInitializing,
  } = useSettingsData();
  const { dynamicGrammar, setRecognizedCommand, setRecognizedTime } =
    useRecognizerData();

  const {
    recognizedCommandRef,
    setIsListening,
    isListeningRef,
    resultEventRef,
    currentSpeechRef,
  } = useRefsData();

  // Keep a handle on the running fade sequence so a newly recognized command
  // can stop it. Without this, two sequences animate the same value at once
  // and the banner follows the oldest one's schedule instead of the latest.
  const fadeAnimationRef = useRef(null);
  // Tracks whether the banner is currently on screen. Preferred over reading
  // the Animated.Value directly, since __getValue is private API and warns
  // when the value is driven natively.
  const isVisibleRef = useRef(false);

  const fadeInAndOut = useCallback(
    function () {
      if (!recognizedCommandRef.current) return;

      // A new command restarts the 5s window: stop the in-flight sequence so
      // its pending fade-out never fires.
      fadeAnimationRef.current?.stop();

      const wasVisible = isVisibleRef.current;
      isVisibleRef.current = true;

      fadeAnimationRef.current = Animated.sequence([
        // Already on screen from an earlier command: snap straight back to full
        // opacity instead of re-fading in, which would flash.
        Animated.timing(fadeAnimationRefCur, {
          toValue: 1,
          duration: wasVisible ? 0 : FADE_DURATION,
          useNativeDriver: true,
        }),
        Animated.delay(HOLD_DURATION),
        Animated.timing(fadeAnimationRefCur, {
          toValue: 0,
          duration: FADE_DURATION,
          useNativeDriver: true,
        }),
      ]);

      fadeAnimationRef.current.start(({ finished }) => {
        // A stopped animation reports finished: false; leave the flag alone so
        // the replacement sequence that just took over stays in charge.
        if (!finished) return;
        isVisibleRef.current = false;
        fadeAnimationRef.current = null;
      });
    },
    [fadeAnimationRefCur, recognizedCommandRef],
  );

  // Stop any in-flight animation when the screen unmounts.
  useEffect(function () {
    return function () {
      fadeAnimationRef.current?.stop();
    };
  }, []);

  // Loading vosk modal
  const initializingRef = useRef(false);

  // Synchronous in-flight guard for vosk.start. isRecognizing only flips true
  // asynchronously in the .then below, so without this every effect pass in the
  // "start pending" window (e.g. a language switch) would call vosk.start again.
  const startingRef = useRef(false);

  // Centralized, serialized model initialization. Covers the full transition:
  // stop recognizer -> release recognizer/model -> load new model -> mark ready ->
  // update active language. The mutex serializes concurrent callers.
  const initializeModel = useCallback(
    async (targetLanguage = language, showInitializing = true) => {
      // Skip if the requested model is already the active, ready one.
      if (targetLanguage === language && isReadyRef.current) {
        return;
      }

      if (showInitializing) setIsLanguageInitializing(true);
      initializingRef.current = true;
      try {
        await voskModelMutex.runExclusive(async () => {
          // 1. Stop the existing recognizer.
          try {
            vosk?.stop();
          } catch (e) {
            console.error("vosk stop failed", e);
          }
          setIsRecognizing(false);
          isListeningRef.current = false;
          setIsListening(false);

          // 2. Release the existing recognizer and model.
          setIsReady(false);
          isReadyRef.current = false;
          try {
            vosk?.unload();
          } catch (e) {
            console.error("vosk unload failed", e);
          }

          // 3. Initialize the requested Vosk model.
          const modelName =
            targetLanguage === "ru"
              ? "vosk-model-small-ru-0.22"
              : "vosk-model-small-en-us-0.15";
          await vosk.loadModel(modelName);

          // 4. Create/enable the new recognizer (marked ready).
          setIsReady(true);
          isReadyRef.current = true;

          // 5. Update the active language only after successful load.
          setLanguage(targetLanguage);
        });
      } catch (error) {
        console.error(`An error occurred in the load vosk function`, error);
      } finally {
        initializingRef.current = false;
        if (showInitializing) setIsLanguageInitializing(false);
      }
    },
    [
      isReadyRef,
      isListeningRef,
      setIsListening,
      setIsRecognizing,
      setIsReady,
      vosk,
      language,
      setLanguage,
      setIsLanguageInitializing,
    ],
  );

  // Backwards-compatible load (delegates to the centralized initializer).
  const load = useCallback(
    async (targetLanguage = language) => {
      await initializeModel(targetLanguage);
    },
    [initializeModel, language],
  );

  const unload = useCallback(async () => {
    console.log("unload called");

    await voskModelMutex.runExclusive(async () => {
      setIsReady(false);
      isReadyRef.current = false;
      setIsRecognizing(false);
      isListeningRef.current = false;
      setIsListening(false);
      try {
        vosk?.stop();
        vosk?.unload();
      } catch (e) {
        console.error("vosk unload failed", e);
      }
    });
  }, [
    isReadyRef,
    setIsReady,
    setIsRecognizing,
    isListeningRef,
    setIsListening,
    vosk,
  ]);

  // Listening logic
  const recordGrammar = useCallback(async () => {
    try {
      if (!isReady || !isReadyRef.current) {
        console.log("The model is not loaded yet 😲");
        return;
      }

      if (!voiceEnabled) {
        console.log("The app is not listening 💣");
        return;
      }

      const microGranted = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
      );

      if (!microGranted) {
        console.log("Microphone permission denied by the user");
        return;
      }

      if (bluetoothHeadsetMicEnabledRef?.current) {
        const hasBtPermission = await ensureBluetoothPermission();

        if (hasBtPermission) {
          try {
            await NativeModules.AudioFocusModule.startBluetoothMic();
          } catch (error) {
            console.log(error);
          }
        }
      }

      if (startingRef.current) {
        console.log("Recognition start already in progress");
        return;
      }
      startingRef.current = true;

      await voskModelMutex.runExclusive(async () => {
        await vosk
          .start({ grammar: dynamicGrammar })
          .then(async () => {
            console.log("Starting recognition with grammar...");
            startingRef.current = false;
            setIsRecognizing(true);
            setIsListening(true);
            isListeningRef.current = true;

            // if permission denied, just skip BT mic entirely - proceed on phone mic
          })
          .catch((e) => {
            startingRef.current = false;
            console.error(`An error occurred while initializing vosk`, e);
          });
      });
    } catch (error) {
      startingRef.current = false;
      console.error("An error occurred in the recordGrammar function", error);
    }
  }, [
    isReady,
    isReadyRef,
    voiceEnabled,
    vosk,
    dynamicGrammar,
    setIsRecognizing,
    setIsListening,
    isListeningRef,
    bluetoothHeadsetMicEnabledRef,
  ]);

  const stop = useCallback(() => {
    try {
      vosk.stop();
    } catch (e) {
      console.error("vosk stop failed", e);
    }
    console.log("Stopping recognition...");
    setIsRecognizing(false);
    isListeningRef.current = false;
    setIsListening(false);
    try {
      NativeModules.AudioFocusModule.stopBluetoothMic();
    } catch (e) {
      console.error("stopBluetoothMic failed", e);
    }
  }, [isListeningRef, setIsListening, setIsRecognizing, vosk]);

  const addResultListener = useCallback(
    async function load() {
      try {
        if (!voiceEnabled || !isListeningRef.current) {
          return;
        }

        resultEventRef.current?.remove();

        resultEventRef.current = vosk.onResult(async (res) => {
          if (!isListeningRef.current) {
            console.log("While TTS speak, the resultEvent is ignored 🐽");
            return;
          }

          // if (Date.now() < ignoreUntilRef.current) {
          //   console.log(
          //     "Ignoring speech to prevent TTS making a difference",
          //     res,
          //   );
          //   return;
          // }

          console.log(
            "An onResult event has been caught: " + res,
            isListeningRef.current,
            Date.now(),
          );

          let checkedResponse = res
            .split(" ")
            .filter((el) => typeof el !== "object" && el !== "[unk]")
            .join(" ");

          if (currentSpeechRef.current) {
            const speechArray = new Set(
              currentSpeechRef.current.split(" ").map(normalize),
            );
            checkedResponse = res
              .split(" ")
              .filter(
                (el) =>
                  !speechArray.has(normalize(el)) &&
                  typeof el !== "object" &&
                  el !== "[unk]",
              )
              .join(" ");
            currentSpeechRef.current = "";
          }
          console.log("CHECKED_RESPONSE", checkedResponse);

          // Nothing recognizable survived filtering ([unk] only, or pure TTS
          // echo): show nothing and match nothing downstream.
          if (!checkedResponse.trim()) {
            return;
          }

          setResult(checkedResponse);
          setRecognizedCommand(checkedResponse);
          setRecognizedTime(Date.now());

          recognizedCommandRef.current = checkedResponse;
        });
      } catch (error) {
        console.error("An error happened in onResultListener", error);
      }
    },
    [
      currentSpeechRef,
      isListeningRef,
      recognizedCommandRef,
      resultEventRef,
      setRecognizedCommand,
      setRecognizedTime,
      setResult,
      voiceEnabled,
      vosk,
    ],
  );

  return {
    fadeInAndOut,
    load,
    unload,
    initializeModel,
    recordGrammar,
    stop,
    addResultListener,
  };
}
