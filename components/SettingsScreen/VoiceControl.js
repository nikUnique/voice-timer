import { memo, useState } from "react";
import {
  Alert,
  PermissionsAndroid,
  Pressable,
  StyleSheet,
  Switch,
  View,
} from "react-native";

import { Slider } from "@miblanchard/react-native-slider";

import { Text } from "../../ui/AppText";

import { Colors } from "../../constants/colors";
import { RADIUS } from "../../constants/radius";
import { SPACE } from "../../constants/spacing";
import { FONT } from "../../constants/typography";
import { useSettingsData } from "../../context/VoiceRecognizerContext";
import useSettingsFunctions from "../../hooks/SettingsScreen/useSettingsFunctions";
import useSettingsStyles from "../../hooks/SettingsScreen/useSettingsStyles";
import { VOICE_FEEDBACK_SPEEDS } from "../../utils/config";
import { ExpandableSetting } from "../../ui/ExpandableSetting";
import { useTranslation } from "react-i18next";

function getSpeedLabel(t, value) {
  if (+value <= 0.3) return t("settings.voiceControl.slow");
  if (+value <= 0.6) return t("settings.voiceControl.normal");
  if (+value <= 0.9) return t("settings.voiceControl.fast");
  return t("settings.voiceControl.superFast");
}

function speedOptionLabel(t, optionLabel) {
  const map = {
    Slow: "slow",
    Normal: "normal",
    Fast: "fast",
    "Super Fast": "superFast",
  };
  return t(`settings.voiceControl.${map[optionLabel] ?? "normal"}`);
}

