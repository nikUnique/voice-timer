import { toDativeVariants } from "./ru_declension";
import { russianGender } from "./helpers";

export const mediaPaused = () => "Медиа на паузе";
export const mediaResumed = () => "Медиа продолжено";
export const volume = (percent) => `Громкость ${percent * 100}`;
export const next = () => "Следующий";
export const previous = () => "Предыдущий";
export const timerAppWentToSleep = () => "Приложение таймера уснуло";
export const timerReady = () => "Таймер готов";
export const mediaPausedShort = () => "Медиа на паузе";
export const timerAlreadyActive = (name) => `Таймер ${name} уже активен`;
export const alarmOnStopBeforeChange = (name) => {
  const g = russianGender(name);
  const verb = g === "f" ? "включена" : g === "n" ? "включено" : "включён";
  return `${name} ${verb}. Остановите его перед изменением времени.`;
};
export const allAlarmsSet = () =>
  "Все три будильника настроены. Скажите установи, имя будильника и новое время, чтобы изменить выключенный.";
export const couldNotUnderstandAlarmTime = () =>
  "Не удалось понять время будильника.";
export const alarmTimePassed = () => "Это время будильника уже прошло.";
export const alarmSetFor = (name, time) => {
  const g = russianGender(name);
  const verb =
    g === "f" ? "установлена" : g === "n" ? "установлено" : "установлен";
  return `${name} ${verb} на ${time}.`;
};
export const alarmSetIn = (name, dur) => {
  const g = russianGender(name);
  const verb =
    g === "f" ? "установлена" : g === "n" ? "установлено" : "установлен";
  return `${name} ${verb} через ${dur}.`;
};
export const failedToSetAlarm = () => "Не удалось установить будильник.";
export const neverMind = () => "Ладно, не дождался ответа.";
export const nextShort = () => "Следующий";
export const previousShort = () => "Предыдущий";
export const neverMindShort = () => "Ладно, не дождался ответа.";
export const callConfirm = (wants, name, action) => {
  const dative = toDativeVariants(name)[0] || name;
  return `Вы уверены, что хотите ${wants} ${dative}? Скажите "да, ${action} ${dative}" для подтверждения.`;
};
export const contactLost = () =>
  "Не удалось найти контакт, которому нужно позвонить.";
export const callCancelled = () => "Хорошо, звонок отменён.";
export const callStarted = (action, name) => `${action} ${toDativeVariants(name)[0] || name}.`;
