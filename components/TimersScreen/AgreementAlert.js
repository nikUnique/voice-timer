/* eslint-disable react-native/no-raw-text */
import { useNavigation } from "@react-navigation/native";
import Dialog from "react-native-dialog";

import { useEffect, useState } from "react";
import { BackHandler, StyleSheet, View } from "react-native";

import { Text } from "../../ui/AppText";

import { Colors } from "../../constants/colors";
import { getItemFromStorage, setItemInStorage } from "../../utils/helpers";
import { FONT } from "../../constants/typography";
import { WEIGHT } from "../../constants/weight";
import { useTranslation } from "react-i18next";

export default function AgreementAlert() {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const [dialogVisible, setDialogVisible] = useState(false);
  const [agreement, setAgreement] = useState(false);
  const [pressed, setIsPressed] = useState(false);

  const showDialog = () => {
    setDialogVisible(true);
  };

  const hideDialog = () => {
    BackHandler.exitApp();
  };

  function goToTermsScreen() {
    setDialogVisible(false);
    navigation.navigate("TermsScreen");
  }

  useEffect(
    function () {
      async function load() {
        const termsAgreement = await getItemFromStorage("termsAgreement");
        setAgreement(termsAgreement);

        if (!termsAgreement) {
          showDialog();
        }
      }
      load();
    },
    [navigation],
  );
  return (
    <>
      {!agreement && (
        <View style={styles.container}>
          <Dialog.Container visible={dialogVisible}>
            <Dialog.Title style={styles.title}>
              <Text style={styles.conditionText}>
                {t("agreement.byUsing")}{" "}
                <Text
                  onPress={goToTermsScreen}
                  onPressIn={() => setIsPressed(true)}
                  onPressOut={() => setIsPressed(false)}
                  style={[
                    styles.link,
                    { color: pressed ? Colors.primaryTint40 : Colors.primary },
                  ]}
                >
                  {t("agreement.userAgreementLink")}
                </Text>
              </Text>
            </Dialog.Title>
            <Dialog.Button
              label={t("common.cancel")}
              onPress={hideDialog}
            />
            <Dialog.Button
              label={t("agreement.iAgree")}
              onPress={async () => {
                await setItemInStorage("termsAgreement", true);
                setDialogVisible(false);
              }}
            />
          </Dialog.Container>
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  link: {
    color: Colors.primary,
    borderBottomColor: Colors.primary,
    fontWeight: WEIGHT.semibold,
    fontSize: FONT.subheading,
    borderBottomWidth: 1,
    textDecorationLine: "underline",
  },

  conditionText: {
    fontSize: FONT.subheading,
    color: Colors.primary,
    fontWeight: WEIGHT.semibold,
  },
});
