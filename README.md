# Voice Timer

A hands-free, voice-controlled timer for Android. Start, pause, resume, and
stop timers - and control media and phone calls - entirely by speaking.
Recognition runs fully offline (Vosk), so it works anywhere, with no network
and no cloud account.

> The point isn't that it's a timer - it's that you rarely have to touch the
> screen. Wet hands, busy hands, both hands full: just talk.

## Features

- **Voice-first control** - start, pause, resume, stop, and check your timers by
  speaking. You can also set up to three named timers by voice. Creating
  and deleting regular timers is done on-screen.
- **Offline recognition** - Vosk runs on-device; no internet required, so it
  works anywhere.
- **Spoken feedback** - a short chime confirms your command landed, then the
  app speaks the result. A banner shows exactly what was heard, holds for five
  seconds, then fades. If the app doesn't confirm, you know it didn't hear you.
- **Runs in the background** - timers keep counting with the screen off; an
  ongoing notification tracks the active timer, and tapping it jumps straight
  to it.
- **Sleep state** - put the app to sleep to stop it listening. A small, curated
  set of commands (stop a ringing timer, media control, wake up) still works.
- **Media control** - pause/play all media and skip tracks by voice.
- **Phone calls** - add contacts on the Contacts screen, then call them by voice
  with a spoken confirmation ("if you want to call John, say yes, call John"),
  including short-call and minute-call variants that hang up for you.

## Voice commands

Commands are matched to timers by whole-word name, so `stop four` and
`stop fourteen` are never confused.

| Group       | Say                          | Does                                               |
| ----------- | ---------------------------- | -------------------------------------------------- |
| **Timers**  | `start [name]`               | Start a named timer                                |
|             | `pause [name]`               | Pause it                                           |
|             | `resume [name]`              | Resume a paused timer                              |
|             | `stop [name]`                | Stop/reset it (while asleep, only a ringing timer) |
|             | `repeat`                     | Re-run the last individual timer command           |
|             | `status [name]`              | Report one timer's state                           |
|             | `status report`              | Report all timers                                  |
|             | `stop finished`              | Reset every ringing timer                          |
| **Timer**   | `set timer for seven thirty pm` | Create a timer in the next available slot         |
|             | `set wake up in twenty minutes` | Set a named timer                            |
| **Sleep**   | `timer sleep`                | Stop listening (most commands blocked)             |
|             | `timer wake up`              | Resume listening                                   |
| **Media**   | `pause all media`            | Pause all media playback                           |
|             | `play all media`             | Resume paused media                                |
|             | `play forward` / `play backward` / `seek back` | Change track / seek back, say twice (off by default - enable in Settings) |
| **Calls**   | `call [contact]`             | Start a call, with voice confirmation              |
|             | `short call` / `minute call` | Same, but auto-hangs-up after a set time           |
|             | `answer call`                | Answer an incoming call                            |
| **Utility** | `time`                       | Speak the current time                             |
|             | `volume up` / `volume down`  | Adjust device volume                               |

Anything blocked by the current state - media playing, the app asleep, or a
per-command toggle in Settings - is greyed out with a reason on the **Commands**
screen, which updates live while you use the app.

These timers appear in the timer list with a **TIMER** marker. The defaults are
`Timer one`, `Timer two`, and `Timer three`; you can rename them and address them
by their current names. A `set` command can configure one only while it is
off. It starts the timer, which can then be stopped using the usual timer
controls. These slots are separate from the five regular active timer slots.
Clock times support `at` or `for` (with optional `am`/`pm`); durations support
`in` with hours and minutes.

## Screens

- **Timers** - the main screen: the timer list, the recognized-command banner,
  and mic status.
- **Commands** - the full command reference, with live availability states.
- **Create Timer** - keypad-based timer creation.
- **Settings** - voice feedback, volume behavior, skip-command toggle, and more.
- **History / Contacts / About** - timer history, call contacts, and app info.

## Tech stack

- **React Native 0.86 · React 19 · Expo SDK 57** - bare workflow, so `android/`
  lives in the repo.
- **Vosk** (`react-native-vosk`) - offline speech recognition.
- **react-native-tts** - spoken feedback.
- **@notifee/react-native** - ongoing and alerting notifications.
- **react-native-background-actions** - background execution.
- **mitt** - the in-app event bus (`utils/EventEmitter.js`).
- Custom native modules: `AudioFocusModule` (mic ownership / Bluetooth mic) and
  `NativeUtilsModule` (device controls).

## Build & run

You'll need Node, the Expo toolchain, and an Android SDK. From the project root:

```bash
npm install         # installs deps and re-applies patches (patch-package)

npm run android     # build + install a debug build on a connected device
npm run bir         # assemble a release APK, install via adb, and launch
npm run adbLog      # filtered logcat (Vosk, notifications, JS errors)
npm run gradleClean # clean Gradle build artifacts
```

`npm run bir` is the main loop for testing a release build on-device.

> **A note on patches:** this repo patches `react-native-vosk`
> (`patches/react-native-vosk+2.1.7.patch`) to expose the recognizer's
> buffer-reset, so the app never mistakes its own text-to-speech for a command.
> `patch-package` re-applies it automatically on `npm install`. If you ever
> upgrade Vosk, regenerate the patch.
>
> A second patch (`patches/react-native+0.86.3.patch`) adjusts
> `JavaTimerManager.kt` so timers keep scheduling in background, sleep, and
> headless-JS states, and fixes Hermes bytecode path handling for the CMake
> build. It is also re-applied automatically by `patch-package`.

### ICU dependency and configuration

ICU (International Components for Unicode) is a native C/C++ library that provides Unicode and internationalization functionality, such as locale-aware date and number formatting.

In this project, Hermes uses ICU as part of its native build configuration. Therefore, the machine building the Android release APK must have ICU development files installed and discoverable by CMake.

ICU is a build-time dependency, not an npm package. Users do not need to install it separately on their Android devices.

To tell CMake where ICU is installed, export the `ICU_ROOT` environment variable:

```bash
export ICU_ROOT="/absolute/path/to/icu/installation/usr"
```

For our current Ubuntu environment:

```bash
export ICU_ROOT="$HOME/.cache/icu-dev/root/usr"
```

To make this configuration persistent across terminal sessions, add the following to `~/.bashrc`:

```bash
# Point Hermes CMake to the local ICU development installation.
export ICU_ROOT="$HOME/.cache/icu-dev/root/usr"
```

Apply the change by running:

```bash
source ~/.bashrc
```

The path shown above is specific to our current Ubuntu installation. Other developers should replace it with the path to their own ICU installation, depending on their operating system.

The variable must be exported in the environment used to launch Gradle so that CMake can discover ICU during the Hermes native build.

## Development

- **Lint & format:** `npx eslint <files>` and `npx prettier --check <files>`.
- **No test suite** - verification is lint plus on-device manual testing.
- A **Logs** screen exists for on-device debugging; it is shown only when
  `EXPO_PUBLIC_LOGGING_ENABLED` is "true" in `.env.local`, which is not in the
  repo.
- Design notes and project history live in [`memory-bank/`](./memory-bank).

## License

Released under the [MIT License](./LICENSE).

Copyright (c) 2026 Nik
