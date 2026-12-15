import { useCallback } from "react";
import { ToNumbers } from "to-numbers";

import {
  useRecognizerData,
  useRefsData,
  useSettingsData,
} from "../../../context/VoiceRecognizerContext";
import {
  formatDurationSpeech,
  isAlarmTimer,
  setItemInStorage,
} from "../../../utils/helpers";
import { updateSharedObject } from "../../../utils/sharedVariables";
import { toAccusativeVariants } from "../../../utils/ru_declension";
import { DEFAULT_ALARM_NAMES, DEFAULT_ALARM_NAMES_RU, MAX_ALARM_TIMERS } from "../../../utils/config";
import { useCommandFeedback } from "../../shared/useCommandFeedback";
import * as enSpeech from "../../../utils/en_speech";
import * as ruSpeech from "../../../utils/ru_speech";

const NUMBER_WORDS = {
  oh: 0,
  zero: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
};
const TENS = new Set(["twenty", "thirty", "forty", "fifty"]);

function wordsToNumber(tokens, language) {
  if (tokens.length === 1 && /^\d+$/.test(tokens[0])) {
    return Number(tokens[0]);
  }

  const words = tokens.map((token) => token.toLowerCase());
  if (language === "ru") {
    try {
      const normalized = words.map((w) => (w === "одну" ? "одна" : w));
      const value = new ToNumbers({ localeCode: "ru-RU" }).convert(normalized.join(" "));
      return typeof value === "number" ? value : null;
    } catch {
      return null;
    }
  }
  if (
    words.length === 2 &&
    ["oh", "zero"].includes(words[0]) &&
    (words[1] in NUMBER_WORDS || /^\d$/.test(words[1]))
  ) {
    return /^\d$/.test(words[1]) ? Number(words[1]) : NUMBER_WORDS[words[1]];
  }
  if (words.length === 1 && words[0] in NUMBER_WORDS) {
    return NUMBER_WORDS[words[0]];
  }

  if (
    words.length === 2 &&
    TENS.has(words[0]) &&
    NUMBER_WORDS[words[1]] >= 1 &&
    NUMBER_WORDS[words[1]] <= 9
  ) {
    return NUMBER_WORDS[words[0]] + NUMBER_WORDS[words[1]];
  }

  return null;
}

