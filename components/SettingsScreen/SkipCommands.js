import { memo, useCallback, useEffect, useState } from "react";
import {
  AppState,
  NativeModules,
  Pressable,
  StyleSheet,
  Switch,
  View,
} from "react-native";

import { Text } from "../../ui/AppText";

import { Colors } from "../../constants/colors";
import { RADIUS } from "../../constants/radius";
import { SPACE } from "../../constants/spacing";
import { FONT } from "../../constants/typography";
import { useSettingsData } from "../../context/VoiceRecognizerContext";
import useSettingsFunctions from "../../hooks/SettingsScreen/useSettingsFunctions";
import useSettingsStyles from "../../hooks/SettingsScreen/useSettingsStyles";
import { ExpandableSetting } from "../../ui/ExpandableSetting";
import { StatusIndicator } from "../../ui/StatusIndicator";
import { useTranslation } from "react-i18next";

const REWIND_OPTIONS = [5, 10, 15, 30, 60];

export default memo(function SkipCommands({ last = false }) {
  const { t } = useTranslation();
  const {
    setting,
    settingLabel,
    switchBox,
    settingDescription,
    settingBtn,
  } = useSettingsStyles();
  const { isSkipCommandsEnabledRef, rewindSecondsRef } = useSettingsData();
  const { updateSettingsInStorage, autoStopTimeoutLabel } =
    useSettingsFunctions();

  const [isSkipCommandsEnabled, setIsSkipCommandsEnabled] = useState(
    isSkipCommandsEnabledRef.current,
  );
  const [rewindSeconds, setRewindSeconds] = useState(rewindSecondsRef.current);
  const [showRewindOptions, setShowRewindOptions] = useState(false);
  const [mediaSessionAccessGranted, setMediaSessionAccessGranted] =
    useState(false);

  useEffect(() => {
    let isMounted = true;

    async function checkAccess() {
      const granted =
        await NativeModules.NativeUtilsModule.isMediaSessionAccessGranted().catch(
          () => false,
        );
      if (isMounted) {
        setMediaSessionAccessGranted(Boolean(granted));
        reconcileListener(granted);
      }
    }

    checkAccess();
    const subscription = AppState.addEventListener("change", checkAccess);

    return () => {
      isMounted = false;
      subscription.remove();
    };
  }, [reconcileListener]);

  const reconcileListener = useCallback(async (enabled) => {
    if (!enabled || !isSkipCommandsEnabledRef.current) {
      NativeModules.NativeUtilsModule.setMediaSessionListenerEnabled(false).catch(
        () => {},
      );
      return;
    }
    const granted =
      await NativeModules.NativeUtilsModule.isMediaSessionAccessGranted().catch(
        () => false,
      );
    NativeModules.NativeUtilsModule.setMediaSessionListenerEnabled(
      Boolean(granted),
    ).catch(() => {});
  }, [isSkipCommandsEnabledRef]);

  const accessText = {
    color: Colors.primaryTint90,
    fontSize: FONT.subheading,
  };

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
      <View
        style={[
          switchBox,
          setting,
          last &&
            !isSkipCommandsEnabled && { borderBottomWidth: 0, marginBottom: 0 },
        ]}
      >
        <ExpandableSetting
          label={t("settings.skipCommands.enable")}
          labelStyle={settingLabel}
          descriptionStyle={settingDescription}
          description={t("settings.skipCommands.description")}
        />

        <Switch
          value={isSkipCommandsEnabled}
          onValueChange={(value) => {
            setIsSkipCommandsEnabled(value);
            isSkipCommandsEnabledRef.current = value;
            updateSettingsInStorage("isSkipCommandsEnabled", value);
            reconcileListener(value);
          }}
          thumbColor={Colors.primaryTint90}
          trackColor={{
            true: Colors.primaryTint40,
          }}
        />
      </View>

      {isSkipCommandsEnabled && (
        <>
          <View style={setting}>
            <Pressable
              onPress={() => {
                setShowRewindOptions(!showRewindOptions);
              }}
            >
              <Text
                style={[
                  settingLabel,
                  settingBtn,
                  showRewindOptions && styles.unfoldedBtn,
                ]}
              >
                {t("settings.skipCommands.rewindBy", {
                  count: rewindSeconds,
                })}
              </Text>
            </Pressable>

            <View>
              {showRewindOptions &&
                REWIND_OPTIONS.map((option, i, arr) => (
                  <Pressable
                    key={option}
                    onPress={() => {
                      setRewindSeconds(option);
                      rewindSecondsRef.current = option;
                      setShowRewindOptions(false);
                      updateSettingsInStorage("rewindSeconds", option);
                    }}
                  >
                    <View
                      style={[
                        optionView,
                        i === arr.length - 1 && styles.lastOption,
                      ]}
                    >
                      <Text style={optionText}>
                        {autoStopTimeoutLabel(option)}
                      </Text>
                    </View>
                  </Pressable>
                ))}
            </View>

            <ExpandableSetting
              style={{ marginTop: SPACE.md }}
              descriptionStyle={settingDescription}
              description={t("settings.skipCommands.rewindAmountDescription")}
            />
          </View>

          <View
            style={[setting, last && { borderBottomWidth: 0, marginBottom: 0 }]}
          >
            <Pressable
              onPress={() => {
                NativeModules.NativeUtilsModule.openNotificationListenerSettings();
              }}
            >
              <View style={[settingBtn, styles.accessBtn, { marginBottom: SPACE.md }]}>
                <Text style={[accessText, styles.accessLabel]}>
                  {t("settings.skipCommands.rewindAccessLabel")}
                </Text>
                <StatusIndicator
                  color={
                    mediaSessionAccessGranted
                      ? Colors.doneColor
                      : Colors.dangerColor
                  }
                  text={
                    mediaSessionAccessGranted
                      ? t("settings.skipCommands.rewindAccessGranted")
                      : t("settings.skipCommands.rewindAccessDenied")
                  }
                />
              </View>
            </Pressable>
            <ExpandableSetting
              descriptionStyle={settingDescription}
              description={t("settings.skipCommands.rewindAccessDescription")}
            />
          </View>
        </>
      )}
    </>
  );
});

const styles = StyleSheet.create({
  accessBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: SPACE.md,
  },

  accessLabel: {
    flexShrink: 1,
  },

  unfoldedBtn: {
    marginBottom: SPACE.xl,
  },

  lastOption: {
    borderBottomWidth: 0,
  },
});
