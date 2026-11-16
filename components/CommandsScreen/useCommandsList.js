import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useMemo, useState } from "react";
import { NativeModules } from "react-native";

import {
  useRefsData,
  useSettingsData,
} from "../../context/VoiceRecognizerContext";
import { capitalize, normalize } from "../../utils/helpers";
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
  "PLAY",
  "BULK",
  "WAKE",
  "STOP",
]);
const WORKS_WHILE_MEDIA_PLAYING = new Set(["MEDIA", "NEXT", "PREV"]);
// Only "PLAY" carries a tailored message: it does nothing while media is
// already playing.

const ASLEEP_NOTE = "the timer app is asleep";
const MEDIA_PLAYING_NOTE = "media is playing — pause all media first";
const ALREADY_PLAYING_NOTE = "media is already playing";

export function useCommandsList() {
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
  const skipNote = isSkipEnabled
    ? undefined
    : "skip commands are switched off in Settings";
  const voiceNote = isVoiceFeedbackEnabled
    ? undefined
    : "voice feedback is off, so the answer cannot be spoken";
  const callNote = permitAnswerCalls
    ? voiceNote
    : "making and answering calls by voice are switched off in Settings";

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
        notes.stateNote = ALREADY_PLAYING_NOTE;
      } else if (mediaPlaying && !WORKS_WHILE_MEDIA_PLAYING.has(badge)) {
        notes.stateNote = MEDIA_PLAYING_NOTE;
      } else if (asleep && !WORKS_WHILE_ASLEEP.has(badge)) {
        notes.stateNote = ASLEEP_NOTE;
      }

      return notes;
    },
    [asleep, mediaPlaying],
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
    CALL = "",
    SHORT_CALL = "",
    MINUTE_CALL = "",
  } = commands;

  return useMemo(
    () =>
      [
        {
          command: `${capitalize(START)} [timer name]`,
          example: `${capitalize(START)} Focus timer`,
          description: "Starts the named timer with its default duration.",
          icon: "play-outline",
          badge: "START",
        },
        {
          command: `${capitalize(PAUSE)} [timer name]`,
          example: `${capitalize(PAUSE)} Focus timer`,
          description: "Pauses the timer if it is running.",
          icon: "pause-outline",
          badge: "PAUSE",
        },
        {
          command: `${capitalize(RESUME)} [timer name]`,
          example: `${capitalize(RESUME)} Focus timer`,
          description: "Resumes the timer if it is paused.",
          icon: "play-skip-forward-outline",
          badge: "RESUME",
        },
        {
          command: `${capitalize(STOP)} [timer name]`,
          example: `${capitalize(STOP)} Focus timer`,
          description: "Stops the timer if it is paused or run out of time.",
          icon: "refresh-outline",
          badge: "STOP",
        },
        {
          command: `${capitalize(REPEAT)}`,
          example: `${capitalize(REPEAT)}`,
          description: `Restarts the timer named in your last individual timer command — any command that used a specific timer counts. E.g. if you last said '${normalize(START)} twenty minutes' or '${normalize(STOP)} twenty minutes', where 'twenty minutes' is one of your timers, saying '${normalize(REPEAT)}' restarts the 'twenty-minutes' timer. Takes effect only if you  used at least one timer specific command.`,
          icon: "repeat-outline",
          badge: "REPEAT",
        },
        {
          command: `${capitalize(STOP_FINISHED)}`,
          example: `${capitalize(STOP_FINISHED)}`,
          description: "Stops all timers that have run out of time.",
          icon: "checkmark-done-outline",
          badge: "BULK",
        },
        {
          command: `${capitalize(TIME)}`,
          example: `${capitalize(TIME)}`,
          description: "Speaks the current time aloud.",
          icon: "time-outline",
          badge: "TIME",
          settingNote: voiceNote,
        },
        {
          command: "Set [alarm name] [at/for time | in duration]",
          example: "Set Alarm for seven thirty pm",
          description:
            "Sets one of three special alarm timers. Examples: 'set alarm at seven pm', 'set alarm for seven thirty pm', 'set alarm at 19 30', 'set alarm for noon', 'set alarm in twenty minutes', and 'set alarm in one hour and thirty minutes'. Clock times accept 'at' or 'for', an hour with optional minutes, and optional AM/PM; noon and midnight are supported. Countdowns accept hours and/or minutes. Say 'set alarm' for the next available slot, or include a named alarm to change that alarm while it is off.",
          icon: "alarm-outline",
          badge: "ALARM",
          settingNote: voiceNote,
        },
        {
          command: `${capitalize(PLAY_MEDIA)}`,
          example: `${capitalize(PLAY_MEDIA)}`,
          description:
            "Resumes external media playback, so it only works while media is paused.",
          icon: "play-circle-outline",
          badge: "PLAY",
        },
        {
          command: `${capitalize(STOP_MEDIA)}`,
          example: `${capitalize(STOP_MEDIA)}`,
          description: `Pauses external media, so it only works while media is playing. This command and skip commands if enabled in Settings are the only ones that keep working once media is playing, so pause the media before using anything else.`,
          icon: "stop-circle-outline",
          badge: "MEDIA",
        },
        {
          command: `${capitalize(STATUS_REPORT)}`,
          example: `${capitalize(STATUS_REPORT)}`,
          description:
            "Reads out how many timers are running, paused, or ringing, and their names. If none are active, it says so.",
          icon: "list-outline",
          badge: "STATUS",
          settingNote: voiceNote,
        },
        {
          command: `${capitalize(STATUS)} [timer name]`,
          example: `${capitalize(STATUS)} Focus timer`,
          description:
            "Reads the current state of a single timer — whether it is running, paused, ringing, or not active, and how much time is left.",
          icon: "timer-outline",
          badge: "STATUS",
          settingNote: voiceNote,
        },
        {
          command: `${capitalize(TIMER_WAKE_UP)}`,
          example: `${capitalize(TIMER_WAKE_UP)}`,
          description: `Wakes the timer app from sleep, so it responds again to the spoken commands that sleep disables.`,
          icon: "mic-outline",
          badge: "WAKE",
        },
        {
          command: `${capitalize(TIMER_GO_SLEEP)}`,
          example: `${capitalize(TIMER_GO_SLEEP)}`,
          description: `Puts the timer app to sleep. Most spoken commands are ignored until you say "${capitalize(TIMER_WAKE_UP)}". These still work while asleep: "${capitalize(TIMER_WAKE_UP)}", "${capitalize(STOP_MEDIA)}", "${capitalize(PLAY_MEDIA)}", skip commands if enabled in Settings and media is playing, "${capitalize(STOP_FINISHED)}", and "${capitalize(STOP)} [timer name] only if the timer is ringing, not just paused".`,
          icon: "mic-off-outline",
          badge: "SLEEP",
        },
        {
          command: `${capitalize(VOLUME_UP)}`,
          example: `${capitalize(VOLUME_UP)}`,
          description: "Raises media volume by 10%, up to the maximum.",
          icon: "volume-high-outline",
          badge: "VOL+",
        },
        {
          command: `${capitalize(VOLUME_DOWN)}`,
          example: `${capitalize(VOLUME_DOWN)}`,
          description: "Lowers media volume by 10%, down to zero.",
          icon: "volume-low-outline",
          badge: "VOL-",
        },
        {
          command: `${capitalize(SKIP_NEXT)}`,
          example: `${capitalize(SKIP_NEXT)}`,
          description:
            "Only works while media is playing. Sends the next-track command to the active media app, which decides the exact action. Off by default and can trigger by accident if misheard — enable it in Settings and use at your own risk.",
          icon: "play-skip-forward-outline",
          badge: "NEXT",
          settingNote: skipNote,
        },
        {
          command: `${capitalize(SKIP_BACK)}`,
          example: `${capitalize(SKIP_BACK)}`,
          description:
            "Only works while media is playing. Sends the previous-track command to the active media app, which decides the exact action. Off by default and can trigger by accident if misheard — enable it in Settings and use at your own risk.",
          icon: "play-skip-back-outline",
          badge: "PREV",
          settingNote: skipNote,
        },
        {
          command: `${capitalize(CALL)} [contact name]`,
          example: `${capitalize(CALL)} John`,
          description: `Asks you to confirm by voice, then calls the contact. No confirmation within ${CALL_TIMEOUT / 1000} seconds cancels it.`,
          icon: "call-outline",
          badge: "CALL",
          settingNote: callNote,
        },
        {
          command: `${capitalize(SHORT_CALL)} [contact name]`,
          example: `${capitalize(SHORT_CALL)} John`,
          description: `Uses the same voice confirmation as "Call [contact name]", then places the call and ends it automatically after ${PHONE_TIMEOUT / 1000} seconds, whether it was picked up or not.`,
          icon: "notifications-outline",
          badge: "SHORT",
          settingNote: callNote,
        },
        {
          command: `${capitalize(MINUTE_CALL)} [contact name]`,
          example: `${capitalize(MINUTE_CALL)} John`,
          description: `Uses the same voice confirmation as "Call [contact name]", then places the call and ends it automatically after ${MINUTE_CALL_TIMEOUT / 1000} seconds, whether it was picked up or not.`,
          icon: "time-outline",
          badge: "MIN",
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
      CALL,
      callNote,
      SHORT_CALL,
      MINUTE_CALL,
      voiceNote,
      statusNotes,
    ],
  );
}
