/* eslint-disable react-native/no-raw-text */
import CheckBox from "@react-native-community/checkbox";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  BackHandler,
  Button,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import { Text } from "../../ui/AppText";
import { useTranslation } from "react-i18next";
import { Colors } from "../../constants/colors";
import { SPACE } from "../../constants/spacing";
import { FONT } from "../../constants/typography";
import { WEIGHT } from "../../constants/weight";
import IconButton from "../../ui/IconButton";
import Section from "../../ui/Section";
import { BulletPoint, Label, Paragraph, Subtitle } from "../../ui/TextUnits";
import { getItemFromStorage, setItemInStorage } from "../../utils/helpers";

export default function Terms() {
  const { t } = useTranslation();
  const [isAccepted, setIsAccepted] = useState(false);
  const [isRead, setIsRead] = useState(false);
  const navigation = useNavigation();

  function handleAccept(hasAccepted) {
    setIsAccepted(!isAccepted);
    setItemInStorage("termsAgreement", !isAccepted);

    if (hasAccepted === true) {
      navigation.goBack();
    }
  }

  useEffect(
    function () {
      async function load() {
        const userAgreement = await getItemFromStorage("termsAgreement");

        setIsAccepted(userAgreement);
        setIsRead(userAgreement);

        if (!userAgreement)
          Alert.alert(
            t("terms.title"),
            t("terms.pleaseRead"),
            [{ text: t("common.ok") }],
          );
      }

      load();
    },
    [navigation, t],
  );

  useEffect(
    function () {
      if (!isAccepted) {
        navigation.setOptions({
          headerLeft: () => (
            <IconButton
              icon='arrow-back'
              color={Colors.primaryTint90}
              size={FONT.title}
              style={{ marginRight: SPACE.xxxl }}
              onPress={BackHandler.exitApp}
            />
          ),
        });
      }

      if (isAccepted) {
        navigation.setOptions({
          headerLeft: undefined,
        });
      }
    },
    [isAccepted, navigation],
  );

  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => true;

      const subscription = BackHandler.addEventListener(
        "hardwareBackPress",
        onBackPress,
      );

      return () => subscription.remove();
    }, []),
  );

  const title = {
    marginBottom: SPACE.xxl,
    color: Colors.primaryTint90,
    fontWeight: WEIGHT.bold,
    marginTop: SPACE.md,
    fontSize: FONT.heading,
  };

  const checkboxLabel = {
    color: Colors.primaryTint90,
    fontSize: FONT.body,
  };

  const acceptedText = {
    color: Colors.primaryTint90,
    fontSize: FONT.body,
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <Text style={title}>
          {t("terms.eulaTitle")}
        </Text>

        <Subtitle>{t("terms.introductionTitle")}</Subtitle>
        <Section>
          <Paragraph>
            {t("terms.introductionBody")}
          </Paragraph>
        </Section>

        <Subtitle>{t("terms.definitionsTitle")}</Subtitle>
        <Section>
          <BulletPoint>
{t("terms.softwareDef")}
          </BulletPoint>

          <BulletPoint>
{t("terms.developerDef")}
          </BulletPoint>

          <BulletPoint>
{t("terms.userDef")}
          </BulletPoint>
        </Section>

        <Subtitle>{t("terms.acceptableUseTitle")}</Subtitle>
        <Section>
          <Label>{t("terms.youMayNot")}</Label>

          <BulletPoint>{t("terms.unlawful")}</BulletPoint>

          <BulletPoint>
{t("terms.infringe")}
          </BulletPoint>
        </Section>

        <Subtitle>{t("terms.thirdPartyTitle")}</Subtitle>
        <Section>
          <Paragraph>
{t("terms.thirdPartyP1")}
          </Paragraph>

          <Paragraph>
{t("terms.thirdPartyP2")}
          </Paragraph>
        </Section>

        <Subtitle>{t("terms.disclaimerTitle")}</Subtitle>
        <Section>
          <Paragraph>
{t("terms.asIs")}
          </Paragraph>

          <Paragraph>
{t("terms.noWarranty")}
          </Paragraph>

          <Paragraph>
{t("terms.noLiability")}
          </Paragraph>
        </Section>

        <Subtitle>{t("terms.supportTitle")}</Subtitle>
        <Section>
          <Paragraph>
{t("terms.support")}
          </Paragraph>
        </Section>

        <Subtitle>{t("terms.privacyTitle")}</Subtitle>
        <Section>
          <Paragraph>
{t("terms.privacy")}
          </Paragraph>
        </Section>

        <Subtitle>{t("terms.entireAgreementTitle")}</Subtitle>
        <Section>
          <Paragraph>
{t("terms.entireAgreement")}
          </Paragraph>
        </Section>

        <Subtitle>{t("terms.amendmentsTitle")}</Subtitle>
        <Section>
          <Paragraph>
{t("terms.amendments")}
          </Paragraph>
        </Section>

        <Section>
          <Paragraph>
{t("terms.ackP1")}
          </Paragraph>

          <Paragraph>
{t("terms.ackP2")}
          </Paragraph>
        </Section>

        <Pressable
          onPress={() => setIsRead(!isRead)}
          disabled={isAccepted}
        >
          <View style={styles.checkboxContainer}>
            <CheckBox
              value={isRead}
              onValueChange={setIsRead}
              tintColors={{
                true: isAccepted ? Colors.grayTint70 : Colors.primaryTint70,
                false: Colors.primaryTint90,
              }}
              disabled={isAccepted}
            />
            <Text style={checkboxLabel}>
              {t("terms.checkboxLabel")}
            </Text>
          </View>
        </Pressable>

        {
          <View style={styles.acceptButton}>
            <Button
              title={isAccepted ? t("terms.decline") : t("terms.accept")}
              color={Colors.primaryTint40}
              onPress={() => handleAccept(!isAccepted)}
              disabled={!isRead && !isAccepted}
            />
          </View>
        }

        {isAccepted && (
          <Text style={acceptedText}>{t("terms.accepted")}</Text>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: SPACE.xxl,
    marginBottom: SPACE.xxxl,
  },

  content: {
    justifyContent: "center",
    marginBottom: SPACE.huge,
  },

  checkboxContainer: {
    flexDirection: "row",
    width: "90%",
    alignItems: "center",
    marginLeft: "-1.6%",
    marginBottom: SPACE.lg,
  },

  acceptButton: {
    marginBottom: SPACE.xl,
  },
});
