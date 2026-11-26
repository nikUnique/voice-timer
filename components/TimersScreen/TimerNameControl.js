import { useRef, useState } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";

import { Text } from "../../ui/AppText";

import { Colors } from "../../constants/colors";
import {
  useRefsData,
  useSettingsData,
} from "../../context/VoiceRecognizerContext";
import { emitter } from "../../utils/EventEmitter";
import {
  getItemFromStorage,
  removeItemFromStorage,
  setItemInStorage,
} from "../../utils/helpers";
import Time from "./Time";
import {
  getSharedObject,
  updateSharedObject,
} from "../../utils/sharedVariables";
import { SPACE } from "../../constants/spacing";
import { RADIUS } from "../../constants/radius";
import { WEIGHT } from "../../constants/weight";

async function migrateTimerStorage(oldName, newName) {
  const keys = ["timerStarted-", "timerState-", "background-", "timeout-"];
  for (const prefix of keys) {
    const stored = await getItemFromStorage(`${prefix}${oldName}`);
    if (stored !== null && stored !== undefined) {
      const migrated =
        stored !== null && typeof stored === "object" && !Array.isArray(stored)
          ? { ...stored, name: newName }
          : stored;
      await setItemInStorage(`${prefix}${newName}`, migrated);
      await removeItemFromStorage(`${prefix}${oldName}`);
    }
  }
  const sharedObject = getSharedObject();
  if (sharedObject[`timeoutId-${oldName}`] !== undefined) {
    updateSharedObject({
      [`timeoutId-${newName}`]: sharedObject[`timeoutId-${oldName}`],
      [`timeoutId-${oldName}`]: undefined,
    });
  }
  delete Time[`setTimeLeft-${oldName}`];
}

