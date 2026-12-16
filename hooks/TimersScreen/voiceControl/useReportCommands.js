import { useRefsData, useSettingsData } from "../../../context/VoiceRecognizerContext";
import {
  formatStatusSpeech,
  getItemFromStorage,
  getTimePhrase,
  hasPhrase,
} from "../../../utils/helpers";
import { getSharedObject, updateSharedObject } from "../../../utils/sharedVariables";
import { updatePausedTimerNames } from "../../../utils/storageHelpers";
import { useCommandFeedback } from "../../shared/useCommandFeedback";

function nameKey(name) {
  return String(name || "").toLowerCase().trim();
}

function uniqueNames(names) {
  const seen = new Set();
  const result = [];

  for (const name of names || []) {
    if (!name) continue;
    const key = nameKey(name);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(name);
  }

  return result;
}

export function useReportCommands() {
  const { recognizedCommandRef, commandsRef, timers } = useRefsData();
  const { language } = useSettingsData();

  const { chimeThenSpeak } = useCommandFeedback();

  function handleTimeReport() {
    const { TIME } = commandsRef?.current ?? {};
    if (!hasPhrase(recognizedCommandRef.current, TIME)) return;
    chimeThenSpeak(getTimePhrase(new Date(), language));
  }

  async function handleStatusReport() {
    const { STATUS_REPORT } = commandsRef?.current ?? {};
    if (!hasPhrase(recognizedCommandRef.current, STATUS_REPORT)) return;

    await updatePausedTimerNames();

    // The in-memory shared lists alone proved unreliable as the only
    // source (they reset with the JS context and can go stale). Derive
    // each configured timer's state from its persisted per-timer
    // storage record, which pause/resume/start/save-on-background all
    // write, and reconcile it with the shared lists. A stored state
    // wins over a stale list entry for the same timer; alerting wins
    // over both.
    const shared = getSharedObject() ?? {};
    const storedAlerting =
      (await getItemFromStorage("alertingTimerNames").catch(() => null)) || [];

    const alertingTimerNames = uniqueNames([
      ...(shared.alertingTimerNames || []),
      ...storedAlerting,
    ]);
    const alertingKeys = new Set(alertingTimerNames.map(nameKey));

    const stateByKey = new Map();
    await Promise.all(
      (timers || []).map(async (timer) => {
        if (!timer?.name) return;
        const stored = await getItemFromStorage(
          `timerState-${timer.name}`,
        ).catch(() => null);
        if (
          stored?.name === timer.name &&
          (stored.timerState === "paused" || stored.timerState === "running")
        ) {
          stateByKey.set(nameKey(timer.name), stored.timerState);
        }
      }),
    );

    const derivedPaused = (timers || [])
      .filter((timer) => stateByKey.get(nameKey(timer?.name)) === "paused")
      .map((timer) => timer.name);
    const derivedRunning = (timers || [])
      .filter((timer) => stateByKey.get(nameKey(timer?.name)) === "running")
      .map((timer) => timer.name);

    const pausedTimerNames = uniqueNames([
      ...(shared.pausedTimerNames || []),
      ...derivedPaused,
    ]).filter((name) => {
      const key = nameKey(name);
      return !alertingKeys.has(key) && stateByKey.get(key) !== "running";
    });
    const pausedKeys = new Set(pausedTimerNames.map(nameKey));

    const runningTimerNames = uniqueNames([
      ...(shared.runningTimerNames || []),
      ...derivedRunning,
    ]).filter((name) => {
      const key = nameKey(name);
      return (
        !alertingKeys.has(key) &&
        !pausedKeys.has(key) &&
        stateByKey.get(key) !== "paused"
      );
    });

    // Self-heal the shared lists so later consumers see the same truth.
    updateSharedObject({
      pausedTimerNames,
      runningTimerNames,
      alertingTimerNames,
    });

    chimeThenSpeak(
      formatStatusSpeech(
        runningTimerNames,
        pausedTimerNames,
        alertingTimerNames,
        language,
      ),
    );
  }

  return { handleTimeReport, handleStatusReport };
}