function parseAlarmCommand(text, language) {
  const isRussian = language === "ru";
  const tokens = (text || "")
    .toLowerCase()
    .replace(isRussian ? /[^а-яё0-9 ]/giu : /[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean);
  const absoluteIndex = tokens.findIndex((token) =>
    (isRussian ? ["в", "на"] : ["at", "for"]).includes(token),
  );
  const relativeIndex = tokens.indexOf(isRussian ? "через" : "in");

  if (absoluteIndex !== -1 && relativeIndex !== -1) {
    return { error: "ambiguous" };
  }
  if (absoluteIndex !== -1) {
    return parseAbsoluteTime(tokens.slice(absoluteIndex + 1), language);
  }
  if (relativeIndex !== -1) {
    return parseRelativeTime(tokens.slice(relativeIndex + 1), language);
  }
  return { error: "missing at/for/in" };
}

function parseAbsoluteTime(expression, language) {
  const isRussian = language === "ru";
  if (expression.length === 0) return { error: "missing time" };
  if (expression.length === 1 && expression[0] === (isRussian ? "полночь" : "midnight")) {
    return absoluteResult(0, 0);
  }
  if (expression.length === 1 && expression[0] === (isRussian ? "полдень" : "noon")) {
    return absoluteResult(12, 0);
  }

  let period = null;
  if (isRussian) {
    const len = expression.length;
    if (
      len >= 2 &&
      expression[len - 2] === "до" &&
      expression[len - 1] === "полудня"
    ) {
      period = "am";
      expression.splice(len - 2, 2);
    } else if (
      len >= 2 &&
      expression[len - 2] === "после" &&
      expression[len - 1] === "полудня"
    ) {
      period = "pm";
      expression.splice(len - 2, 2);
    }
  } else {
    const lastToken = expression[expression.length - 1];
    if (["am", "pm"].includes(lastToken)) period = expression.pop();
  }

  let hour = wordsToNumber([expression[0]], language);
  let consumed = 1;
  if (!isRussian && (
    expression[0] === "twenty" &&
    ["one", "two", "three"].includes(expression[1])
  )) {
    hour = 20 + NUMBER_WORDS[expression[1]];
    consumed = 2;
  }
  if (isRussian && expression[0] === "двадцать" && expression[1] &&
    ["один", "одна", "два", "две", "три", "1", "2", "3"].includes(expression[1])
  ) {
    hour = 20 + (wordsToNumber([expression[1]], language) || 0);
    consumed = 2;
  }
  if (hour === null) return { error: "invalid hour" };

  const hourUnitWords = isRussian
    ? ["час", "часа", "часов"]
    : ["hour", "hours"];
  if (
    consumed < expression.length &&
    hourUnitWords.some(
      (unit) =>
        expression[consumed] === unit ||
        expression[consumed].startsWith(unit),
    )
  ) {
    consumed++;
  }

  const unitWords = isRussian
    ? ["час", "часа", "часов", "минута", "минуты", "минут", "минуту"]
    : ["hour", "hours", "minute", "minutes"];
  let minuteTokens = expression.slice(consumed);
  const unitIndex = minuteTokens.findIndex((token) =>
    unitWords.some((unit) => token === unit || token.startsWith(unit)),
  );
  if (unitIndex !== -1) minuteTokens = minuteTokens.slice(0, unitIndex);
  const minute =
    minuteTokens.length > 0
      ? wordsToNumber(minuteTokens, language)
      : 0;
  if (minute === null || minute < 0 || minute > 59) {
    return { error: "invalid minute" };
  }

  if (period) {
    if (hour < 1 || hour > 12) return { error: "invalid hour" };
    hour = (hour % 12) + (period === "pm" ? 12 : 0);
  } else if (hour < 0 || hour > 23) {
    return { error: "invalid hour" };
  }
  return absoluteResult(hour, minute);
}

function parseRelativeTime(expression, language) {
  const isRussian = language === "ru";
  const tokens = expression.filter((token) => token !== (isRussian ? "и" : "and"));
  if (tokens.length === 0) return { error: "missing duration" };

  let durationMinutes = 0;
  let index = 0;
  while (index < tokens.length) {
    const unitIndex = tokens.findIndex(
      (token, tokenIndex) =>
        tokenIndex >= index &&
        (isRussian
          ? ["час", "часа", "часов", "минута", "минуты", "минут", "минуту"]
          : ["hour", "hours", "minute", "minutes"]
        ).includes(token),
    );
    if (unitIndex === -1 || unitIndex === index) {
      return { error: "invalid duration" };
    }

    const amount = wordsToNumber(tokens.slice(index, unitIndex), language);
    if (amount === null || amount <= 0) return { error: "invalid number" };
    durationMinutes +=
      amount *
      ((isRussian
        ? tokens[unitIndex].startsWith("час")
        : tokens[unitIndex].startsWith("hour"))
        ? 60
        : 1);
    index = unitIndex + 1;
  }

  return {
    type: "relative",
    durationMinutes,
    fireAt: Date.now() + durationMinutes * 60 * 1000,
  };
}

function absoluteResult(hour, minute) {
  const now = Date.now();
  const target = new Date(now);
  target.setHours(hour, minute, 0, 0);
  if (target.getTime() <= now) target.setDate(target.getDate() + 1);
  return { type: "absolute", hour, minute, fireAt: target.getTime() };
}

function formatAlarmTime(hour, minute, language = "en") {
  if (language === "ru") {
    const hourWord = (h) => {
      const lastTwo = h % 100;
      const last = h % 10;
      if (lastTwo >= 11 && lastTwo <= 14) return "часов";
      if (last === 1) return "час";
      if (last >= 2 && last <= 4) return "часа";
      return "часов";
    };
    const minuteWord = (m) => {
      const lastTwo = m % 100;
      const last = m % 10;
      if (lastTwo >= 11 && lastTwo <= 14) return "минут";
      if (last === 1) return "минута";
      if (last >= 2 && last <= 4) return "минуты";
      return "минут";
    };
    if (minute === 0) {
      return `${hour} ${hourWord(hour)}`;
    }
    return `${hour} ${hourWord(hour)} ${minute} ${minuteWord(minute)}`;
  }
  const displayHour = hour % 12 || 12;
  const period = hour < 12 ? "AM" : "PM";
  const displayMinute =
    minute === 0 ? "" : `:${String(minute).padStart(2, "0")}`;

  return `${displayHour}${displayMinute} ${period}`;
}

export function useAlarmCommand({ lastCommandRef }) {
  const {
    freshlyCreatedTimerRef,
    lastTimerStartedRef,
    recognizedCommandRef,
    workingTimersRef,
  } = useRefsData();
  const { timers, setTimers } = useRecognizerData();
  const { language } = useSettingsData();
  const speech = language === "ru" ? ruSpeech : enSpeech;
  const { chimeThenSpeak } = useCommandFeedback();

  const handleSetAlarm = useCallback(async () => {
    const cmd = (recognizedCommandRef.current || "").toLowerCase();
    const isRussian = language === "ru";
    const setWord = isRussian ? "установи" : "set";
    const genericWord = isRussian ? "таймер" : "timer";
    const commandWords = cmd
      .replace(isRussian ? /[^а-яё0-9 ]/giu : /[^a-z0-9 ]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .split(" ");
    if (commandWords[0] !== setWord) return false;

    const alarmTimers = timers.filter(isAlarmTimer);
    const wordsAfterSet = commandWords.slice(1);
    const matchingAlarm = alarmTimers
      .map((timer) => ({
        timer,
        words: timer.name.toLowerCase().split(" "),
        variants: (language === "ru"
          ? [timer.name, ...toAccusativeVariants(timer.name)]
          : [timer.name]
        )
          .map((v) => v.toLowerCase().split(" "))
          .filter(Boolean),
      }))
      .filter(({ variants }) =>
        variants.some((words) =>
          words.every((word, index) => wordsAfterSet[index] === word),
        ),
      )
      .sort((a, b) => b.words.length - a.words.length)[0]?.timer;

    const isGenericAlarmCommand = commandWords.includes(genericWord);
    if (!matchingAlarm && !isGenericAlarmCommand) return false;

    let target = matchingAlarm;
    const isCurrentlyOn = (timer) =>
      workingTimersRef.current.some(
        (activeName) => activeName.toLowerCase() === timer.name.toLowerCase(),
      );

    if (target && isCurrentlyOn(target)) {
      chimeThenSpeak(speech.alarmOnStopBeforeChange(target.name));
      return false;
    }

    const existingNames = new Set(
      timers.map((timer) => timer.name.toLowerCase()),
    );
    const alarmNames = isRussian ? DEFAULT_ALARM_NAMES_RU : DEFAULT_ALARM_NAMES;
    if (!target && alarmTimers.length < MAX_ALARM_TIMERS) {
      const name = alarmNames.find(
        (candidate) => !existingNames.has(candidate.toLowerCase()),
      );
      if (name) target = { name, type: "alarm" };
    }

    if (!target) {
      chimeThenSpeak(speech.allAlarmsSet());
      return false;
    }

    const timingWords = matchingAlarm
      ? commandWords.slice(1 + matchingAlarm.name.split(" ").length)
      : commandWords.slice(commandWords.indexOf(genericWord) + 1);
    const parsed = parseAlarmCommand(timingWords.join(" "), language);
    if (parsed.error) {
      chimeThenSpeak(speech.couldNotUnderstandAlarmTime());
      return false;
    }

    const durationSeconds = Math.ceil((parsed.fireAt - Date.now()) / 1000);
    if (durationSeconds <= 0) {
      chimeThenSpeak(speech.alarmTimePassed());
      return false;
    }
    const name = target.name;
    const createdAt = Date.now();
    const previousTimer = timers.find(
      (timer) => timer.name.toLowerCase() === name.toLowerCase(),
    );
    const updatedTimer = {
      ...previousTimer,
      id: previousTimer?.id || Math.random().toString(),
      name,
      time: durationSeconds,
      createdAt,
      type: "alarm",
    };
    const updatedTimers = previousTimer
      ? timers.map((timer) =>
          timer.id === previousTimer.id ? updatedTimer : timer,
        )
      : [...timers, updatedTimer];

    try {
      lastTimerStartedRef.current = createdAt;
      freshlyCreatedTimerRef.current = updatedTimer;
      setTimers(updatedTimers);
      await setItemInStorage("timers", updatedTimers);
      updateSharedObject({ name });
      if (parsed.type === "absolute") {
        chimeThenSpeak(speech.alarmSetFor(name, formatAlarmTime(parsed.hour, parsed.minute, language)));
      } else {
        chimeThenSpeak(
          speech.alarmSetIn(
            name,
            formatDurationSpeech(durationSeconds, language, true),
          ),
        );
      }
      lastCommandRef.current = `set ${name}`;
    } catch (error) {
      console.error("alarm timer creation failed", error);
      chimeThenSpeak(speech.failedToSetAlarm());
      return false;
    }
    return true;
  }, [
    chimeThenSpeak,
    language,
    speech,
    freshlyCreatedTimerRef,
    lastTimerStartedRef,
    lastCommandRef,
    recognizedCommandRef,
    setTimers,
    timers,
    workingTimersRef,
  ]);

  return { handleSetAlarm };
}
