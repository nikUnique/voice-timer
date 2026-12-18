import { useCallback, useEffect, useMemo, useState } from "react";
import { isAlarmTimer } from "../utils/helpers";
import {
  toDativeVariants,
  toGenitiveVariants,
  toAccusativeVariants,
} from "../utils/ru_declension";
import { DEFAULT_ALARM_NAMES, DEFAULT_ALARM_NAMES_RU } from "../utils/config";

export default function useVoiceRecognizerContext({
  commandsRef,
  language,
  timers,
  contacts,
  secretIdentifierRef,
  setGrammarLanguage,
}) {
  const getCommands = useCallback(
    async function getCommands(lang) {
      switch (lang) {
        case "ru":
          commandsRef.current = await import("../utils/ru_commands");
          break;
        case "en":
        default:
          commandsRef.current = await import("../utils/en_commands");
      }
    },
    [commandsRef],
  );

  // commandsRef.current is populated asynchronously by getCommands (below).
  // Reading it during render is both flagged by react-hooks/refs and fragile:
  // a ref write does not trigger a re-render, so the grammar only picked up
  // the loaded commands when some unrelated state (timers/contacts) happened
  // to re-render afterward. Hold the loaded commands in state so the grammar
  // rebuilds deterministically the moment they resolve.
  const [commands, setCommands] = useState({});

  const {
    START,
    RESUME,
    STOP,
    PAUSE,
    REPEAT,
    STOP_FINISHED,
    DISCO,
    TIME,
    PLAY_MEDIA,
    STOP_MEDIA,
    STATUS_REPORT,
    STATUS,
    TIMER_WAKE_UP,
    TIMER_GO_SLEEP,
    VOLUME_UP,
    VOLUME_DOWN,
    ANSWER_CALL,
    SKIP_NEXT,
    SKIP_BACK,
    REWIND,
    CALL,
    SHORT_CALL,
    MINUTE_CALL,
    YES,
    NO,
  } = commands;

  useEffect(
    function () {
      let cancelled = false;
      (async function () {
        await getCommands(language);
        if (!cancelled) {
          setCommands(commandsRef.current ?? {});
          setGrammarLanguage(language);
        }
      })();
      return function () {
        cancelled = true;
      };
    },
    [language, getCommands, commandsRef, setGrammarLanguage],
  );

  const allTimers = timers.map((timer) => timer.name);

  const allActions = useMemo(
    () => [START, RESUME, STOP, PAUSE, STATUS],
    [RESUME, PAUSE, STOP, START, STATUS],
  );

  const timeGrammar = useMemo(() => {
    if (language === "ru") {
      return [
        "установи",
        "таймер",
        "в",
        "на",
        "через",
        "и",
        "полночь",
        "полдень",
        "до",
        "после",
        "полудня",
        "час",
        "часа",
        "часов",
        "минута",
        "минуты",
        "минут",
        "минуту",
        "ноль",
        "один",
        "одна",
        "одну",
        "два",
        "две",
        "три",
        "четыре",
        "пять",
        "шесть",
        "семь",
        "восемь",
        "девять",
        "десять",
        "одиннадцать",
        "двенадцать",
        "тринадцать",
        "четырнадцать",
        "пятнадцать",
        "шестнадцать",
        "семнадцать",
        "восемнадцать",
        "девятнадцать",
        "двадцать",
        "тридцать",
        "сорок",
        "пятьдесят",
        "шестьдесят",
        "семьдесят",
        "восемьдесят",
        "девяносто",
      ];
    }
    return [
      "set",
      "a",
      "timer",
      "at",
      "for",
      "in",
      "hour",
      "hours",
      "minute",
      "minutes",
      "and",
      "midnight",
      "noon",
      "am",
      "pm",
      "oh",
      "zero",
      "one",
      "two",
      "three",
      "four",
      "five",
      "six",
      "seven",
      "eight",
      "nine",
      "ten",
      "eleven",
      "twelve",
      "thirteen",
      "fourteen",
      "fifteen",
      "sixteen",
      "seventeen",
      "eighteen",
      "nineteen",
      "twenty",
      "thirty",
      "forty",
      "fifty",
    ];
  }, [language]);

  const grammarTimers = useMemo(() => {
    const existing = new Set(
      timers.map((timer) => String(timer.name ?? "").toLowerCase()),
    );
    const defaults = (
      language === "ru" ? DEFAULT_ALARM_NAMES_RU : DEFAULT_ALARM_NAMES
    )
      .filter((name) => !existing.has(name.toLowerCase()))
      .map((name) => ({ name, type: "alarm" }));
    return [...timers, ...defaults];
  }, [timers, language]);

  const dynamicGrammarFirst = useMemo(
    () =>
      [
        ...grammarTimers.flatMap((timer) => {
          const caseVariantsForNominativeAccusative =
            language === "ru"
              ? [timer.name, ...toAccusativeVariants(timer.name)]
              : [timer.name];
          const caseVariantsForGenitive =
            language === "ru"
              ? [timer.name, ...toGenitiveVariants(timer.name)]
              : [timer.name];
          const nominativeAccusative = [
            ...new Set(
              caseVariantsForNominativeAccusative
                .map((value) => String(value).trim().toLowerCase())
                .filter(Boolean),
            ),
          ];
          const genitive = [
            ...new Set(
              caseVariantsForGenitive
                .map((value) => String(value).trim().toLowerCase())
                .filter(Boolean),
            ),
          ];
          return [
            ...[START, RESUME, STOP, STATUS].flatMap((action) =>
              nominativeAccusative.map((variant) =>
                `${action} ${variant}`.toLowerCase(),
              ),
            ),
            ...[PAUSE].flatMap((action) =>
              genitive.map((variant) => `${action} ${variant}`.toLowerCase()),
            ),
          ];
        }),
        ...grammarTimers.filter(isAlarmTimer).flatMap((timer) => {
          const variants =
            language === "ru"
              ? [timer.name, ...toAccusativeVariants(timer.name)]
              : [timer.name];
          const uniqueVariants = [
            ...new Set(
              variants
                .map((value) => String(value).trim().toLowerCase())
                .filter(Boolean),
            ),
          ];
          return uniqueVariants.flatMap((variant) => [
            `${language === "ru" ? "установи" : "set"} ${variant}`.toLowerCase(),
            `${language === "ru" ? "установи" : "set"} ${variant} ${language === "ru" ? "в" : "at"}`.toLowerCase(),
            `${language === "ru" ? "установи" : "set"} ${variant} ${language === "ru" ? "на" : "for"}`.toLowerCase(),
            `${language === "ru" ? "установи" : "set"} ${variant} ${language === "ru" ? "через" : "in"}`.toLowerCase(),
          ]);
        }),
        ...contacts.flatMap((contact) => {
          const variants = [
            contact.name,
            ...toDativeVariants(contact.name),
            ...toAccusativeVariants(contact.name),
          ];
          const uniqueVariants = [
            ...new Set(variants.map((v) => String(v).trim()).filter(Boolean)),
          ];
          return uniqueVariants.flatMap((variant) => [
            `${CALL} ${variant}`.toLowerCase(),
            `${SHORT_CALL} ${variant}`.toLowerCase(),
            `${MINUTE_CALL} ${variant}`.toLowerCase(),
          ]);
        }),
        REPEAT,
        STOP_FINISHED,
        ...timeGrammar,
        ...(language === "ru"
          ? ["установи таймер", "установи", "таймер"]
          : [
              "set timer at",
              "set timer for",
              "set timer in",
              "set a timer at",
              "set a timer for",
              "set a timer in",
            ]),

        DISCO,
        TIME,
        PLAY_MEDIA,
        STOP_MEDIA,
        STATUS_REPORT,
        TIMER_WAKE_UP,
        TIMER_GO_SLEEP,
        VOLUME_UP,
        VOLUME_DOWN,
        ANSWER_CALL,
        SKIP_NEXT,
        SKIP_BACK,
        REWIND,
        // Skip only fires on a doubled utterance (see useMediaCommands),
        // so the recognizer also needs the phrase stated twice in a row
        // as a single grammar entry.
        `${SKIP_NEXT} ${SKIP_NEXT}`,
        `${SKIP_BACK} ${SKIP_BACK}`,
        `${REWIND} ${REWIND}`,
        YES,
        NO,
      ]
        .flatMap((command) => command)
        // secretIdentifierRef is a reserved wake-word suffix (always "" today;
        // matching logic in useExecuteCommand already expects it). Reading it
        // here is intentional scaffolding, not a stale-closure bug: it is never
        // written, so the value is constant.
        // eslint-disable-next-line react-hooks/refs
        .map((item) => `${item} ${secretIdentifierRef.current}`.trim()),
    [
      grammarTimers,
      contacts,
      timeGrammar,
      language,
      REPEAT,
      STOP_FINISHED,
      DISCO,
      TIME,
      PLAY_MEDIA,
      STOP_MEDIA,
      STATUS_REPORT,
      TIMER_WAKE_UP,
      TIMER_GO_SLEEP,
      VOLUME_UP,
      VOLUME_DOWN,
      ANSWER_CALL,
      SKIP_NEXT,
      SKIP_BACK,
      REWIND,
      YES,
      NO,
      START,
      RESUME,
      STOP,
      PAUSE,
      STATUS,
      CALL,
      SHORT_CALL,
      MINUTE_CALL,
      secretIdentifierRef,
    ],
  );

  const dynamicGrammar = useMemo(
    () => [...dynamicGrammarFirst, ["unk"]],
    [dynamicGrammarFirst],
  );

  // console.log(dynamicGrammar, "grammar");

  return { allTimers, dynamicGrammar, allActions };
}
