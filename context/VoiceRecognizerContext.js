import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import { getLocales } from "expo-localization";
import useVoiceRecognizerContext from "./useVoiceRecognizerContext";

const VoiceRecognizerContext = createContext();
const SoundContext = createContext();
const RefsContext = createContext();
const SettingsContext = createContext();
const ContactsContext = createContext();

export default function VoiceRecognizerProvider({ children }) {
  const [isAlarmingScreen, setIsAlarmingScreen] = useState(false);
  const [alertingTimerNames, setAlertingTimerNames] = useState([]);
  const [language, setLanguage] = useState(
    getLocales()?.[0]?.languageCode === "ru" ? "ru" : "en",
  );
  const [isLocked, setIsLocked] = useState(false);
  const [isLanguageInitializing, setIsLanguageInitializing] = useState(false);
  const [grammarLanguage, setGrammarLanguage] = useState(null);
  const [settingsLoaded, setSettingsLoaded] = useState(false);

  const isListeningRef = useRef(false);
  const isValidCommandRef = useRef(false);
  const isMediaPausedRef = useRef(false);
  const isMediaPlayingRef = useRef(false);
  const isTimerSleepingRef = useRef(false);
  const ignoreUntilRef = useRef(null);
  const isMediaPausedManuallyRef = useRef(false);
  const resultEventRef = useRef(null);

  // Sound
  const soundRef = useRef(null);
  const shortSoundRef = useRef(null);
  const soundStatusRef = useRef(null);
  const soundIsPlayingRef = useRef(false);

  // Alerting
  const alertTimeoutRef = useRef(null);

  // Notification
  const notificationTypeRef = useRef(null);
  const notificationIdRef = useRef("_NOTIFICATION");
  const notificationTitleRef = useRef("");
  const notificationBodyRef = useRef("");
  const leastTimeTimerRef = useRef(null);
  const ongoingNotificationLabelRef = useRef(null);
  const timersTimesRef = useRef([]);

  // Command recognition
  const [recognizedCommand, setRecognizedCommand] = useState();
  const [recognizedTime, setRecognizedTime] = useState();
  const [isListening, setIsListening] = useState(false);
  const recognizedCommandRef = useRef(null);
  const prevRecognizedCommandRef = useRef(null);
  const secretIdentifierRef = useRef("");
  const commandsRef = useRef(null);
  const currentSpeechRef = useRef(null);

  // Full-screen notification
  const currentActivityRef = useRef("");
  const languageSwitchHandlerRef = useRef(null);
  const appStateRef = useRef("active");
  const wasActiveBeforeLockRef = useRef(false);
  const previousLockedRef = useRef(false);
  const isFullScreenNotificationRef = useRef(false);

  // Timers
  const workingTimersRef = useRef([]);
  const [timers, setTimers] = useState([]);
  const alertingTimerNamesRef = useRef([]);
  const [editableTimers] = useState([]);
  const [timersHistory, setTimersHistory] = useState([]);
  const allTimersRef = useRef(timers);
  const freshlyCreatedTimerRef = useRef(null);
  const lastTimerStartedRef = useRef(null);
  const activateTimerRef = useRef(null);
  const currentlyViewedItemRef = useRef(null);
  const isFocusedRef = useRef(null);

  // Settings
  const [screenTimeout, setScreenTimeout] = useState(1000 * 60 * 5);
  const [successSound, setSuccessSound] = useState("success.mp3");
  const [alertSound, setAlertSound] = useState("joy.mp3");
  const [discoSound] = useState("disco.wav");
  const [alarmVolume, setAlarmVolume] = useState(0.1);
  const [autoStopAlarmTimeout, setAutoStopAlarmTimeout] = useState(0);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [microGranted, setMicroGranted] = useState(false);
  const [isVoiceFeedbackEnabled, setIsVoiceFeedbackEnabled] = useState(true);
  const [keepScreenOnCommand, setKeepScreenOnCommand] = useState(true);
  const [keepScreenOnMinutes, setKeepScreenOnMinutes] = useState(5);
  const [keepScreenDim, setKeepScreenDim] = useState(false);
  const [isVibrating, setIsVibrating] = useState(false);
  const [isHeadsetBroken, setIsHeadsetBroken] = useState(false);
  const [isVolumeLocked, setIsVolumeLocked] = useState(false);
  const isSkipCommandsEnabledRef = useRef(false);
  const rewindSecondsRef = useRef(15);
  const bluetoothHeadsetMicEnabledRef = useRef(false);
  const dimScreenRef = useRef(null);
  const voiceFeedbackSpeedRef = useRef(0.8);
  const voiceFeedbackPitchRef = useRef(1);
  const permitAnswerCallsRef = useRef(false);

  // Contacts
  const [contacts, setContacts] = useState([]);

  const { allTimers, dynamicGrammar, allActions } = useVoiceRecognizerContext({
    commandsRef,
    language,
    timers,
    secretIdentifierRef,
    contacts,
    setGrammarLanguage,
  });

  const isGrammarReady = grammarLanguage === language;

  const value = useMemo(
    () => ({
      recognizedCommand,
      setRecognizedCommand,
      dynamicGrammar,
      isListening,
      alertingTimerNames,
      timers,
      allActions,
      allTimers,
      timersHistory,
      setTimersHistory,
      setTimers,
      isAlarmingScreen,
      recognizedTime,
      setRecognizedTime,
      isValidCommandRef,
      alertingTimerNamesRef,
      isLocked,
      editableTimers,
    }),
    [
      recognizedCommand,
      dynamicGrammar,
      isListening,
      alertingTimerNames,
      timers,
      allActions,
      allTimers,
      timersHistory,
      isAlarmingScreen,
      recognizedTime,
      isLocked,
      editableTimers,
    ],
  );

  const soundData = useMemo(
    () => ({
      soundRef,
      shortSoundRef,
      soundStatusRef,
      soundIsPlayingRef,
      alertTimeoutRef,
    }),
    [],
  );

  const refsData = useMemo(
    () => ({
      secretIdentifierRef,
      setIsListening,
      setIsAlarmingScreen,
      setTimersHistory,
      setAlertingTimerNames,
      setIsLocked,
      setTimers,
      timers,
      notificationTypeRef,
      alertingTimerNamesRef,
      notificationIdRef,
      notificationTitleRef,
      leastTimeTimerRef,
      timersTimesRef,
      workingTimersRef,
      recognizedCommandRef,
      prevRecognizedCommandRef,
      commandsRef,
      isListeningRef,
      notificationBodyRef,
      isFullScreenNotificationRef,
      currentActivityRef,
      appStateRef,
      wasActiveBeforeLockRef,
      previousLockedRef,
      ongoingNotificationLabelRef,
      freshlyCreatedTimerRef,
      activateTimerRef,
      lastTimerStartedRef,
      allTimersRef,
      editableTimers,
      currentlyViewedItemRef,
      isFocusedRef,
      isMediaPausedRef,
      isMediaPlayingRef,
      isTimerSleepingRef,
      ignoreUntilRef,
      isMediaPausedManuallyRef,
      resultEventRef,
      currentSpeechRef,
    }),
    [editableTimers, timers],
  );

  const requestLanguageSwitch = useCallback(
    (targetLanguage) => {
      const handler = languageSwitchHandlerRef.current;
      if (handler) {
        handler(targetLanguage);
      } else {
        setLanguage(targetLanguage);
      }
    },
    [setLanguage],
  );

  const settingsData = useMemo(
    () => ({
      screenTimeout,
      setScreenTimeout,
      successSound,
      setSuccessSound,
      alertSound,
      setAlertSound,
      autoStopAlarmTimeout,
      setAutoStopAlarmTimeout,
      alarmVolume,
      setAlarmVolume,
      voiceEnabled,
      setVoiceEnabled,
      isVoiceFeedbackEnabled,
      setIsVoiceFeedbackEnabled,
      keepScreenOnCommand,
      setKeepScreenOnCommand,
      keepScreenOnMinutes,
      setKeepScreenOnMinutes,
      isVibrating,
      setIsVibrating,
      discoSound,
      microGranted,
      setMicroGranted,
      dimScreenRef,
      keepScreenDim,
      setKeepScreenDim,
      voiceFeedbackSpeedRef,
      voiceFeedbackPitchRef,
      permitAnswerCallsRef,
      isHeadsetBroken,
      setIsHeadsetBroken,
      isVolumeLocked,
      setIsVolumeLocked,
      isSkipCommandsEnabledRef,
      rewindSecondsRef,
      bluetoothHeadsetMicEnabledRef,
      language,
      setLanguage,
      isLanguageInitializing,
      setIsLanguageInitializing,
      isGrammarReady,
      languageSwitchHandlerRef,
      requestLanguageSwitch,
      settingsLoaded,
      setSettingsLoaded,
    }),
    [
      screenTimeout,
      successSound,
      alertSound,
      autoStopAlarmTimeout,
      alarmVolume,
      voiceEnabled,
      isVoiceFeedbackEnabled,
      keepScreenOnCommand,
      keepScreenOnMinutes,
      isVibrating,
      discoSound,
      microGranted,
      keepScreenDim,
      isHeadsetBroken,
      isVolumeLocked,
      language,
      isLanguageInitializing,
      isGrammarReady,
      requestLanguageSwitch,
      settingsLoaded,
    ],
  );

  const contactsData = useMemo(
    () => ({
      contacts,
      setContacts,
    }),
    [contacts],
  );

  return (
    <VoiceRecognizerContext.Provider value={value}>
      <SoundContext.Provider value={soundData}>
        <RefsContext.Provider value={refsData}>
          <SettingsContext.Provider value={settingsData}>
            <ContactsContext.Provider value={contactsData}>
              {children}
            </ContactsContext.Provider>
          </SettingsContext.Provider>
        </RefsContext.Provider>
      </SoundContext.Provider>
    </VoiceRecognizerContext.Provider>
  );
}

export function useRecognizerData() {
  const context = useContext(VoiceRecognizerContext);
  if (context === undefined) {
    throw new Error(
      "Voice recognizer context was used outside of VoiceRecognizerProvider",
    );
  }
  return context;
}

export function useSoundData() {
  const context = useContext(SoundContext);
  if (context === undefined) {
    throw new Error(
      "Sound context was used outside of VoiceRecognizerProvider",
    );
  }
  return context;
}
export function useRefsData() {
  const context = useContext(RefsContext);
  if (context === undefined) {
    throw new Error("Refs context was used outside of VoiceRecognizerProvider");
  }
  return context;
}

export function useSettingsData() {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    throw new Error(
      "Settings context was used outside of VoiceRecognizerProvider",
    );
  }
  return context;
}

export function useContactsData() {
  const context = useContext(ContactsContext);
  if (context === undefined) {
    throw new Error(
      "Contacts context was used outside of VoiceRecognizerProvider",
    );
  }
  return context;
}
