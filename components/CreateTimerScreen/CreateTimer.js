import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { ToWords } from "to-words";
import { ToNumbers } from "to-numbers";
import SimpleKeypad from "react-native-simple-keypad";

import { useCallback, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import { Text } from "../../ui/AppText";
import { useTranslation } from "react-i18next";

import { Colors } from "../../constants/colors";
import {
  useRecognizerData,
  useRefsData,
  useSettingsData,
} from "../../context/VoiceRecognizerContext";
import IconButton from "../../ui/IconButton";
import { setItemInStorage } from "../../utils/helpers";
import { updateSharedObject } from "../../utils/sharedVariables";
import { FONT } from "../../constants/typography";
import { WEIGHT } from "../../constants/weight";
import { SPACE } from "../../constants/spacing";
import { getRunningTimerCounts } from "../../utils/helpers";
import { MAX_RUNNING_TIMERS } from "../../utils/config";

function CreateTimer() {
  const { t } = useTranslation();
  const { timers, setTimers } = useRecognizerData();
  const { freshlyCreatedTimerRef, lastTimerStartedRef, workingTimersRef } =
    useRefsData();
  const { setVoiceEnabled, voiceEnabled, language } = useSettingsData();
  const navigation = useNavigation();
  const [inputValue, setInputValue] = useState("------");
  const toWordsInstance = useMemo(
    () => new ToWords({ localeCode: language === "ru" ? "ru-RU" : "en-US" }),
    [language],
  );
  const toNumbersInstance = useMemo(
    () => new ToNumbers({ localeCode: language === "ru" ? "ru-RU" : "en-US" }),
    [language],
  );

  function handleDelete() {
    if (inputValue[5] !== "-") {
      setInputValue((prev) => "-" + prev.slice(0, -1));
      return;
    }

    if (inputValue[4] !== "-") {
      setInputValue((prev) => prev.slice(0, 1) + "-" + prev.slice(0, -1));
      return;
    }

    if (inputValue[3] !== "-") {
      setInputValue((prev) => prev.slice(0, 2) + "-" + prev.slice(0, -1));
      return;
    }

    if (inputValue[2] !== "-") {
      setInputValue((prev) => prev.slice(0, 3) + "-" + prev.slice(0, -1));
      return;
    }

    if (inputValue[1] !== "-") {
      setInputValue((prev) => prev.slice(0, 4) + "-" + prev.slice(0, -1));
      return;
    }

    if (inputValue[0] !== "-") {
      setInputValue((prev) => prev.slice(0, 5) + prev.slice(0, -1) + "-");
      return;
    }
  }

  function handleKeyPress(value) {
    if (value === "delete") {
      handleDelete();
      return;
    }

    if (inputValue[5] === "-") {
      setInputValue((prev) => prev.slice(0, 5) + value);
      return;
    }

    if (inputValue[4] === "-") {
      setInputValue((prev) => prev.slice(0, 4) + prev.slice(-1) + value);
      return;
    }

    if (inputValue[3] === "-") {
      setInputValue((prev) => prev.slice(0, 3) + prev.slice(-2) + value);
      return;
    }

    if (inputValue[2] === "-") {
      setInputValue((prev) => prev.slice(0, 2) + prev.slice(-3) + value);
      return;
    }

    if (inputValue[1] === "-") {
      setInputValue((prev) => prev.slice(0, 1) + prev.slice(-4) + value);
      return;
    }

    if (inputValue[0] === "-") {
      setInputValue((prev) => prev.slice(-5) + value);
      return;
    }
  }

  const improvedInputValue = inputValue
    .split("")
    .map((letter) => (letter === "-" ? "0" : letter))
    .join("");

  const onCreateTimer = useCallback(
    async function onCreateTimer() {
      try {
        lastTimerStartedRef.current = Date.now();

        const hours = +improvedInputValue.slice(0, 2);
        const minutes = +improvedInputValue.slice(2, 4);
        const seconds = +improvedInputValue.slice(4);

        const finalTime = hours * 3600 + minutes * 60 + seconds;

        if (finalTime <= 0) {
          console.log(`Timer should have at least 1 second of time`);
          return;
        }

        const startsWithNumberTimers = timers.filter(
          (timer) =>
            typeof toNumbersInstance.convert(timer.name.toLowerCase()) ===
            "number",
        );

        const allTimerNumbers = startsWithNumberTimers.map((timer) => {
          return toNumbersInstance.convert(timer.name.trim());
        });

        const anotherNextNumber = allTimerNumbers.reduce((acc, _, i, arr) => {
          return arr.includes(acc) ? ++acc : acc;
        }, 1);

        const nextAvailableNumber =
          anotherNextNumber !== undefined && anotherNextNumber;

        let newName = nextAvailableNumber
          ? `${toWordsInstance.convert(nextAvailableNumber).slice(0, 1).toUpperCase() + toWordsInstance.convert(nextAvailableNumber).slice(1)}`
          : `${toWordsInstance.convert(1).slice(0, 1) + toWordsInstance.convert(1).slice(1)}`;

        newName = newName.includes("-") ? newName.replace("-", " ") : newName;

        const newTimer = {
          name: newName,
          time: finalTime,
          createdAt: Date.now(),
          id: Math.random().toString(),
        };

        const newTimerArray = [...timers, newTimer];

        const sortedTimers = newTimerArray.slice();

        getRunningTimerCounts(timers, workingTimersRef.current).timers <
          MAX_RUNNING_TIMERS && updateSharedObject({ name: newName });

        setItemInStorage("timers", sortedTimers);
        setTimers(sortedTimers);
        freshlyCreatedTimerRef.current = newTimer;

        // Restart vosk
        if (voiceEnabled) {
          setVoiceEnabled(false);
          setTimeout(function () {
            setVoiceEnabled(true);
          }, 100);
        }

        if (sortedTimers.length >= 1) {
          navigation.replace("TimersScreen");
        }
        if (sortedTimers.length > 1) {
          navigation.goBack();
        }
      } catch (error) {
        console.error(`An error occurred in the onCreateTimer function`, error);
      }
    },
    [
      freshlyCreatedTimerRef,
      improvedInputValue,
      lastTimerStartedRef,
      navigation,
      setTimers,
      setVoiceEnabled,
      timers,
      toNumbersInstance,
      toWordsInstance,
      voiceEnabled,
      workingTimersRef,
    ],
  );

  const buttonStyle = {
    fontWeight: WEIGHT.semibold,
    fontSize: FONT.title,
    color: Colors.primaryTint90,
    backgroundColor: Colors.whiteAlpha20,
    width: 72,
    height: 72,
    textAlign: "center",
    textAlignVertical: "center",
    borderRadius: 1000,
    marginBottom: SPACE.md,
  };

  const inputValueSt = {
    color: Colors.primaryTint90,
    fontSize: FONT.title,
    alignSelf: "center",
  };

  const icon = {
    padding: SPACE.xxl,
    backgroundColor: Colors.whiteAlpha20,
    borderRadius: "50%",
  };

  return (
    <>
      {
        <View style={styles.container}>
          <View style={styles.inputValueContainer}>
            <Text style={inputValueSt}>
              {String(improvedInputValue.slice(0, 2)).padStart(2, "0")}
              <Text style={styles.unit}>
                {t("createTimer.units.hours")}
              </Text>{" "}
              {String(improvedInputValue.slice(2, 4)).padStart(2, "0")}
              <Text style={styles.unit}>
                {t("createTimer.units.minutes")}
              </Text>{" "}
              {String(improvedInputValue.slice(4, 6)).padStart(2, "0")}
              <Text style={styles.unit}>
                {t("createTimer.units.seconds")}
              </Text>{" "}
            </Text>
          </View>

          <View style={styles.keypadContainer}>
            <SimpleKeypad
              onKeyPress={handleKeyPress}
              textStyle={buttonStyle}
              backspaceIcon={
                <Ionicons
                  name='backspace'
                  color={Colors.primaryTint90}
                  size={FONT.title}
                  style={buttonStyle}
                />
              }
            />
            <View style={styles.iconContainer}>
              <IconButton
                icon='play'
                color={Colors.primaryTint90}
                onPress={onCreateTimer}
                size={FONT.title}
                style={icon}
              />
            </View>
          </View>
        </View>
      }
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    width: "80%",
  },

  iconContainer: {
    marginBottom: SPACE.xxxl,
    alignItems: "center",
  },

  inputValueContainer: {
    flex: 1,
    justifyContent: "center",
  },

  unit: {
    fontSize: FONT.caption,
  },
});

export default CreateTimer;
