import { memo, useEffect, useState } from "react";
import { AppState, NativeModules, Pressable, StyleSheet, View } from "react-native";

import { Text } from "../../ui/AppText";

import { Colors } from "../../constants/colors";
import { FONT } from "../../constants/typography";
import { SPACE } from "../../constants/spacing";
import useSettingsStyles from "../../hooks/SettingsScreen/useSettingsStyles";
import { ExpandableSetting } from "../../ui/ExpandableSetting";
import { StatusIndicator } from "../../ui/StatusIndicator";
import { openNotificationChannelSettings } from "../../utils/helpers";
import { useTranslation } from "react-i18next";

const BACKGROUND_SERVICE_CHANNEL_ID = "RN_BACKGROUND_ACTIONS_CHANNEL";

export default memo(function Notifications() {
  const { t } = useTranslation();
  const { settingSection, settingDescription, heading, settingBtn } =
    useSettingsStyles();

  const [isHidden, setIsHidden] = useState(null);

  useEffect(() => {
    let isMounted = true;

    async function checkHidden() {
      const hidden =
        await NativeModules.NativeUtilsModule.isNotificationChannelHidden(
          BACKGROUND_SERVICE_CHANNEL_ID,
        ).catch(() => false);
      if (isMounted) {
        setIsHidden(Boolean(hidden));
      }
    }

    checkHidden();
    const subscription = AppState.addEventListener("change", checkHidden);

    return () => {
      isMounted = false;
      subscription.remove();
    };
  }, []);

  const notificationText = {
    color: Colors.primaryTint90,
    fontSize: FONT.subheading,
  };

  return (
    <View style={[settingSection, styles.lastSettingPart]}>
      <Text style={heading}>{t("settings.notifications.title")}</Text>

      <Pressable
        onPress={async () => {
          openNotificationChannelSettings(BACKGROUND_SERVICE_CHANNEL_ID);
        }}
      >
        <View style={[settingBtn, styles.btnRow, { marginBottom: SPACE.md }]}>
          <Text style={[notificationText, styles.btnLabel]}>
            {t("settings.notifications.hideBackgroundService")}
          </Text>
          {isHidden !== null && (
            <StatusIndicator
              color={isHidden ? Colors.doneColor : Colors.pausedColor}
              text={t(
                isHidden
                  ? "settings.notifications.hidden"
                  : "settings.notifications.visible",
              )}
            />
          )}
        </View>
        <ExpandableSetting
          descriptionStyle={settingDescription}
          description={t("settings.notifications.whyRemove")}
        />
      </Pressable>
    </View>
  );
});

const styles = StyleSheet.create({
  btnRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: SPACE.md,
  },

  btnLabel: {
    flexShrink: 1,
  },

  lastSettingPart: {
    borderBottomWidth: 0,
  },
});
