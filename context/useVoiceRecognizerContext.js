import { useCallback, useEffect, useMemo, useState } from "react";
import { isAlarmTimer } from "../utils/helpers";
import { toDativeVariants } from "../utils/ru_declension";

export default function useVoiceRecognizerContext({
  commandsRef,
  language,
  timers,
  contacts,
  secretIdentifierRef,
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
        }
      })();
      return function () {
        cancelled = true;
      };
    },
    [language, getCommands, commandsRef],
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
        "будильник",
        "в",
        "на",
        "через",
        "и",
        "полночь",
        "полдень",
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
      "an",
      "alarm",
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

  const dynamicGrammarFirst = useMemo(
    () =>
      [
        ...timers.map((timer) =>
          allActions.map((action) => `${action} ${timer.name}`.toLowerCase()),
        ),
        ...timers
          .filter(isAlarmTimer)
          .flatMap((timer) => [
            `${language === "ru" ? "установи" : "set"} ${timer.name}`.toLowerCase(),
            `${language === "ru" ? "установи" : "set"} ${timer.name} ${language === "ru" ? "в" : "at"}`.toLowerCase(),
            `${language === "ru" ? "установи" : "set"} ${timer.name} ${language === "ru" ? "на" : "for"}`.toLowerCase(),
            `${language === "ru" ? "установи" : "set"} ${timer.name} ${language === "ru" ? "через" : "in"}`.toLowerCase(),
          ]),
        ...contacts.flatMap((contact) => {
          const variants = [contact.name, ...toDativeVariants(contact.name)];
          return variants.flatMap((variant) => [
            `${CALL} ${variant}`.toLowerCase(),
            `${SHORT_CALL} ${variant}`.toLowerCase(),
            `${MINUTE_CALL} ${variant}`.toLowerCase(),
          ]);
        }),
        REPEAT,
        STOP_FINISHED,
        ...timeGrammar,
        ...(language === "ru"
          ? ["установи будильник", "установи", "будильник"]
          : [
              "set alarm at",
              "set alarm for",
              "set alarm in",
              "set an alarm at",
              "set an alarm for",
              "set an alarm in",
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
      timers,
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
      YES,
      NO,
      allActions,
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
