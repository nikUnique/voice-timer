import { memo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { Text } from "../../ui/AppText";

import { Colors } from "../../constants/colors";
import { RADIUS } from "../../constants/radius";
import { SPACE } from "../../constants/spacing";
import { FONT } from "../../constants/typography";
import { useTranslation } from "react-i18next";
import { useSettingsData } from "../../context/VoiceRecognizerContext";
import useSettingsFunctions from "../../hooks/SettingsScreen/useSettingsFunctions";
import useSettingsStyles from "../../hooks/SettingsScreen/useSettingsStyles";

export default memo(function Language() {
  const { t } = useTranslation();
  const [showLanguage, setShowLanguage] = useState(false);

  const { settingSection, setting, heading, settingLabel, settingBtn } =
    useSettingsStyles();

  const { updateSettingsInStorage } = useSettingsFunctions();

  const {
    setVoiceEnabled,

    language,
    isLanguageInitializing,
    requestLanguageSwitch,
  } = useSettingsData();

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
    <>
      <View style={settingSection}>
        <Text style={heading}>{t("settings.language")}</Text>

        <View style={[setting, { borderBottomWidth: 0, marginBottom: 0 }]}>
          <Pressable
            onPress={() => setShowLanguage(!showLanguage)}
            disabled={isLanguageInitializing}
          >
            <Text
              style={[
                settingLabel,
                settingBtn,
                showLanguage && styles.unfoldedBtn,
              ]}
            >
              {t("settings.language")}: {language === "ru" ? "Русский" : "English"}
            </Text>
          </Pressable>

          <View>
            {showLanguage &&
              [
                { value: "en", label: "English" },
                { value: "ru", label: "Русский" },
              ].map((option, i, arr) => (
                <Pressable
                  key={option.value}
                  disabled={isLanguageInitializing}
                  onPress={() => {
                    if (isLanguageInitializing) return;
                    requestLanguageSwitch(option.value);
                    setShowLanguage(false);
                    updateSettingsInStorage("language", option.value);
                    setVoiceEnabled(false);
                    setTimeout(() => setVoiceEnabled(true), 100);
                  }}
                >
                  <View
                    style={[
                      optionView,
                      i === arr.length - 1 && styles.lastOption,
                    ]}
                  >
                    <Text style={optionText}>{option.label}</Text>
                  </View>
                </Pressable>
              ))}
          </View>
        </View>
      </View>
    </>
  );
});

const styles = StyleSheet.create({
  unfoldedBtn: {
    marginBottom: SPACE.xl,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACE.md,
  },
  stepBtn: {
    alignItems: "center",
    justifyContent: "center",
    width: 36,
    height: 36,
    backgroundColor: Colors.primaryTint90,
    borderRadius: "50%",
  },

  lastOption: {
    borderBottomWidth: 0,
  },
});
