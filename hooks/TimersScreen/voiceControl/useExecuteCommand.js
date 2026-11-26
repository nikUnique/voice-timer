import { useCallback } from "react";
import { AppState, NativeModules } from "react-native";

import {
  useRefsData,
  useSettingsData,
} from "../../../context/VoiceRecognizerContext";
import {
  formatDurationSpeech,
  hasPhrase,
  normalize,
  sleep,
  russianGender,
} from "../../../utils/helpers";
import * as enSpeech from "../../../utils/en_speech";
import * as ruSpeech from "../../../utils/ru_speech";

import { getSharedObject } from "../../../utils/sharedVariables";
import { toGenitiveVariants, toAccusativeVariants } from "../../../utils/ru_declension";
import { useCommandFeedback } from "../../shared/useCommandFeedback";
import { useSpeak } from "../../shared/useSpeak";

export function useExecuteCommand({
  recognizedCommand,
  isActive,
  name,
  isBusyRef,
  clearCommand,
  startTimer,
  timerIsActiveRef,
  timeLeftRef,
  pauseTimerRef,
  resumeTimerRef,
  isPaused,
  resetTimerRef,
  lastCommandRef,
  activateTimerRef,
  index,
}) {
  const {
    secretIdentifierRef,
    commandsRef,
    isMediaPlayingRef,
    isTimerSleepingRef,
  } = useRefsData();
  const { language } = useSettingsData();
  const speech = language === "ru" ? ruSpeech : enSpeech;

  const { RESUME, PAUSE, REPEAT, STOP, START, STOP_MEDIA, STATUS } =
    commandsRef?.current ? commandsRef.current : {};

  const { chimeThenSpeak } = useCommandFeedback();

  const { speak } = useSpeak();

  const formatSingleTimerSpeech = useCallback(
    ({ name, remainingSeconds, paused, ringing, isActive }) => {
      const gender = russianGender(name);
      if (language === "ru") {
        if (!ringing && !isActive)
          return `${name} ${gender === "f" ? "не активна" : gender === "n" ? "не активно" : "не активен"}.`;
        if (ringing) return `${name} звонит.`;
        const timeStr = formatDurationSpeech(remainingSeconds, language);
        const state =
          paused
            ? "на паузе"
            : gender === "f"
              ? "запущена"
              : gender === "n"
                ? "запущено"
                : "запущен";
        return `${name} ${state}. Осталось ${timeStr}.`;
      }
      if (!ringing && !isActive) return `${name} is not active.`;
      if (ringing) return `${name} is ringing.`;

      const timeStr = formatDurationSpeech(remainingSeconds, language);

      const state = paused ? "paused" : "running";
      return `${name} is ${state}. ${timeStr} left.`;
    },
    [language],
  );

  const executeCommand = useCallback(
    async function () {
      try {
        if (!recognizedCommand?.recognizedCommand) return;

        isMediaPlayingRef.current =
          await NativeModules.AudioFocusModule.isMediaPlaying();

        if (isMediaPlayingRef.current) {
          if (recognizedCommand?.recognizedCommand.includes(STOP_MEDIA))
            NativeModules.AudioFocusModule.requestAudioFocus((granted) => {
              if (granted) speak(speech.mediaPausedShort());
            });
        }
        if (
          isMediaPlayingRef.current &&
          !recognizedCommand?.recognizedCommand.includes(STOP_MEDIA)
        ) {
          console.log(
            "Stop the background media first before using other voice commands - useExecuteCommand",
          );
          return;
        }

         const nameVariants =
           language === "ru"
             ? [name, ...toGenitiveVariants(name), ...toAccusativeVariants(name)]
             : [name];
         const normalizedVariants = nameVariants.map((variant) =>
           normalize(variant),
         );

        // While asleep, only a ringing timer may be stopped; a paused one is
        // left alone. Non-STOP commands are already blocked; STOP now proceeds
        // only when THIS timer is actually alerting.
        if (isTimerSleepingRef.current) {
          const command =
            recognizedCommand?.recognizedCommand?.trim().toLowerCase() ?? "";
          const normalizedVariants = nameVariants.map((variant) =>
            normalize(variant),
          );
         const normalizedAlertingNames =
           getSharedObject().alertingTimerNames.map(normalize);
         const thisTimerIsRinging = normalizedAlertingNames.some(
           (alertingName) => normalizedVariants.includes(alertingName),
         );
         console.log(getSharedObject().alertingTimerNames);
         const normalizedCommand = normalize(command);
         const hasStopCommand = hasPhrase(normalizedCommand, STOP);
         const hasTimerName = normalizedVariants.some((variant) =>
           hasPhrase(normalizedCommand, variant),
         );
          if (!hasStopCommand || !hasTimerName || !thisTimerIsRinging) {
            console.log(
              "This doesn't include stop or this timer is not ringing ❓",
            );
            return;
          }
        }

        let commandExecuted = false;
        let spokenFeedback = "";

        if (
          (isActive && recognizedCommand?.recognizedCommand.includes(START)) ||
          (isActive && recognizedCommand?.recognizedCommand.includes(REPEAT))
        ) {
          console.log("The timer has already started 🏖️");

          speak(speech.timerAlreadyActive(name));

          return;
        }

        if (isBusyRef.current) {
          clearCommand();
          return;
        }

        setTimeout(function () {
          isBusyRef.current = false;
        }, 1000);
        isBusyRef.current = true;

        let lowerCommand = recognizedCommand?.recognizedCommand?.toLowerCase();

        if (
          nameVariants.some((variant) =>
            hasPhrase(
              lowerCommand,
              `${STATUS} ${variant} ${secretIdentifierRef.current}`
                .toLowerCase()
                .trim(),
            ),
          )
        ) {
          spokenFeedback = formatSingleTimerSpeech({
            name,
            remainingSeconds: timeLeftRef.current,
            paused: isPaused,
            ringing: getSharedObject().alertingTimerNames.includes(name),
            isActive,
          });
          commandExecuted = true;
          lastCommandRef.current = `${STATUS} ${name}`;
        }

         const lowerNameVariants = nameVariants.map((variant) =>
           variant.toLowerCase(),
         );

         const nameInCommand = lowerCommand
           .split(" ")
           .filter((word) =>
             lowerNameVariants.some((variant) => variant.includes(word)),
           );

        if (!nameInCommand.length && lowerCommand !== REPEAT) {
          console.log("There is no such a command 😶", {
            lowerCommand, // what vosk actually recognized
            name, // this timer's name
            asleep: isTimerSleepingRef.current,
            alerting: getSharedObject().alertingTimerNames,
            appState: AppState.currentState,
          });
          return;
        }

        if (
          nameVariants.some((variant) =>
            hasPhrase(
              lowerCommand,
              `${START} ${variant} ${secretIdentifierRef.current}`
                .toLocaleLowerCase()
                .trim(),
            ),
          )
        ) {
          await startTimer();

          if (timerIsActiveRef.current && timeLeftRef.current > 0) {
            commandExecuted = true;
            spokenFeedback =
              language === "ru"
                ? `${name} ${
                    russianGender(name) === "f"
                      ? "запущена"
                      : russianGender(name) === "n"
                        ? "запущено"
                        : "запущен"
                  }`
                : `${name} started`;
            lastCommandRef.current = `${START} ${name}`;
          }
        }
        if (
          timerIsActiveRef.current &&
          timeLeftRef.current > 0 &&
          nameVariants.some((variant) =>
            hasPhrase(
              lowerCommand,
              `${PAUSE} ${variant} ${secretIdentifierRef.current}`
                .toLocaleLowerCase()
                .trim(),
            ),
          )
        ) {
          await pauseTimerRef.current();
          activateTimerRef.current(index);

          commandExecuted = true;
          spokenFeedback =
            language === "ru" ? `${name} на паузе` : `${name} paused`;
          lastCommandRef.current = `${PAUSE} ${name}`;
        }
        if (
          nameVariants.some((variant) =>
            hasPhrase(
              lowerCommand,
              `${RESUME} ${variant} ${secretIdentifierRef.current}`
                .toLocaleLowerCase()
                .trim(),
            ),
          ) &&
          isPaused &&
          isActive
        ) {
          await resumeTimerRef.current();
          activateTimerRef.current(index);

          commandExecuted = true;
          spokenFeedback =
            language === "ru"
              ? `${name} ${
                  russianGender(name) === "f"
                    ? "продолжена"
                    : russianGender(name) === "n"
                      ? "продолжено"
                      : "продолжен"
                }`
              : `${name} resumed`;
          lastCommandRef.current = `${RESUME} ${name}`;
        }
        console.log("останови ");

        console.log(
          hasPhrase(lowerCommand, normalize(name)),
          lowerCommand,
          normalize(name),
        );

        console.log(hasPhrase(lowerCommand, STOP));

        if (
          hasPhrase(lowerCommand, STOP) &&
          normalizedVariants.some((variant) =>
            hasPhrase(lowerCommand, variant),
          ) &&
          ((isActive && isPaused) ||
            timeLeftRef.current <= 0 ||
            getSharedObject().alertingTimerNames?.some(
              (timerName) => normalize(timerName) === normalize(name),
            ))
        ) {
          await resetTimerRef.current();
          if (!timerIsActiveRef.current) {
            commandExecuted = true;
            activateTimerRef.current(index);
            spokenFeedback =
              language === "ru"
                ? `${name} ${
                    russianGender(name) === "f"
                      ? "остановлена"
                      : russianGender(name) === "n"
                        ? "остановлено"
                        : "остановлен"
                  }`
                : `${name} stopped`;
            lastCommandRef.current = `${STOP} ${name}`;
          }
        }

        const nameBasedOnSecret = secretIdentifierRef.current
          ? lastCommandRef.current?.split(" ").slice(1, -1)
          : lastCommandRef.current?.split(" ").slice(1);

        if (
          lowerCommand === `${REPEAT} ${secretIdentifierRef.current}`.trim() &&
          nameBasedOnSecret.join(" ").toLowerCase() ===
            name.toLowerCase().trim() &&
          lowerCommand !== "" &&
          (isPaused || !isActive)
        ) {
          await resetTimerRef.current();
          await sleep(0.1);
          await startTimer("repeat f");

          if (timerIsActiveRef.current) {
            commandExecuted = true;
            spokenFeedback =
              language === "ru"
                ? `${name} ${
                    russianGender(name) === "f"
                      ? "запущена"
                      : russianGender(name) === "n"
                        ? "запущено"
                        : "запущен"
                  }`
                : `${name} started`;
            lastCommandRef.current = `${START} ${name}`;
          }
        }
        if (commandExecuted) {
          chimeThenSpeak(spokenFeedback);
        }
      } catch (error) {
        console.error(`An error occurred in executeCommand function 🦸`, error);
      } finally {
        clearCommand("");
      }
    },
    [
      recognizedCommand?.recognizedCommand,
      language,
      isMediaPlayingRef,
      STOP_MEDIA,
      isTimerSleepingRef,
      STOP,
      STATUS,
      name,
      secretIdentifierRef,
      isActive,
      START,
      REPEAT,
      isBusyRef,
      timerIsActiveRef,
      timeLeftRef,
      PAUSE,
      RESUME,
      isPaused,
      lastCommandRef,
      speak,
      formatSingleTimerSpeech,
      clearCommand,
      startTimer,
      pauseTimerRef,
      activateTimerRef,
      index,
      resumeTimerRef,
      resetTimerRef,
      chimeThenSpeak,
      speech,
    ],
  );

  return { executeCommand };
}
