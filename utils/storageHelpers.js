import { getItemFromStorage } from "./helpers";
import { getSharedObject, updateSharedObject } from "./sharedVariables";

// The shared lists live in JS memory only, so a background JS restart
// empties them while storage still holds the paused timers. Restore
// regardless of AppState: in the background there may never be an
// "active" transition to trigger this.
export const updatePausedTimerNames = async function () {
  if (getSharedObject().pausedTimerNames.length === 0) {
    const pausedTimerNames = await getItemFromStorage("pausedTimerNames");
    if (pausedTimerNames) {
      updateSharedObject({ pausedTimerNames });
    }
  }
};
