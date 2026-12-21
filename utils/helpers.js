import { toWords } from "to-words";
import AsyncStorage from "@react-native-async-storage/async-storage";
import BackgroundService from "react-native-background-actions";

import { NativeModules, PermissionsAndroid, Platform } from "react-native";

import { getSharedObject, updateSharedObject } from "./sharedVariables";
import { BACKGROUND_DELAY } from "./config";

export const sleep = async (time) => {
  return new Promise((resolve) => {
    setTimeout(resolve, time * 1000);
  });
};

export function isAlarmTimer(timer) {
  return (
    timer?.type === "alarm" ||
    /^alarm(?: (?:one|two|three|1|2|3))?$/i.test(timer?.name || "") ||
    /^будильник(?: (?:один|два|три|1|2|3))?$/i.test(timer?.name || "")
  );
}

export function getRunningTimerCounts(timers = [], workingTimerNames = []) {
  const alarmNames = new Set(
    timers.filter(isAlarmTimer).map((timer) => timer.name.toLowerCase()),
  );
  const activeNames = new Set(
    workingTimerNames.map((name) => name.toLowerCase()),
  );

  return [...activeNames].reduce(
    (counts, name) => {
      if (alarmNames.has(name)) counts.alarms += 1;
      else counts.timers += 1;
      return counts;
    },
    { timers: 0, alarms: 0 },
  );
}

export function formatDurationSpeech(seconds, language = "en", accusative = false) {
  if (!Number.isFinite(seconds)) seconds = 0;
  const remainingSeconds = Math.max(0, Math.floor(Number(seconds) || 0));
  const hours = Math.floor(remainingSeconds / 3600) || 0;
  const minutes = Math.floor((remainingSeconds % 3600) / 60) || 0;
  const leftoverSeconds = remainingSeconds % 60 || 0;
  const parts = [];

  if (language === "ru") {
    const russianUnit = (value, forms) => {
      const lastTwoDigits = value % 100;
      const lastDigit = value % 10;
      if (lastTwoDigits >= 11 && lastTwoDigits <= 14) return forms[2];
      if (lastDigit === 1) return forms[0];
      if (lastDigit >= 2 && lastDigit <= 4) return forms[1];
      return forms[2];
    };

    if (hours > 0)
      parts.push(
        `${toWords(Number.isFinite(hours) ? hours : 0, { localeCode: "ru-RU", gender: "masculine", casing: "lower" })} ${russianUnit(hours, ["час", "часа", "часов"])}`,
      );
    if (minutes > 0)
      parts.push(
        `${toWords(Number.isFinite(minutes) ? minutes : 0, { localeCode: "ru-RU", gender: "feminine", casing: "lower" })} ${russianUnit(minutes, ["минута", "минуты", "минут"])}`,
      );
    if (leftoverSeconds > 0 || parts.length === 0) {
      parts.push(
        `${toWords(Number.isFinite(leftoverSeconds) ? leftoverSeconds : 0, { localeCode: "ru-RU", gender: "feminine", casing: "lower" })} ${russianUnit(leftoverSeconds, ["секунда", "секунды", "секунд"])}`,
      );
    }
let result = parts.join(" ");
    if (accusative) {
      result = result
        .replace(/одна/g, "одну")
        .replace(/минута/g, "минуту")
        .replace(/секунда/g, "секунду");
    }
    return result;
  }

  if (hours > 0) parts.push(`${hours} hour${hours === 1 ? "" : "s"}`);
  if (minutes > 0) {
    parts.push(`${minutes} minute${minutes === 1 ? "" : "s"}`);
  }
  if (leftoverSeconds > 0 || parts.length === 0) {
    parts.push(`${leftoverSeconds} second${leftoverSeconds === 1 ? "" : "s"}`);
  }

  return parts.join(" ");
}

