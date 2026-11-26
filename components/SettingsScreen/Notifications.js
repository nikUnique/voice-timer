import { memo } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { Text } from "../../ui/AppText";

import { Colors } from "../../constants/colors";
import { FONT } from "../../constants/typography";
import { SPACE } from "../../constants/spacing";
import useSettingsStyles from "../../hooks/SettingsScreen/useSettingsStyles";
import { ExpandableSetting } from "../../ui/ExpandableSetting";
import { openNotificationChannelSettings } from "../../utils/helpers";
import { useTranslation } from "react-i18next";

export default memo(function Notifications() {
  const { t } = useTranslation();
  const { settingSection, settingDescription, heading, settingBtn } =
    useSettingsStyles();

  const notificationText = {
    color: Colors.primaryTint90,
    fontSize: FONT.subheading,
  };

  return (
    <View style={[settingSection, styles.lastSettingPart]}>
      <Text style={heading}>{t("settings.notifications.title")}</Text>

      <Pressable
        onPress={async () => {
          openNotificationChannelSettings("RN_BACKGROUND_ACTIONS_CHANNEL");
        }}
      >
        <View style={[settingBtn, { marginBottom: SPACE.md }]}>
          <Text style={notificationText}>
            {t("settings.notifications.hideBackgroundService")}
          </Text>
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
  lastSettingPart: {
    borderBottomWidth: 0,
  },
});