export default function TimerNameControl() {
  const { name } = getSharedObject().changeTimerNameParams;

  const [timerName, setTimerName] = useState(name);
  const [isCorrect, setIsCorrect] = useState(true);

  const inputRef = useRef(null);

  const { timers, setTimers } = useRefsData();
  const { setVoiceEnabled, voiceEnabled, language } = useSettingsData();

  async function changeTimerName() {
    try {
      const lowerCaseName = (
        timerName[0].trim() + timerName.slice(1).toLowerCase().trim()
      )
        .replace(/\s+/g, " ")
        .trim();

      // The Vosk grammar is built straight from the stored timer names, so any
      // name the user can pronounce works. These rules only keep names
      // recognisable: 1-2 words, letters only, at least 3 characters.
      const wordCount = lowerCaseName.split(" ").length;
      const areOnlyLetters =
        language === "ru"
          ? /^[\u0410-\u042F\u0430-\u044F\u0401\u0451]+( [\u0410-\u042F\u0430-\u044F\u0401\u0451]+)?$/.test(
              lowerCaseName,
            )
          : /^[A-Za-z]+( [A-Za-z]+)?$/.test(lowerCaseName);

      if (wordCount > 2 || !areOnlyLetters || lowerCaseName.length < 3) {
        console.log(
          `The timer name "${lowerCaseName}" should be 1-2 words of letters only, at least 3 characters`,
        );
        setIsCorrect(false);
        return;
      }

      const timerWithSameName = timers.find(
        (timer) =>
          timer.name.trim().toLowerCase() ===
          lowerCaseName.trim().toLowerCase(),
      );
      if (timerWithSameName && timerWithSameName.name !== name) {
        console.log("Timer with this name already exists, try another name ⛹️‍♂️");
        return timers;
      }

      setIsCorrect(true);
      setTimerName(lowerCaseName);
      updateSharedObject({ name: lowerCaseName });

      const newTimersArr = timers.map((timer) =>
        timer.name === name ? { ...timer, name: lowerCaseName } : timer,
      );

      // Update timer state before restarting Vosk so the dynamic grammar
      // already contains the new name when recordGrammar runs.
      setTimers(newTimersArr);
      setItemInStorage("timers", newTimersArr);

      // Restart vosk
      if (voiceEnabled) {
        setVoiceEnabled(false);
        setTimeout(function () {
          setVoiceEnabled(true);
        }, 100);
      }

      const allListeners = [...emitter.all].filter((listener) =>
        listener[0].includes(name),
      );
      allListeners.forEach((listener) => {
        emitter.all.delete(`${listener[0]}`);
      });

      // Rename keeps the mounted TimerInterface (list keyed by id) with the
      // new name prop, so migrate the per-name state to the new keys.
      await migrateTimerStorage(name, lowerCaseName);

      emitter.emit("goBack");
    } catch (error) {
      console.error(`An error occurred in the changeTimerName handler`, error);
    }
  }

  function cancelUpdate() {
    setTimerName(name);
    setIsCorrect(true);
    emitter.emit("goBack");
  }

  const includesName = timers.find(
    (timer) =>
      timer.name?.trim().toLowerCase() !== name?.trim?.().toLowerCase() &&
      timer.name?.trim().toLowerCase() === timerName?.trim().toLowerCase(),
  );

  const textInputsStyle = {
    borderColor: isCorrect ? Colors.primaryTint40 : "red",
  };

  return (
    <View style={styles.outerModalBox}>
      <View>
        <View style={styles.innerModalBox}>
          <View style={styles.insideModal}>
            <View style={styles.textInputContainer}>
              <View style={styles.textBox}>
                {!isCorrect && (
                  <Text style={styles.errorText}>
                    {language === "ru"
                      ? "Используйте 1-2 слова только из русских букв, минимум 3 символа"
                      : "Use 1-2 words of English letters only, at least 3 characters"}
                  </Text>
                )}
              </View>
              {includesName && (
                <Text style={styles.errorText}>
                  Timer with this name already exists
                </Text>
              )}
              <Text style={styles.warningText}>
                This phrase may not be recognized. If a command with this timer
                name does not work, rename it and try again.
              </Text>

              <TextInput
                value={timerName}
                onChangeText={setTimerName}
                ref={inputRef}
                placeholder={`Enter timer name`}
                placeholderTextColor={Colors.primaryTint90}
                cursorColor={Colors.primaryTint90}
                maxLength={20}
                style={[styles.textInput, textInputsStyle]}
                inputMode='text'
                autoCorrect={true}
                keyboardType='default'
                spellCheck={true}
              />
            </View>
            <View style={styles.modalButtonsContainer}>
              <Pressable onPress={cancelUpdate}>
                <View style={styles.modalButton}>
                  <Text style={styles.buttonText}>Cancel</Text>
                </View>
              </Pressable>
              <Pressable onPress={changeTimerName}>
                <View style={styles.modalButton}>
                  <Text style={styles.buttonText}>Confirm</Text>
                </View>
              </Pressable>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerModalBox: {
    flex: 1,
    justifyContent: "center",
  },

  innerModalBox: {
    backgroundColor: Colors.primary,
  },

  insideModal: {
    width: "90%",
    justifyContent: "center",
    alignSelf: "center",
  },

  modalButtonsContainer: {
    flexDirection: "row",
    justifyContent: "flex-end",
  },

  modalButton: {
    padding: SPACE.md,
    marginHorizontal: SPACE.md,
    backgroundColor: Colors.whiteAlpha20,
    borderRadius: RADIUS.chip,
    justifyContent: "center",
    alignItems: "center",
  },

  buttonText: {
    color: Colors.primaryTint90,
    fontWeight: WEIGHT.semibold,
  },

  textBox: {
    marginBottom: SPACE.sm,
  },

  errorText: {
    color: Colors.primaryTint90,
  },

  warningText: {
    color: Colors.pausedColor,
  },

  textInputContainer: {
    justifyContent: "center",
  },

  textInput: {
    borderWidth: 1,
    borderColor: Colors.primaryTint90,
    padding: SPACE.lg,
    marginVertical: SPACE.lg,
    borderRadius: RADIUS.chip,
    color: Colors.primaryTint90,
  },
});
