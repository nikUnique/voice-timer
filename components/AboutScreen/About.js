/* eslint-disable react-native/no-raw-text */
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { Text } from "../../ui/AppText";
import { useTranslation } from "react-i18next";

import { Colors } from "../../constants/colors";
import { APP_VERSION } from "../../constants/appInfo";
import Section from "../../ui/Section";
import { BulletPoint, Label, Paragraph, Subtitle } from "../../ui/TextUnits";
import { useRefsData } from "../../context/VoiceRecognizerContext";
import { SPACE } from "../../constants/spacing";
import { FONT } from "../../constants/typography";
import { WEIGHT } from "../../constants/weight";

export default function About() {
  const { t } = useTranslation();
  const { commandsRef } = useRefsData();

  // commandsRef.current is populated at app init by getCommands(language),
  // before this screen mounts. Read it in an effect (not during render) and
  // hold it in state so the static media-instructions text renders correctly.
  const [mediaCommands, setMediaCommands] = useState({});
  useEffect(
    function () {
      setMediaCommands(commandsRef?.current ?? {});
    },
    [commandsRef],
  );

  const { PLAY_MEDIA, STOP_MEDIA } = mediaCommands;

  return (
    <ScrollView
      style={{
        paddingHorizontal: SPACE.xxl,
        marginBottom: SPACE.xxxl,
        marginTop: SPACE.xl,
      }}
    >
      <Text style={styles.title}>{t("about.title")}</Text>
      <Text style={styles.subtitle}>
        <Text style={{ fontWeight: "bold" }}>Voice Timer</Text> – v{APP_VERSION}
      </Text>
      <Text style={styles.paragraph}>
        {t("about.p1")}
      </Text>
      <Text style={styles.paragraph}>
        {t("about.p2")}
      </Text>
      <Text style={styles.paragraph}>
        {t("about.p3")}
      </Text>
      <Text style={styles.paragraph}>
        {t("about.p4")}
      </Text>
      <Text> </Text>

      <Subtitle>{t("about.tipsTitle")}</Subtitle>

      <Paragraph>
        {t("about.tip1")}
      </Paragraph>

      <Paragraph>
        {t("about.tip2")}
      </Paragraph>

      <Paragraph></Paragraph>

      <Subtitle>{t("about.mediaTitle")}</Subtitle>
      <Paragraph>
        {t("about.media1")}
      </Paragraph>

      <Paragraph>
        {t("about.media2")}
      </Paragraph>

      <Paragraph>
        {t("about.media3", { stopMedia: STOP_MEDIA, playMedia: PLAY_MEDIA })}
      </Paragraph>

      <Paragraph>
        {t("about.media4")}
      </Paragraph>

      <Paragraph></Paragraph>

      <Subtitle>{t("about.namingTitle")}</Subtitle>

      <Section>
        <Paragraph>
          {t("about.naming1")}
        </Paragraph>

        <Label>{t("about.validExamples")}</Label>
        <View>
          <BulletPoint>{t("about.exMorningRoutine")}</BulletPoint>
          <BulletPoint>{t("about.exWorkoutTimer")}</BulletPoint>
          <BulletPoint>{t("about.exBreakTime")}</BulletPoint>
        </View>

        <Label>{t("about.notAllowed")}</Label>
        <View>
          <BulletPoint>
            {t("about.digitsNotAllowed")}
          </BulletPoint>
          <BulletPoint>
            {t("about.nonLettersNotAllowed")}
          </BulletPoint>
        </View>
        <Paragraph></Paragraph>

        <Label>{t("about.similarVsDistinct")}</Label>

        <Paragraph>
          {t("about.similarIntro")}
        </Paragraph>
        <Label>{t("about.similarNames")}</Label>
        <View>
          <BulletPoint>
            {t("about.similarEx1")}
          </BulletPoint>
          <BulletPoint>
            {t("about.similarEx2")}
          </BulletPoint>
          <BulletPoint>
            {t("about.similarEx3")}
          </BulletPoint>
        </View>
        <Paragraph>
          {t("about.similarWarning")}
        </Paragraph>

        <Label>{t("about.distinctNames")}</Label>
        <View>
          <BulletPoint>
            {t("about.distinctEx1")}
          </BulletPoint>
          <BulletPoint>
            {t("about.distinctEx2")}
          </BulletPoint>
          <BulletPoint>
            {t("about.distinctEx3")}
          </BulletPoint>
        </View>

        <Paragraph>
          {t("about.distinctBenefit")}
        </Paragraph>

        <Paragraph>
          {t("about.namingConclusion")}
        </Paragraph>
      </Section>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  title: {
    color: Colors.primaryTint90,
    fontSize: FONT.title,
    marginBottom: SPACE.xxxl,
    fontWeight: WEIGHT.semibold,
  },

  subtitle: {
    color: Colors.primaryTint90,
    marginBottom: SPACE.xl,
    fontWeight: WEIGHT.semibold,
    fontSize: FONT.heading,
  },

  paragraph: {
    color: Colors.primaryTint90,
    marginBottom: SPACE.lg,
    fontSize: FONT.body,
  },
});
