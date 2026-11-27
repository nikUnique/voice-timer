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

function russianPluralSuffix(count) {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return "one";
  if ([2, 3, 4].includes(mod10) && ![12, 13, 14].includes(mod100)) return "few";
  return "many";
}

function autoStopLabel(t, seconds, language) {
  if (seconds === 0) return t("settings.timerBehavior.never");
  const isRussian = String(language || "").startsWith("ru");
  if (seconds < 60) {
    const key = isRussian
      ? `settings.timerBehavior.seconds_${russianPluralSuffix(seconds)}`
      : "settings.timerBehavior.seconds";
    return t(key, { count: seconds });
  }
  const minutes = seconds / 60;
  const key = isRussian
    ? `settings.timerBehavior.minutes_${russianPluralSuffix(minutes)}`
    : "settings.timerBehavior.minutes";
  return t(key, { count: minutes });
}

export default memo(function TimerBehavior() {
  const { t, i18n } = useTranslation();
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
                  <Text style={optionText}>{autoStopLabel(t, option, i18n.language)}</Text>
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