export const formatTime = (seconds) => {
  const hours = Math.floor(seconds / 3600);
  const minutes = seconds >= 60 ? Math.floor(seconds / 60) % 60 : "";
  const secs = seconds % 60;
  if (seconds < 0) {
    return `00:00`;
  }
  return `${hours ? String(hours).padStart(2, "0") + ":" : ""}${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
};

export async function setItemInStorage(key, value) {
  try {
    const stringValue = JSON.stringify(value);
    await AsyncStorage.setItem(key, stringValue);
  } catch (error) {
    console.error("Error setting item in AsyncStorage: ", error);
  }
}

export async function getItemFromStorage(key) {
  try {
    const value = await AsyncStorage.getItem(key);
    return value !== null ? JSON.parse(value) : null;
  } catch (error) {
    console.error("Error getting item from storage: ", error);
    return null;
  }
}

export async function removeItemFromStorage(key) {
  try {
    await AsyncStorage.removeItem(key);
  } catch (error) {
    console.error("Error removing item from AsyncStorage ", error);
  }
}

export async function openNotificationChannelSettings(channelId) {
  if (Platform.OS === "android") {
    NativeModules.NativeUtilsModule.openNotificationChannel(channelId);

    await setItemInStorage("notificationSettingsOpened", "true");
  }
}

export function getTimePhrase(date = new Date(), language = "en") {
  const h = date.getHours();
  const m = date.getMinutes();

  const isRu = language === "ru";
  const periods = isRu
    ? ["ночью", "утром", "днём", "вечером", "ночью"]
    : [
        "at night",
        "in the morning",
        "in the afternoon",
        "in the evening",
        "at night",
      ];
  const period =
    h < 5
      ? periods[0]
      : h < 12
        ? periods[1]
        : h < 17
          ? periods[2]
          : h < 21
            ? periods[3]
            : periods[4];

  const h12 = h % 12 || 12;
  const pad = (n) => String(n).padStart(2, "0");

  if (isRu) {
    const hourWord = (hour) => {
      const lastTwoDigits = hour % 100;
      const lastDigit = hour % 10;
      if (lastTwoDigits >= 11 && lastTwoDigits <= 14) return "часов";
      if (lastDigit === 1) return "час";
      if (lastDigit >= 2 && lastDigit <= 4) return "часа";
      return "часов";
    };
    const minuteWord = (minute) => {
      const lastTwoDigits = minute % 100;
      const lastDigit = minute % 10;
      if (lastTwoDigits >= 11 && lastTwoDigits <= 14) return "минут";
      if (lastDigit === 1) return "минута";
      if (lastDigit >= 2 && lastDigit <= 4) return "минуты";
      return "минут";
    };
    return m === 0
      ? `Сейчас ${toWords(Number.isFinite(h) ? h : 0, { localeCode: "ru-RU", gender: "masculine", casing: "lower" })} ${hourWord(h)}.`
      : `Сейчас ${toWords(Number.isFinite(h) ? h : 0, { localeCode: "ru-RU", gender: "masculine", casing: "lower" })} ${hourWord(h)} ${toWords(Number.isFinite(m) ? m : 0, { localeCode: "ru-RU", gender: "feminine", casing: "lower" })} ${minuteWord(m)}.`;

  }

  // Quarter / half expressions
  if (m === 0) return `${h12} o'clock ${period}.`;
  if (m === 15) return `Quarter past ${h12} ${period}.`;
  if (m === 30) return `Half past ${h12} ${period}.`;
  if (m === 45) {
    const next = (h12 % 12) + 1;
    return `Quarter to ${next} ${period}.`;
  }
  if (m < 10) return `Just past ${h12} — ${h12}:${pad(m)} ${period}.`;
  if (m > 50) return `Almost ${(h12 % 12) + 1} ${period}.`;

  return `It's ${h12}:${pad(m)} ${period}.`;
}

export function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export function cleanStop() {
  updateSharedObject({ isTaskRunning: false });
  BackgroundService.stop();
  NativeModules.AudioFocusModule.releaseAudioFocus();
  console.log("BackgroundService stopped, audio focus released 🌜");
}

export const cleanName = (str) => {
  const value = String(str ?? "");
  return value
    .normalize("NFC")
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
};

export const normalize = (str) => {
  const value = String(str ?? "");
  const isRussian = /\p{Script=Cyrillic}/u.test(value);
  return cleanName(value).toLocaleLowerCase(
    isRussian ? "ru-RU" : "en-US",
  );
};

