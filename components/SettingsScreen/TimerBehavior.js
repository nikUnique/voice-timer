import { memo, useState } from "react";
import { Pressable, StyleSheet, Switch, View } from "react-native";

import { Text } from "../../ui/AppText";

import { Colors } from "../../constants/colors";
import { RADIUS } from "../../constants/radius";
import { SPACE } from "../../constants/spacing";
import { FONT } from "../../constants/typography";
import { useSettingsData } from "../../context/VoiceRecognizerContext";
import useSettingsFunctions from "../../hooks/SettingsScreen/useSettingsFunctions";
import useSettingsStyles from "../../hooks/SettingsScreen/useSettingsStyles";
import { useTranslation } from "react-i18next";

const AUTO_STOP_OPTIONS = [15, 30, 60, 180, 300, 600, 0];

function autoStopLabel(t, seconds) {
  if (seconds === 0) return t("settings.timerBehavior.never");
  if (seconds < 60) return t("settings.timerBehavior.seconds", { count: seconds });
  const minutes = seconds / 60;
  return t("settings.timerBehavior.minutes", { count: minutes });
}

export default memo(function TimerBehavior() {
  const { t } = useTranslation();
  const [showAutoStopOptions, setShowAutoStopOptions] = useState(false);

  const {
    autoStopAlarmTimeout,
    setAutoStopAlarmTimeout,
    isVibrating,
    setIsVibrating,
  } = useSettingsData();

  const {
    settingSection,
    setting,
    heading,
    settingLabel,
    settingBtn,
    switchBox,
  } = useSettingsStyles();
  const { updateSettingsInStorage, autoStopTimeoutLabel } =
    useSettingsFunctions();

  const optionView = {
    fontSize: FONT.subheading,
    padding: SPACE.sm,
    margin: SPACE.sm,
    marginLeft: 0,
    backgroundColor: Colors.whiteAlpha20,
    borderRadius: RADIUS.chip,
    borderBottomColor: Colors.primaryTint90,
    borderBottomWidth: 1,
  };

  const optionText = {
    color: Colors.primaryTint90,
    fontSize: FONT.body,
  };
  return (
    <View style={settingSection}>
      <Text style={heading}>{t("settings.timerBehavior.title")}</Text>
      <View style={setting}>
        <Pressable
          onPress={() => {
            setShowAutoStopOptions(!showAutoStopOptions);
          }}
        >
          <Text
            style={[
              settingLabel,
              settingBtn,
              showAutoStopOptions && styles.unfoldedBtn,
            ]}
          >
            {t("settings.timerBehavior.autoStopAlarmAfter")}{" "}
            {autoStopAlarmTimeout
              ? autoStopTimeoutLabel(autoStopAlarmTimeout)
              : t("settings.timerBehavior.never")}
          </Text>
        </Pressable>

        <View>
          {showAutoStopOptions &&
            AUTO_STOP_OPTIONS.map((option, i, arr) => (
              <Pressable
                key={option}
                onPress={() => {
                  setAutoStopAlarmTimeout(option);
                  setShowAutoStopOptions(false);
                  updateSettingsInStorage("autoStopAlarmTimeout", option);
                }}
              >
                <View
                  style={[
                    optionView,
                    i === arr.length - 1 && styles.lastOption,
                  ]}
                >
                  <Text style={optionText}>{autoStopLabel(t, option)}</Text>
                </View>
              </Pressable>
            ))}
        </View>
      </View>

      <View style={[switchBox, setting, { borderBottomWidth: 0, marginBottom: 0 }]}>
        <Text style={settingLabel}>{t("settings.timerBehavior.timerVibrate")}</Text>

        <Switch
          value={isVibrating}
          onValueChange={(value) => {
            setIsVibrating(value);
            updateSettingsInStorage("isVibrating", value);
          }}
          thumbColor={Colors.primaryTint90}
          trackColor={{
            true: Colors.primaryTint40,
          }}
        />
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  unfoldedBtn: {
    marginBottom: SPACE.xl,
  },

  lastOption: {
    borderBottomWidth: 0,
  },
});
