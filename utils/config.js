import i18n from "../src/i18n";

export const MAX_HISTORY = 300;
export const MAX_RUNNING_TIMERS = 5;
export const MAX_ALARM_TIMERS = 3;
export const MAX_RUNNING_ALARMS = 3;
export const DEFAULT_ALARM_NAMES = ["Custom one", "Custom two", "Custom three"];
export const DEFAULT_ALARM_NAMES_RU = [
  "Собственный один",
  "Собственный два",
  "Собственный три",
];
export const DIM_PERCENTAGE = 0;
export const DIM_TIMEOUT = 60;
export const BACKGROUND_DELAY = 10800;
export const TTS_TIMEOUT = 10000;
export const CONTACT_LIMIT = 20;
export const CALL_TIMEOUT = 7000;
// Window in which a skip command must be repeated to count as the
// deliberate double utterance that triggers the track change.
export const SKIP_DOUBLE_UTTERANCE_WINDOW_MS = 5000;
export const PHONE_TIMEOUT = 12000;
export const MINUTE_CALL_TIMEOUT = 60000;
export const BOOT_MIN_MS = 700;
export const BOOT_SAFETY_MS = 4000;
export const BOOT_FADE_MS = 0;

// How often the Commands screen re-checks external media playback while it
// is focused. External apps never pass through our handlers, so this poll is
// the only way the list learns media started or stopped.
export const COMMANDS_RUNTIME_POLL_MS = 5000;
// Seconds between the success chime and the spoken feedback for voice
// commands. The chime is the instant "I heard you" ack; the voice is the
// detail. A small gap keeps the two from overlapping. Tune on device.
export const SUCCESS_CHIME_GAP = 0;
export const VOICE_FEEDBACK_SPEEDS = [
  { label: "Slow", value: 0.3 },
  { label: "Normal", value: 0.5 },
  { label: "Fast", value: 0.8 },
  { label: "Super Fast", value: 1 },
];

export const options = {
  taskName: "Timer",
  taskTitle: i18n.t("notifications.backgroundServiceTitle"),
  taskDesc: i18n.t("notifications.backgroundServiceDescription"),
  taskIcon: {
    name: "ic_launcher_notification",
    type: "drawable",
  },
  color: "#edf2ff",
  linkingURI: "voice_timer://timer",
  foregroundServiceType: ["specialUse", "microphone"],
};
