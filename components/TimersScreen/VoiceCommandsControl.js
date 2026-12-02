import * as vosk from "react-native-vosk";

import { memo, useEffect, useRef, useState } from "react";
import {
  Animated,
  AppState,
  NativeEventEmitter,
  NativeModules,
} from "react-native";

import { Colors } from "../../constants/colors";
import { RADIUS } from "../../constants/radius";
import { SPACE } from "../../constants/spacing";
import { FONT } from "../../constants/typography";
import { WEIGHT } from "../../constants/weight";
import {
  useRecognizerData,
  useRefsData,
  useSettingsData,
} from "../../context/VoiceRecognizerContext";
import { useCommandsControl } from "../../hooks/TimersScreen/voiceControl/useCommandsControl";
import { Text } from "../../ui/AppText";
import { getSharedObject } from "../../utils/sharedVariables";

const eventEmitter = new NativeEventEmitter(NativeModules.AudioFocusModule);

export default memo(function VoiceCommandsControl({ setCommand }) {
  const [isReady, setIsReady] = useState(false);
  const isReadyRef = useRef(false);
  const initialModelLoadedRef = useRef(false);
  const [isRecognizing, setIsRecognizing] = useState(false);
  const lastGrammarRef = useRef();
  const [result, setResult] = useState();
  const [improvedResult] = useState("");

  // const voskRef = useRef(null);
  // if (!voskRef.current) {
  //   voskRef.current = new Vosk();
  // }
  // const vosk = voskRef.current;

  const fadeAnimationRefCur = useRef(new Animated.Value(0)).current;

  const {
    recognizedCommand,
    setRecognizedCommand,
    setRecognizedTime,
    recognizedTime,
    isValidCommandRef,
    dynamicGrammar,
    isListening,
  } = useRecognizerData();

  const {
    recognizedCommandRef,
    setIsListening,
    isListeningRef,
    ignoreUntilRef,
    resultEventRef,
  } = useRefsData();

  const {
    voiceEnabled,
    language,
    languageSwitchHandlerRef,
    settingsLoaded,
    isLanguageInitializing,
    isGrammarReady,
  } = useSettingsData();

  const {
    fadeInAndOut,
    unload,
    initializeModel,
    recordGrammar,
    stop,
    addResultListener,
  } = useCommandsControl({
    fadeAnimationRefCur,
    vosk,
    setIsReady,
    isReadyRef,
    setIsRecognizing,
    isReady,
    setResult,
  });

  useEffect(
    function () {
      fadeInAndOut();
    },
    [fadeAnimationRefCur, fadeInAndOut, recognizedCommand, recognizedTime],
  );

  // Register this component as the single owner of model initialization so that
  // language switches requested from anywhere (settings screen, startup) go
  // through the same serialized path.
  useEffect(() => {
    languageSwitchHandlerRef.current = initializeModel;
    return () => {
      languageSwitchHandlerRef.current = null;
    };
  }, [initializeModel, languageSwitchHandlerRef]);

  // Initial model load for the active language, once settings (and thus
  // language) are known. Silent: no isLanguageInitializing toggles.
  useEffect(() => {
    if (!settingsLoaded || initialModelLoadedRef.current) return;
    initialModelLoadedRef.current = true;
    initializeModel(language, false);
  }, [initializeModel, language, settingsLoaded]);

  useEffect(function () {
    return () => {
      if (
        !getSharedObject().runningTimerNames.length &&
        !getSharedObject().alertingTimerNames.length
      ) {
        unload();
      }
    };
    // Unmount-only cleanup by design: adding `unload` would re-arm the
    // effect whenever its identity changes. Intentionally mount-once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(
    function () {
      async function loadThis() {
        if (!voiceEnabled) {
          console.log("Voice was disabled 📹");

          stop();
          lastGrammarRef.current = undefined;
          return;
        }

        if (
          !isReady ||
          isLanguageInitializing ||
          !isGrammarReady ||
          AppState.currentState !== "active"
        ) {
          return;
        }

        const grammarChanged = lastGrammarRef.current !== dynamicGrammar;

        if (isRecognizing && !grammarChanged) {
          return;
        }

        if (isRecognizing) return;

        if (await NativeModules.AudioFocusModule.isMicInUseByOtherApp()) {
          return;
        }

        stop();

        console.log("after stop ⏹️");

        await recordGrammar();

        console.log("after recordGrammar");

        lastGrammarRef.current = dynamicGrammar;
      }
      loadThis();
    },
    [
      isReady,
      recordGrammar,
      voiceEnabled,
      stop,
      isRecognizing,
      dynamicGrammar,
      isLanguageInitializing,
      isGrammarReady,
    ],
  );

  useEffect(() => {
    const resultEvent = resultEventRef.current;
    addResultListener();

    const errorEvent = vosk.onError((e) => {
      console.error(e);
    });

    const timeoutEvent = vosk.onTimeout(() => {
      console.log("Recognizer timed out");
      setIsRecognizing(false);
    });

    return () => {
      resultEvent?.remove();
      errorEvent.remove();
      timeoutEvent.remove();
    };
  }, [
    dynamicGrammar,
    improvedResult,
    setCommand,
    setRecognizedCommand,
    recognizedCommand,
    setRecognizedTime,
    isValidCommandRef,
    recognizedCommandRef,
    isListening,
    isListeningRef,
    voiceEnabled,
    ignoreUntilRef,
    resultEventRef,
    addResultListener,
  ]);

  useEffect(
    function () {
      NativeModules.AudioFocusModule.startMicMonitoring();
      const sub = eventEmitter.addListener(
        "onMicStatusChanged",
        function (inUse) {
          if (inUse === "true") {
            stop();
            console.log("The mic is used by another app 🎤");
          }

          return () => {
            sub.remove();
            NativeModules.AudioFocusModule.stopMicMonitoring();
          };
        },
      );
    },
    [resultEventRef, stop],
  );

  useEffect(
    function () {
      const sub = AppState.addEventListener("change", async (nextAppState) => {
        if (
          voiceEnabled &&
          isReady &&
          !isLanguageInitializing &&
          isGrammarReady &&
          AppState.currentState === "active" &&
          !isRecognizing &&
          !(await NativeModules.AudioFocusModule.isMicInUseByOtherApp())
        ) {
          stop();
          recordGrammar(true);
        }
      });

      return () => sub.remove();
    },
    [
      isReady,
      isRecognizing,
      recordGrammar,
      stop,
      voiceEnabled,
      isLanguageInitializing,
      isGrammarReady,
    ],
  );

  return (
    <Animated.View
      style={{
        opacity: fadeAnimationRefCur,
        marginTop: SPACE.xxl,
        backgroundColor: Colors.primaryShade30,
        borderRadius: RADIUS.sm,
        paddingVertical: SPACE.md,
        paddingHorizontal: SPACE.lg,
      }}
    >
      <Text
        style={{
          color: Colors.primaryTint90,
          fontWeight: WEIGHT.bold,
          fontSize: FONT.subheading,
        }}
      >
        {result}
      </Text>
    </Animated.View>
  );
});
