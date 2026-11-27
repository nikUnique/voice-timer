/* eslint-disable react-native/no-raw-text */
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  BackHandler,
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
import { getItemFromStorage } from "../../utils/helpers";

export default function Terms() {
  const { t } = useTranslation();
  const [isAccepted, setIsAccepted] = useState(false);
  const navigation = useNavigation();

  useEffect(
    function () {
      async function load() {
        const userAgreement = await getItemFromStorage("termsAgreement");

        setIsAccepted(userAgreement);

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

});
