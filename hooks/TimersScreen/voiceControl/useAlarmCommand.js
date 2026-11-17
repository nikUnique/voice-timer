import { useCallback } from "react";

import {
  useRecognizerData,
  useRefsData,
} from "../../../context/VoiceRecognizerContext";
import {
  formatDurationSpeech,
  isAlarmTimer,
  setItemInStorage,
} from "../../../utils/helpers";
import { updateSharedObject } from "../../../utils/sharedVariables";
import { DEFAULT_ALARM_NAMES, MAX_ALARM_TIMERS } from "../../../utils/config";
import { useCommandFeedback } from "../../shared/useCommandFeedback";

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

function wordsToNumber(tokens) {
  if (tokens.length === 1 && /^\d+$/.test(tokens[0])) {
    return Number(tokens[0]);
  }

  const words = tokens.map((token) => token.toLowerCase());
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

function parseAlarmCommand(text) {
  const tokens = (text || "")
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean);
  const absoluteIndex = tokens.findIndex((token) =>
    ["at", "for"].includes(token),
  );
  const relativeIndex = tokens.indexOf("in");

  if (absoluteIndex !== -1 && relativeIndex !== -1) {
    return { error: "ambiguous" };
  }
  if (absoluteIndex !== -1) {
    return parseAbsoluteTime(tokens.slice(absoluteIndex + 1));
  }
  if (relativeIndex !== -1) {
    return parseRelativeTime(tokens.slice(relativeIndex + 1));
  }
  return { error: "missing at/for/in" };
}

function parseAbsoluteTime(expression) {
  if (expression.length === 0) return { error: "missing time" };
  if (expression.length === 1 && expression[0] === "midnight") {
    return absoluteResult(0, 0);
  }
  if (expression.length === 1 && expression[0] === "noon") {
    return absoluteResult(12, 0);
  }

  let period = null;
  const lastToken = expression[expression.length - 1];
  if (["am", "pm"].includes(lastToken)) period = expression.pop();

  let hour = wordsToNumber([expression[0]]);
  let consumed = 1;
  if (
    expression[0] === "twenty" &&
    ["one", "two", "three"].includes(expression[1])
  ) {
    hour = 20 + NUMBER_WORDS[expression[1]];
    consumed = 2;
  }
  if (hour === null) return { error: "invalid hour" };

  const minute =
    expression.length > consumed
      ? wordsToNumber(expression.slice(consumed))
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

function parseRelativeTime(expression) {
  const tokens = expression.filter((token) => token !== "and");
  if (tokens.length === 0) return { error: "missing duration" };

  let durationMinutes = 0;
  let index = 0;
  while (index < tokens.length) {
    const unitIndex = tokens.findIndex(
      (token, tokenIndex) =>
        tokenIndex >= index &&
        ["hour", "hours", "minute", "minutes"].includes(token),
    );
    if (unitIndex === -1 || unitIndex === index) {
      return { error: "invalid duration" };
    }

    const amount = wordsToNumber(tokens.slice(index, unitIndex));
    if (amount === null || amount <= 0) return { error: "invalid number" };
    durationMinutes += amount * (tokens[unitIndex].startsWith("hour") ? 60 : 1);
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

function formatAlarmTime(hour, minute) {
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
  const { chimeThenSpeak } = useCommandFeedback();

  const handleSetAlarm = useCallback(async () => {
    const cmd = (recognizedCommandRef.current || "").toLowerCase();
    const commandWords = cmd
      .replace(/[^a-z0-9 ]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .split(" ");
    if (commandWords[0] !== "set") return false;

    const alarmTimers = timers.filter(isAlarmTimer);
    const wordsAfterSet = commandWords.slice(1);
    const matchingAlarm = alarmTimers
      .map((timer) => ({
        timer,
        words: timer.name.toLowerCase().split(" "),
      }))
      .filter(({ words }) =>
        words.every((word, index) => wordsAfterSet[index] === word),
      )
      .sort((a, b) => b.words.length - a.words.length)[0]?.timer;

    const isGenericAlarmCommand = commandWords.includes("alarm");
    if (!matchingAlarm && !isGenericAlarmCommand) return false;

    let target = matchingAlarm;
    const isCurrentlyOn = (timer) =>
      workingTimersRef.current.some(
        (activeName) => activeName.toLowerCase() === timer.name.toLowerCase(),
      );

    if (target && isCurrentlyOn(target)) {
      chimeThenSpeak(`${target.name} is on. Stop it before changing its time.`);
      return false;
    }

    const existingNames = new Set(
      timers.map((timer) => timer.name.toLowerCase()),
    );
    if (!target && alarmTimers.length < MAX_ALARM_TIMERS) {
      const name = DEFAULT_ALARM_NAMES.find(
        (candidate) => !existingNames.has(candidate.toLowerCase()),
      );
      if (name) target = { name, type: "alarm" };
    }

    if (!target) {
      chimeThenSpeak(
        "All three alarm timers are set up. Say set, an alarm name, and a new time to change one while it is off.",
      );
      return false;
    }

    const timingWords = matchingAlarm
      ? commandWords.slice(1 + matchingAlarm.name.split(" ").length)
      : commandWords.slice(commandWords.indexOf("alarm") + 1);
    const parsed = parseAlarmCommand(timingWords.join(" "));
    if (parsed.error) {
      chimeThenSpeak("I could not understand the alarm time.");
      return false;
    }

    const durationSeconds = Math.ceil((parsed.fireAt - Date.now()) / 1000);
    if (durationSeconds <= 0) {
      chimeThenSpeak("That alarm time has already passed.");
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
        chimeThenSpeak(
          `${name} set for ${formatAlarmTime(parsed.hour, parsed.minute)}.`,
        );
      } else {
        chimeThenSpeak(
          `${name} set in ${formatDurationSpeech(durationSeconds)}.`,
        );
      }
      lastCommandRef.current = `set ${name}`;
    } catch (error) {
      console.error("alarm timer creation failed", error);
      chimeThenSpeak("Failed to set alarm.");
      return false;
    }
    return true;
  }, [
    chimeThenSpeak,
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
