import notifee, { AndroidImportance } from "@notifee/react-native";
import i18n from "../src/i18n";

export function registerChannelsAndService(language) {
  const t = (key, fallback) => i18n.t(key, { lng: language, defaultValue: fallback });

  const channelNames = {
    full: t("notifications.channelAlarm", "Channel with custom sound"),
    nonPopup: t("notifications.channelNoPopup", "Channel without pop-up notification"),
    silent: t("notifications.channelSilent", "Channel with silent mode"),
  };

  async function recreate(id, config) {
    try {
      await notifee.deleteChannel(id);
    } catch (_e) {
      // Channel may not exist yet.
    }
    await notifee.createChannel({ id, ...config });
  }

  // Ensure the channel exists
  async function prepareChannel() {
    await recreate("full-screen-channel", {
      name: channelNames.full,
      vibration: false,
      bypassDnd: true,
      importance: AndroidImportance.HIGH,
    });
  }

  prepareChannel();

  async function prepareSecondChannel() {
    await recreate("non-pop-up-notification-channel", {
      name: channelNames.nonPopup,
      vibration: false,
      bypassDnd: true,
      importance: AndroidImportance.HIGH,
    });
  }

  prepareSecondChannel();

  // Ensure the channel exists
  async function loadChannel() {
    await recreate("channel-with-silent-mode", {
      name: channelNames.silent,
      importance: AndroidImportance.LOW,
      vibration: false,
    });
  }

  loadChannel();
}
