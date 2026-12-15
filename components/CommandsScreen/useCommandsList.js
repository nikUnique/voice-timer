import { useFocusEffect } from "@react-navigation/native";
import { useTranslation } from "react-i18next";
import { useCallback, useMemo, useState } from "react";
import { NativeModules } from "react-native";

import {
  useRefsData,
  useSettingsData,
} from "../../context/VoiceRecognizerContext";
import { capitalize } from "../../utils/helpers";
import { toGenitiveVariants, toAccusativeVariants } from "../../utils/ru_declension";
import { emitter } from "../../utils/EventEmitter";
import {
  CALL_TIMEOUT,
  COMMANDS_RUNTIME_POLL_MS,
  MINUTE_CALL_TIMEOUT,
  PHONE_TIMEOUT,
} from "../../utils/config";
import * as defaultCommands from "../../utils/en_commands";

// Mirrors the real gating in useGeneralVoiceCommands, useExecuteCommand,
// useTimerSleepBlocking and useAlarmResetCommand.
//
// Two hooks run on every utterance. useGeneralVoiceCommands handles the media,
// skip, sleep and volume commands; useExecuteCommand handles the per-timer
// commands. Both gate on media state and appear to disagree — useExecuteCommand
// returns early for anything but STOP_MEDIA while media plays, and STOP_MEDIA is
// the pause command ("pause all media"), yet skip still works.
//
// Verified: handleSkip runs in useGeneralVoiceCommands before that hook's media
// gate, and it requires media to be playing plus the skip setting to be on, so
// skip only ever fires during playback. The interaction with useExecuteCommand's
// early return is not fully traced; the behavior above is the one observed.
const WORKS_WHILE_ASLEEP = new Set([
  "MEDIA",
  "NEXT",
  "PREV",
  "REWIND",
  "PLAY",
  "BULK",
  "WAKE",
  "STOP",
]);
const WORKS_WHILE_MEDIA_PLAYING = new Set(["MEDIA", "NEXT", "PREV", "REWIND"]);
// Only "PLAY" carries a tailored message: it does nothing while media is
// already playing.