export function russianPlural(name) {
  const last = String(name ?? "")
    .trim()
    .toLowerCase()
    .slice(-1);
  return ["ы", "и"].includes(last);
}
export function russianGender(name) {
  const firstWord = String(name ?? "")
    .trim()
    .split(/\s+/)[0]
    .toLowerCase();
  // Cardinal numbers ending in -надцать are treated as masculine nouns
  // (e.g. "пятнадцать"), not feminine despite the soft sign.
  if (/надцать$/.test(firstWord)) return "m";
  const last = firstWord.slice(-1);
  if (["а", "я", "ь"].includes(last)) return "f";
  if (["о", "е", "ё"].includes(last)) return "n";
  return "m";
}
export function hasPhrase(text, phrase) {
  const normalizedText = normalize(text);
  const normalizedPhrase = normalize(phrase);

  if (!normalizedText || !normalizedPhrase) return false;

  return ` ${normalizedText} `.includes(` ${normalizedPhrase} `);
}

export const ensureBluetoothPermission = async () => {
  if (Platform.OS !== "android" || Platform.Version < 31) {
    return true; // not needed pre-Android 12
  }

  const alreadyGranted = await PermissionsAndroid.check(
    PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
  );
  if (alreadyGranted) {
    return true;
  }

  const granted = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
    {
      title: "Bluetooth Permission",
      message: "Allow access to use your Bluetooth headset microphone",
      buttonPositive: "Allow",
      buttonNegative: "Deny",
    },
  );

  return granted === PermissionsAndroid.RESULTS.GRANTED;
};

export function formatStatusSpeech(
  runningTimerNames,
  pausedTimerNames,
  alertingTimerNames,
  language = "en",
) {
  const isRu = language === "ru";
  const runningLabel = isRu ? "запущен" : "running";
  const pausedLabel = isRu ? "на паузе" : "paused";
  const alertingLabel = isRu ? "звонит" : "alerting";
  const timerWord = (n) =>
    isRu ? (n === 1 ? "таймер" : "таймеров") : n === 1 ? "timer" : "timers";
  const noTimers = isRu ? "Нет активных таймеров." : "No timers active.";

  const groups = [
    { label: runningLabel, names: runningTimerNames },
    { label: pausedLabel, names: pausedTimerNames },
    { label: alertingLabel, names: alertingTimerNames },
  ].filter(({ names }) => names.length);

  if (!groups.length) return noTimers;

  const header =
    groups
      .map(
        ({ label, names }) =>
          `${names.length} ${timerWord(names.length)} ${label}`,
      )
      .join(", ") + ".";

  const details = groups
    .map(({ label, names }) =>
      isRu
        ? `${label}: ${names.join(", ")}.`
        : `${label} timers: ${names.join(", ")}.`,
    )
    .join(" ");

  return `${header} ${details}`;
}

export const formatRingingResetSpeech = function (timerNames, language = "en") {
  const isRu = language === "ru";
  if (timerNames.length === 0)
    return isRu ? "Нечего останавливать." : "Nothing to stop.";
  if (timerNames.length === 1) {
    const g = russianGender(timerNames[0]);
    const verb = russianPlural(timerNames[0])
      ? "остановлены"
      : g === "f"
        ? "остановлена"
        : g === "n"
          ? "остановлено"
          : "остановлен";
    return isRu
      ? `таймер ${timerNames[0]} ${verb}.`
      : `timer ${timerNames[0]} stopped.`;
  }

  const last = timerNames[timerNames.length - 1];
  const rest = timerNames.slice(0, -1);
  const count = timerNames.length;
  return isRu
    ? `${count} таймеров остановлено. ${rest.join(", ")} и ${last}.`
    : `${count} timers stopped. ${rest.join(", ")} and ${last}.`;
};

export const backgroundTask = async () => {
  console.log("[BackgroundTask] started");
  try {
    // eslint-disable-next-line no-constant-condition
    while (true) {
      if (!getSharedObject()?.isTaskRunning) {
        break;
      }

      console.log("background task works 🤴");

      await sleep(BACKGROUND_DELAY);
    }
  } catch (error) {
    console.error("Error with task:", error);
  }
};

export function russianStarted(name) {
  if (russianPlural(name)) return "запущены";
  const g = russianGender(name);
  return g === "f" ? "запущена" : g === "n" ? "запущено" : "запущен";
}
export function russianResumed(name) {
  if (russianPlural(name)) return "продолжены";
  const g = russianGender(name);
  return g === "f" ? "продолжена" : g === "n" ? "продолжено" : "продолжен";
}
export function russianStopped(name) {
  if (russianPlural(name)) return "остановлены";
  const g = russianGender(name);
  return g === "f" ? "остановлена" : g === "n" ? "остановлено" : "остановлен";
}