export default memo(function VoiceControl() {
  const { t } = useTranslation();
  const [showVoiceFeedbackSpeed, setShowVoiceFeedbackSpeed] = useState(false);

  const {
    settingSection,
    setting,
    heading,
    settingLabel,
    switchBox,
    settingBtn,
    settingDescription,
    slider,
  } = useSettingsStyles();

  const { updateSettingsInStorage, openSettings } = useSettingsFunctions();

  const {
    voiceEnabled,
    setVoiceEnabled,
    isVoiceFeedbackEnabled,
    setIsVoiceFeedbackEnabled,
    voiceFeedbackSpeedRef,
    voiceFeedbackPitchRef,
    microGranted,
    setMicroGranted,
  } = useSettingsData();

  const [voiceFeedbackSpeed, setVoiceFeedbackSpeed] = useState(
    voiceFeedbackSpeedRef.current,
  );
  const [voiceFeedbackPitch, setVoiceFeedbackPitch] = useState(
    voiceFeedbackPitchRef.current,
  );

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
        <Text style={heading}>{t("settings.voiceControl.title")}</Text>

        <View style={[switchBox, setting]}>
          <Text style={settingLabel}>{t("settings.voiceControl.enableVoiceCommands")}</Text>

          <Switch
            value={voiceEnabled}
            onValueChange={async (value) => {
              let localMicroGranted, permission;
              if (!microGranted) {
                permission = await PermissionsAndroid.request(
                  PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
                );
                // Required manual ask if never ask again was chosen before
                if (permission === "never_ask_again") {
                  permission = null;
                  Alert.alert(
                    t("settings.voiceControl.microphonePermissionRequired"),
                    t("settings.voiceControl.microphonePermissionMessage"),
                    [
                      { text: t("common.cancel"), style: "cancel" },
                      { text: t("settings.voiceControl.settings"), onPress: openSettings },
                    ],
                  );
                }

                localMicroGranted = await PermissionsAndroid.check(
                  PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
                );

                if (!localMicroGranted && !microGranted) {
                  return;
                }

                setMicroGranted(localMicroGranted);
              }

              setVoiceEnabled(value);
              updateSettingsInStorage("voiceEnabled", value);
            }}
            thumbColor={Colors.primaryTint90}
            trackColor={{
              true: Colors.primaryTint40,
            }}
          />
        </View>


        <View style={[switchBox, setting, !isVoiceFeedbackEnabled && { borderBottomWidth: 0, marginBottom: 0 }]}>
          <ExpandableSetting
            label={t("settings.voiceControl.enableVoiceFeedback")}
            labelStyle={settingLabel}
            descriptionStyle={settingDescription}
            description={t("settings.voiceControl.enableVoiceFeedbackDescription")}
          />

          <Switch
            value={isVoiceFeedbackEnabled}
            onValueChange={(value) => {
              setIsVoiceFeedbackEnabled(value);
              updateSettingsInStorage("isVoiceFeedbackEnabled", value);
            }}
            thumbColor={Colors.primaryTint90}
            trackColor={{
              true: Colors.primaryTint40,
            }}
          />
        </View>
        {isVoiceFeedbackEnabled && (
          <>
            <View style={setting}>
              <Pressable
                onPress={() => {
                  setShowVoiceFeedbackSpeed(!showVoiceFeedbackSpeed);
                }}
              >
                {
                  <Text
                    style={[
                      settingLabel,
                      settingBtn,
                      showVoiceFeedbackSpeed && styles.unfoldedBtn,
                    ]}
                  >
                    {t("settings.voiceControl.voiceFeedbackSpeed", { label: getSpeedLabel(t, voiceFeedbackSpeed) })}
                  </Text>
                }
              </Pressable>

              <View>
                {showVoiceFeedbackSpeed &&
                  VOICE_FEEDBACK_SPEEDS.map((option, i, arr) => (
                    <Pressable
                      key={option.value}
                      onPress={() => {
                        setVoiceFeedbackSpeed(+option.value);
                        setShowVoiceFeedbackSpeed(false);
                        voiceFeedbackSpeedRef.current = +option.value;

                        updateSettingsInStorage(
                          "voiceFeedbackSpeed",
                          +option.value,
                        );
                      }}
                    >
                      <View
                        style={[
                          optionView,
                          i === arr.length - 1 && styles.lastOption,
                        ]}
                      >
                        <Text style={optionText}>{speedOptionLabel(t, option.label)}</Text>
                      </View>
                    </Pressable>
                  ))}
              </View>
            </View>
            <View style={[setting, { borderBottomWidth: 0, marginBottom: 0 }]}>
              <Text style={[settingLabel, { paddingBottom: SPACE.xxxl }]}>
                {t("settings.voiceControl.voiceFeedbackPitch", { percent: Math.round(voiceFeedbackPitch * 100) })}
              </Text>
              <View style={styles.row}>
                <Pressable
                  onPress={() => {
                    setVoiceFeedbackPitch((prev) =>
                      prev >= 0.2 ? prev - 0.1 : prev,
                    );
                    voiceFeedbackPitchRef.current =
                      voiceFeedbackPitchRef.current >= 0.2
                        ? voiceFeedbackPitchRef.current - 0.1
                        : voiceFeedbackPitchRef.current;
                    updateSettingsInStorage(
                      "voiceFeedbackPitch",
                      voiceFeedbackPitch >= 0.1
                        ? voiceFeedbackPitch - 0.1
                        : voiceFeedbackPitch,
                    );
                  }}
                  style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
                >
                  <View style={styles.stepBtn}>
                    <Text style={styles.textBtn}>−</Text>
                  </View>
                </Pressable>

                <Slider
                  containerStyle={{ flex: 1 }}
                  value={[voiceFeedbackPitch]}
                  onValueChange={(value) => {
                    setVoiceFeedbackPitch(value[0]);
                    voiceFeedbackPitchRef.current = value[0];
                    updateSettingsInStorage("voiceFeedbackPitch", value[0]);
                  }}
                  step={0.1}
                  minimumValue={0.1}
                  maximumValue={2}
                  minimumTrackTintColor={Colors.primaryTint90}
                  maximumTrackTintColor={Colors.primaryTint90}
                  thumbTintColor={Colors.primaryTint90}
                  style={slider}
                  trackStyle={{ height: 4, borderRadius: RADIUS.minimal }}
                />
                <Pressable
                  onPress={() => {
                    setVoiceFeedbackPitch((prev) =>
                      prev < 2 ? prev + 0.1 : prev,
                    );
                    voiceFeedbackPitchRef.current =
                      voiceFeedbackPitchRef.current < 2
                        ? voiceFeedbackPitchRef.current + 0.1
                        : voiceFeedbackPitchRef.current;
                    updateSettingsInStorage(
                      "voiceFeedbackPitch",
                      voiceFeedbackPitch < 2
                        ? voiceFeedbackPitch + 0.1
                        : voiceFeedbackPitch,
                    );
                  }}
                  style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
                >
                  <View style={styles.stepBtn}>
                    <Text style={styles.textBtn}>+</Text>
                  </View>
                </Pressable>
              </View>
            </View>
          </>
        )}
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