export function useCommandsList() {
  const { t } = useTranslation();
  const { language } = useSettingsData();
  const {
    isSkipCommandsEnabledRef,
    permitAnswerCallsRef,
    isVoiceFeedbackEnabled,
  } = useSettingsData();
  const { commandsRef, isMediaPlayingRef, isTimerSleepingRef } = useRefsData();

  // Commands are loaded asynchronously into a ref. Start from the bundled
  // English commands so rows are never blank, then load the active set in the
  // focus effect below (reading a ref during render is not allowed).
  const [commands, setCommands] = useState(defaultCommands);

  const [isSkipEnabled, setIsSkipEnabled] = useState(false);

  const [permitAnswerCalls, setPermitAnswerCalls] = useState(false);

  // Setting-based reasons are only attached when the setting is actually off,
  // so an enabled command never claims to be switched off.
  const skipNote = isSkipEnabled ? undefined : t("commands.skipDisabledNote");
  const voiceNote = isVoiceFeedbackEnabled
    ? undefined
    : t("commands.voiceDisabledNote");
  const callNote = permitAnswerCalls
    ? voiceNote
    : t("commands.callsDisabledNote");

  // Media and sleep state live in refs because the command handlers read them
  // synchronously. They are copied into state here so the list can render, and
  // refreshed on focus since both can change while this screen is open. The
  // initial value is a safe default; the focus effect fills in the real state.
  const [runtime, setRuntime] = useState({
    mediaPlaying: false,
    asleep: false,
  });

  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      setCommands(commandsRef?.current ?? defaultCommands);
      setIsSkipEnabled(isSkipCommandsEnabledRef?.current ?? false);
      setPermitAnswerCalls(permitAnswerCallsRef?.current ?? false);
      setRuntime({
        mediaPlaying: isMediaPlayingRef?.current ?? false,
        asleep: isTimerSleepingRef?.current ?? false,
      });

      // The ref is only refreshed when a command is processed, so ask the
      // platform directly in case media started or stopped since then.
      Promise.resolve(NativeModules.AudioFocusModule?.isMediaPlaying?.()).then(
        (playing) => {
          if (!isActive) return;
          setRuntime((current) => ({
            ...current,
            mediaPlaying: Boolean(playing),
          }));
        },
      );

      // External media apps never pass through our handlers, so poll the
      // platform while this screen is focused. Cleared on blur/unmount.
      const pollId = setInterval(function () {
        if (!isActive) return;

        Promise.resolve(
          NativeModules.AudioFocusModule?.isMediaPlaying?.(),
        ).then((playing) => {
          if (!isActive) return;
          setRuntime((current) => {
            const next = Boolean(playing);
            return current.mediaPlaying === next
              ? current
              : { ...current, mediaPlaying: next };
          });
        });
      }, COMMANDS_RUNTIME_POLL_MS);

      const onSleepChange = function (asleep) {
        if (!isActive) return;
        setRuntime((current) =>
          current.asleep === asleep ? current : { ...current, asleep },
        );
      };
      emitter.on("timerSleepChange", onSleepChange);

      return function () {
        isActive = false;
        clearInterval(pollId);
        emitter.off("timerSleepChange", onSleepChange);
      };
    }, [
      commandsRef,
      isSkipCommandsEnabledRef,
      permitAnswerCallsRef,
      isMediaPlayingRef,
      isTimerSleepingRef,
    ]),
  );

  const { mediaPlaying, asleep } = runtime;

  // Returns why a command cannot be used right now, or an empty object when it
  // is usable. Both reasons are kept separate here so the card can show the one
  // the user can act on, and so the colour can hint at which kind it is.
  // Precedence (applied by CommandCard): a Settings reason wins, then media
  // playing, then sleep.
  const statusNotes = useCallback(
    function (badge, settingNote) {
      const notes = {};

      if (settingNote) notes.settingNote = settingNote;

      // Precedence: media playing outranks sleep (matching the main-screen
      // banners and the runtime gate); sleep is last because it is the most
      // permeable state - the most commands still work while asleep.
      if (mediaPlaying && badge === "PLAY") {
        notes.stateNote = t("commands.alreadyPlayingNote");
      } else if (mediaPlaying && !WORKS_WHILE_MEDIA_PLAYING.has(badge)) {
        notes.stateNote = t("commands.mediaPlayingNote");
      } else if (asleep && !WORKS_WHILE_ASLEEP.has(badge)) {
        notes.stateNote = t("commands.asleepNote");
      }

      return notes;
    },
    [asleep, mediaPlaying, t],
  );

  const {
    REPEAT = "",
    STOP = "",
    STOP_FINISHED = "",
    TIME = "",
    START = "",
    PAUSE = "",
    PLAY_MEDIA = "",
    STOP_MEDIA = "",
    RESUME = "",
    STATUS_REPORT = "",
    STATUS = "",
    TIMER_WAKE_UP = "",
    TIMER_GO_SLEEP = "",
    VOLUME_UP = "",
    VOLUME_DOWN = "",
    SKIP_NEXT = "",
    SKIP_BACK = "",
    REWIND = "",
    CALL = "",
    SHORT_CALL = "",
    MINUTE_CALL = "",
  } = commands;

  return useMemo(
    () =>
      [
        {
          command: `${capitalize(START)} ${t("commands.placeholders.timerName")}`,
          example: `${capitalize(START)} ${
            language === "ru"
              ? toAccusativeVariants(t("commands.exampleTimerName"))[0] ||
                t("commands.exampleTimerName")
              : t("commands.exampleTimerName")
          }`,
          description: t("commands.descriptions.start"),
          icon: "play-outline",
          badge: t("commands.badges.start"),
        },
        {
          command: `${capitalize(PAUSE)} ${t("commands.placeholders.timerNameGenitive")}`,
          example: `${capitalize(PAUSE)} ${
            language === "ru"
              ? toGenitiveVariants(t("commands.exampleTimerName"))[0] ||
                t("commands.exampleTimerName")
              : t("commands.exampleTimerName")
          }`,
          description: t("commands.descriptions.pause"),
          icon: "pause-outline",
          badge: t("commands.badges.pause"),
        },
        {
          command: `${capitalize(RESUME)} ${t("commands.placeholders.timerName")}`,
          example: `${capitalize(RESUME)} ${
            language === "ru"
              ? toAccusativeVariants(t("commands.exampleTimerName"))[0] ||
                t("commands.exampleTimerName")
              : t("commands.exampleTimerName")
          }`,
          description: t("commands.descriptions.resume"),
          icon: "play-skip-forward-outline",
          badge: t("commands.badges.resume"),
        },
        {
          command: `${capitalize(STOP)} ${t("commands.placeholders.timerName")}`,
          example: `${capitalize(STOP)} ${
            language === "ru"
              ? toAccusativeVariants(t("commands.exampleTimerName"))[0] ||
                t("commands.exampleTimerName")
              : t("commands.exampleTimerName")
          }`,
          description: t("commands.descriptions.stop"),
          icon: "refresh-outline",
          badge: t("commands.badges.stop"),
        },
        {
          command: `${capitalize(REPEAT)}`,
          example: `${capitalize(REPEAT)}`,
          description: t("commands.descriptions.repeat"),
          icon: "repeat-outline",
          badge: t("commands.badges.repeat"),
        },
        {
          command: `${capitalize(STOP_FINISHED)}`,
          example: `${capitalize(STOP_FINISHED)}`,
          description: t("commands.descriptions.stopFinished"),
          icon: "checkmark-done-outline",
          badge: t("commands.badges.bulk"),
        },
        {
          command: `${capitalize(TIME)}`,
          example: `${capitalize(TIME)}`,
          description: t("commands.descriptions.time"),
          icon: "time-outline",
          badge: t("commands.badges.time"),
          settingNote: voiceNote,
        },
        {
          command: `${t("commands.set")} ${t("commands.placeholders.alarmName")} ${t("commands.placeholders.timeOrDuration")}`,
          example: t("commands.examples.alarm"),
          description: t("commands.descriptions.alarm"),
          icon: "alarm-outline",
          badge: t("commands.badges.alarm"),
          settingNote: voiceNote,
        },
        {
          command: `${capitalize(PLAY_MEDIA)}`,
          example: `${capitalize(PLAY_MEDIA)}`,
          description: t("commands.descriptions.playMedia"),
          icon: "play-circle-outline",
          badge: t("commands.badges.play"),
        },
        {
          command: `${capitalize(STOP_MEDIA)}`,
          example: `${capitalize(STOP_MEDIA)}`,
          description: t("commands.descriptions.stopMedia"),
          icon: "stop-circle-outline",
          badge: t("commands.badges.media"),
        },
        {
          command: `${capitalize(STATUS_REPORT)}`,
          example: `${capitalize(STATUS_REPORT)}`,
          description: t("commands.descriptions.statusReport"),
          icon: "list-outline",
          badge: t("commands.badges.status"),
          settingNote: voiceNote,
        },
        {
          command: `${capitalize(STATUS)} ${t("commands.placeholders.timerName")}`,
          example: `${capitalize(STATUS)} ${t("commands.exampleTimerName")}`,
          description: t("commands.descriptions.statusSingle"),
          icon: "timer-outline",
          badge: t("commands.badges.status"),
          settingNote: voiceNote,
        },
        {
          command: `${capitalize(TIMER_WAKE_UP)}`,
          example: `${capitalize(TIMER_WAKE_UP)}`,
          description: t("commands.descriptions.wake"),
          icon: "mic-outline",
          badge: t("commands.badges.wake"),
        },
        {
          command: `${capitalize(TIMER_GO_SLEEP)}`,
          example: `${capitalize(TIMER_GO_SLEEP)}`,
          description: t("commands.descriptions.sleep"),
          icon: "mic-off-outline",
          badge: t("commands.badges.sleep"),
        },
        {
          command: `${capitalize(VOLUME_UP)}`,
          example: `${capitalize(VOLUME_UP)}`,
          description: t("commands.descriptions.volumeUp"),
          icon: "volume-high-outline",
          badge: t("commands.badges.volPlus"),
        },
        {
          command: `${capitalize(VOLUME_DOWN)}`,
          example: `${capitalize(VOLUME_DOWN)}`,
          description: t("commands.descriptions.volumeDown"),
          icon: "volume-low-outline",
          badge: t("commands.badges.volMinus"),
        },
        {
          command: `${capitalize(SKIP_NEXT)} ${SKIP_NEXT}`,
          example: `${capitalize(SKIP_NEXT)} ${SKIP_NEXT}`,
          description: t("commands.descriptions.skipNext"),
          icon: "play-skip-forward-outline",
          badge: t("commands.badges.next"),
          settingNote: skipNote,
        },
        {
          command: `${capitalize(SKIP_BACK)} ${SKIP_BACK}`,
          example: `${capitalize(SKIP_BACK)} ${SKIP_BACK}`,
          description: t("commands.descriptions.skipBack"),
          icon: "play-skip-back-outline",
          badge: t("commands.badges.prev"),
          settingNote: skipNote,
        },
        {
          command: `${capitalize(REWIND)} ${REWIND}`,
          example: `${capitalize(REWIND)} ${REWIND}`,
          description: t("commands.descriptions.rewind"),
          icon: "play-back-outline",
          badge: t("commands.badges.rewind"),
          settingNote: skipNote,
        },
        {
          command: `${capitalize(CALL)} ${t("commands.placeholders.contactName")}`,
          example: `${capitalize(CALL)} ${t("commands.exampleContactName")}`,
          description: t("commands.descriptions.call", {
            seconds: CALL_TIMEOUT / 1000,
          }),
          icon: "call-outline",
          badge: t("commands.badges.call"),
          settingNote: callNote,
        },
        {
          command: `${capitalize(SHORT_CALL)} ${t("commands.placeholders.contactName")}`,
          example: `${capitalize(SHORT_CALL)} ${t("commands.exampleContactName")}`,
          description: t("commands.descriptions.shortCall", {
            seconds: PHONE_TIMEOUT / 1000,
          }),
          icon: "notifications-outline",
          badge: t("commands.badges.short"),
          settingNote: callNote,
        },
        {
          command: `${capitalize(MINUTE_CALL)} ${t("commands.placeholders.contactName")}`,
          example: `${capitalize(MINUTE_CALL)} ${t("commands.exampleContactName")}`,
          description: t("commands.descriptions.minuteCall", {
            seconds: MINUTE_CALL_TIMEOUT / 1000,
          }),
          icon: "time-outline",
          badge: t("commands.badges.min"),
          settingNote: callNote,
        },
      ].map((entry) => ({
        ...entry,
        ...statusNotes(entry.badge, entry.settingNote),
      })),
    [
      START,
      PAUSE,
      RESUME,
      STOP,
      REPEAT,
      STOP_FINISHED,
      TIME,
      PLAY_MEDIA,
      STOP_MEDIA,
      STATUS_REPORT,
      STATUS,
      TIMER_WAKE_UP,
      TIMER_GO_SLEEP,
      VOLUME_UP,
      VOLUME_DOWN,
      SKIP_NEXT,
      skipNote,
      SKIP_BACK,
      REWIND,
      CALL,
      callNote,
      SHORT_CALL,
      MINUTE_CALL,
       voiceNote,
       statusNotes,
       t,
       language,
    ],
  );
}
