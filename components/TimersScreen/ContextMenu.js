import { useNavigation } from "@react-navigation/native";
import { Pressable, StyleSheet, View } from "react-native";

import { Text } from "../../ui/AppText";

import { Colors } from "../../constants/colors";
import { SPACE } from "../../constants/spacing";
import { FONT } from "../../constants/typography";
import { getSharedObject } from "../../utils/sharedVariables";
import { RADIUS } from "../../constants/radius";
import { useTranslation } from "react-i18next";

export default function ContextMenu({ onToggleModal, modalIsVisible }) {
  const { t } = useTranslation();
  const navigation = useNavigation();

  const menuItem = {
    padding: SPACE.lg,
    fontSize: FONT.body,
    color: Colors.primaryTint90,
  };

  const loggingEnabled = process.env.EXPO_PUBLIC_LOGGING_ENABLED === "true";
  return (
    <>
      {modalIsVisible && (
        <Pressable
          onPress={onToggleModal}
          style={styles.wrapper}
        >
          <View style={[styles.menu, { top: "9.8%", right: "3%" }]}>
            <Pressable
              onPress={() => {
                !getSharedObject().alertingTimerNames.length &&
                  navigation.navigate("CommandsScreen");
                onToggleModal();
              }}
            >
              <Text style={menuItem}>{t("navigation.commands")}</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                !getSharedObject().alertingTimerNames.length &&
                  navigation.navigate("SettingsScreen");
                onToggleModal();
              }}
            >
              <Text style={menuItem}>{t("navigation.settings")}</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                !getSharedObject().alertingTimerNames.length &&
                  navigation.navigate("TermsScreen");
                onToggleModal();
              }}
            >
              <Text style={menuItem}>{t("navigation.terms")}</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                !getSharedObject().alertingTimerNames.length &&
                  navigation.navigate("AboutScreen");
                onToggleModal();
              }}
            >
              <Text style={menuItem}>{t("navigation.about")}</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                !getSharedObject().alertingTimerNames.length &&
                  navigation.navigate("HistoryScreen");
                onToggleModal();
              }}
            >
              <Text style={menuItem}>{t("navigation.history")}</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                !getSharedObject().alertingTimerNames.length &&
                  navigation.navigate("AttributionScreen");
                onToggleModal();
              }}
            >
              <Text style={menuItem}>{t("navigation.attribution")}</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                !getSharedObject().alertingTimerNames.length &&
                  navigation.navigate("ContactsScreen");
                onToggleModal();
              }}
            >
              <Text style={menuItem}>{t("navigation.contacts")}</Text>
            </Pressable>
            {loggingEnabled && (
              <Pressable
                onPress={() => {
                  !getSharedObject().alertingTimerNames.length &&
                    navigation.navigate("LogsScreen");
                  onToggleModal();
                }}
              >
                <Text style={menuItem}>{t("navigation.logs")}</Text>
              </Pressable>
            )}
          </View>
        </Pressable>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  menu: {
    position: "absolute",
    backgroundColor: Colors.primaryShade30,
    borderRadius: RADIUS.chip,
    elevation: SPACE.sm,
    padding: SPACE.lg,
  },

  wrapper: {
    zIndex: 1000,
    position: "absolute",
    width: "100%",
    height: "100%",
  },
});
