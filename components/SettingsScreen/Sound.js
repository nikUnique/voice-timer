import { useNavigation } from "@react-navigation/native";
import { Slider } from "@miblanchard/react-native-slider";

import { Pressable, StyleSheet, View } from "react-native";

import { Text } from "../../ui/AppText";
import { memo, useEffect, useRef, useState } from "react";

import { Colors } from "../../constants/colors";
import { useSettingsData } from "../../context/VoiceRecognizerContext";
import useSettingsFunctions from "../../hooks/SettingsScreen/useSettingsFunctions";
import useSettingsStyles from "../../hooks/SettingsScreen/useSettingsStyles";
import { RADIUS } from "../../constants/radius";
import { SPACE } from "../../constants/spacing";
import { ExpandableSetting } from "../../ui/ExpandableSetting";

export default memo(function Sound() {
  const {
    settingSection,
    setting,
    heading,
    settingLabel,
    slider,
    settingDescription,
  } = useSettingsStyles();
  const { alarmVolume, setAlarmVolume } = useSettingsData();
  const { updateSettingsInStorage } = useSettingsFunctions();

  const [volume, setVolume] = useState(alarmVolume);
  const lastUpdatedRef = useRef(0);
  const navigation = useNavigation();
  const volumeRef = useRef(volume);
  volumeRef.current = volume; // always latest, no re-subscribe

  useEffect(() => {
    const unsubscribe = navigation.addListener("blur", () => {
      clearTimeout(lastUpdatedRef.current);
      setAlarmVolume(volumeRef.current);
    });
    return () => {
      setTimeout(unsubscribe, 100);
    };
  }, [navigation, setAlarmVolume]);

  useEffect(() => {
    clearTimeout(lastUpdatedRef.current);
    lastUpdatedRef.current = setTimeout(() => {
      setAlarmVolume(volumeRef.current);
    }, 3000);
    return () => {
      clearTimeout(lastUpdatedRef.current);
    };
  }, [volume, setAlarmVolume]);

  return (
    <View style={settingSection}>
      <Text style={heading}>Sound</Text>

      <View style={[setting, { borderBottomWidth: 0, marginBottom: 0 }]}>
        <ExpandableSetting
          label={`Alarm Volume: ${Math.round(volume * 100)}%`}
          labelStyle={settingLabel}
          descriptionStyle={settingDescription}
          description={`This percentage is of your phone's alarm volume, not of the system maximum. If your phone's alarm volume is at 50%, then 100% here means those full 50%. The alarm will never be louder than your phone's alarm volume setting.`}
          style={{ marginBottom: SPACE.lg }}
        />

        <View style={styles.row}>
          <Pressable
            onPress={() => {
              setVolume((prev) => (prev >= 0.1 ? prev - 0.05 : prev));
              updateSettingsInStorage(
                "alarmVolume",
                volume >= 0.1 ? volume - 0.05 : volume,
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
            value={[volume]}
            onValueChange={(value) => {
              setVolume(value[0]);
              updateSettingsInStorage("alarmVolume", value[0]);
            }}
            step={0.05}
            minimumValue={0.05}
            maximumValue={1}
            minimumTrackTintColor={Colors.primaryTint90}
            maximumTrackTintColor={Colors.primaryTint90}
            thumbTintColor={Colors.primaryTint90}
            style={slider}
            trackStyle={{ height: 4, borderRadius: RADIUS.minimal }}
          />

          <Pressable
            onPress={() => {
              setVolume((prev) => (prev < 1 ? prev + 0.05 : prev));
              updateSettingsInStorage(
                "alarmVolume",
                volume < 1 ? volume + 0.05 : volume,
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
    </View>
  );
});

const styles = StyleSheet.create({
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
  textBtn: {
    color: Colors.primary,
    alignSelf: "center",
  },
});
