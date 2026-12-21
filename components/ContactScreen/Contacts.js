import { isValidPhoneNumber } from "libphonenumber-js";
import { Alert } from "react-native";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  TextInput,
  View,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";

import { Text } from "../../ui/AppText";
import { useTranslation } from "react-i18next";
import { Colors } from "../../constants/colors";
import { FONT } from "../../constants/typography";
import {
  useContactsData,
  useSettingsData,
} from "../../context/VoiceRecognizerContext";
import { cleanName, normalize, setItemInStorage } from "../../utils/helpers";
import { callNumber } from "../../utils/nativeHelpers";
import { CONTACT_LIMIT } from "../../utils/config";

import ContactRow from "./ContactRow";
import { styles } from "./ContactsStyles";

export default function Contacts() {
  const { t } = useTranslation();
  const { contacts, setContacts } = useContactsData();
  const { setVoiceEnabled, voiceEnabled } = useSettingsData();

  const [search, setSearch] = useState("");
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("+");
  const [error, setError] = useState("");

  const nameInputRef = useRef(null);
  const phoneInputRef = useRef(null);

  const visibleContacts = useMemo(() => {
    const q = normalize(search);
    const filtered = contacts.filter((contact) => {
      if (!q) return true;
      const haystack = `${normalize(contact.name)} ${contact.phoneNumber
        .replace(/\s/g, "")
        .toLowerCase()}`;
      return haystack.includes(q);
    });
    return [...filtered].sort((a, b) => a.name.localeCompare(b.name));
  }, [contacts, search]);

  useEffect(() => {
    if (!modalVisible) return;
    const id = setTimeout(() => nameInputRef.current?.focus(), 80);
    return () => clearTimeout(id);
  }, [modalVisible]);

  function resetForm() {
    setName("");
    setPhoneNumber("+");
    setError("");
  }

  function openAdd() {
    if (contacts.length >= CONTACT_LIMIT) return;
    setEditing(null);
    resetForm();
    setModalVisible(true);
  }

  function openEdit(contact) {
    setEditing(contact);
    setName(contact.name);
    setPhoneNumber(contact.phoneNumber);
    setError("");
    setModalVisible(true);
  }

  function closeModal() {
    setModalVisible(false);
    setEditing(null);
    resetForm();
  }

  function handleSave() {
    const cleanedName = cleanName(name);
    const normalizedName = normalize(cleanedName);
    const words = normalizedName.split(" ").filter(Boolean);

    if (words.length < 1 || words.length > 2) {
      setError(t("contacts.errors.nameWords"));
      return;
    }
    if (normalizedName.length < 3) {
      setError(t("contacts.errors.nameLength"));
      return;
    }
    if (!/^[\p{L}]+( [\p{L}]+)?$/u.test(normalizedName)) {
      setError(t("contacts.errors.nameLetters"));
      return;
    }
    const duplicate = contacts.find(
      (contact) =>
        normalize(contact.name) === normalizedName &&
        contact.id !== editing?.id,
    );
    if (duplicate) {
      setError(t("contacts.errors.duplicate"));
      return;
    }
    if (!isValidPhoneNumber(phoneNumber)) {
      setError(t("contacts.errors.invalidPhone"));
      return;
    }

    setError("");
    const newContact = editing
      ? { ...editing, name: cleanedName, phoneNumber }
      : { id: Date.now().toString(), name: cleanedName, phoneNumber };

    const next = editing
      ? contacts.map((contact) =>
          contact.id === editing.id ? newContact : contact,
        )
      : [...contacts, newContact];

    setContacts(next);
    setItemInStorage("contacts", next);

    if (voiceEnabled) {
      setVoiceEnabled(false);
      setTimeout(() => setVoiceEnabled(true), 100);
    }
    closeModal();
  }

  async function handleCall(number) {
    const success = await callNumber(number);
    if (!success) {
      Alert.alert(t("contacts.callFailedTitle"), t("contacts.callFailedMessage"));
    }
  }

  function handleDelete(contact) {
    Alert.alert(t("contacts.deleteTitle"), t("contacts.deleteMessage", { name: contact.name }), [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("common.delete"),
        style: "destructive",
        onPress: () => {
          const next = contacts.filter((c) => c.id !== contact.id);
          setContacts(next);
          setItemInStorage("contacts", next);
        },
      },
    ]);
  }

  const atLimit = contacts.length >= CONTACT_LIMIT;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.title}>{t("navigation.contacts")}</Text>
          <View style={styles.countBadge}>
            <Text style={styles.countText}>{contacts.length}</Text>
          </View>
        </View>
        <Pressable
          style={[styles.addButton, atLimit && styles.addButtonDisabled]}
          onPress={atLimit ? undefined : openAdd}
          hitSlop={8}
        >
          <Ionicons
            name="add"
            size={FONT.heading}
            color={Colors.primaryTint90}
          />
        </Pressable>
      </View>

      <View style={styles.searchBox}>
        <Ionicons
          name="search-outline"
          size={FONT.subheading}
          color={Colors.grayTint70}
        />
        <TextInput
          style={styles.searchInput}
          value={search}
          onChangeText={setSearch}
          placeholder={t("contacts.searchPlaceholder")}
          placeholderTextColor={Colors.grayTint70}
          autoCapitalize="none"
          autoCorrect={false}
        />
        {search ? (
          <Pressable onPress={() => setSearch("")} hitSlop={8}>
            <Ionicons
              name="close-circle"
              size={FONT.subheading}
              color={Colors.grayTint70}
            />
          </Pressable>
        ) : null}
      </View>

      {visibleContacts.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons
            name={search ? "search-outline" : "people-outline"}
            size={FONT.display}
            color={Colors.grayTint70}
          />
          <Text style={styles.emptyTitle}>
            {search ? t("contacts.noMatches") : t("contacts.emptyTitle")}
          </Text>
          <Text style={styles.emptyBody}>
            {search
              ? t("contacts.tryDifferentSearch")
              : t("contacts.emptyBody")}
          </Text>
          {!search && !atLimit ? (
            <Pressable style={styles.emptyCta} onPress={openAdd}>
              <Ionicons
                name="add"
                size={FONT.body}
                color={Colors.primaryTint90}
              />
              <Text style={styles.emptyCtaText}>{t("contacts.addContact")}</Text>
            </Pressable>
          ) : null}
        </View>
      ) : (
        <FlatList
          data={visibleContacts}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <ContactRow
              contact={item}
              onCall={handleCall}
              onEdit={openEdit}
              onDelete={handleDelete}
            />
          )}
          initialNumToRender={12}
          maxToRenderPerBatch={8}
          windowSize={5}
          removeClippedSubviews={Platform.OS === "android"}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}

      {atLimit && !search ? (
        <Text style={styles.limitText}>
          {t("contacts.limitReached", { limit: CONTACT_LIMIT })}
        </Text>
      ) : null}

      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={closeModal}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.modalBackdrop}
        >
          <Pressable style={styles.modalDismiss} onPress={closeModal} />
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editing ? t("contacts.editContact") : t("contacts.addContactTitle")}
              </Text>
              <Pressable onPress={closeModal} hitSlop={8}>
                <Ionicons
                  name="close"
                  size={FONT.heading}
                  color={Colors.grayTint70}
                />
              </Pressable>
            </View>

            <Text style={styles.inputLabel}>{t("contacts.nameLabel")}</Text>
            <TextInput
              ref={nameInputRef}
              style={styles.input}
              value={name}
              onChangeText={(text) => {
                setName(text);
                if (error) setError("");
              }}
              placeholder={t("contacts.namePlaceholder")}
              placeholderTextColor={Colors.grayTint70}
              autoCapitalize="words"
              returnKeyType="next"
              onSubmitEditing={() => phoneInputRef.current?.focus()}
            />

            <Text style={styles.inputLabel}>{t("contacts.phoneLabel")}</Text>
            <TextInput
              ref={phoneInputRef}
              style={styles.input}
              value={phoneNumber}
              onChangeText={(text) => {
                if (!text) {
                  setPhoneNumber("+");
                  return;
                }
                if (!text.startsWith("+")) {
                  setPhoneNumber("+" + text.replace(/^\+/, ""));
                } else {
                  setPhoneNumber(text);
                }
              }}
              placeholder={t("contacts.phonePlaceholder")}
              placeholderTextColor={Colors.grayTint70}
              keyboardType="phone-pad"
              returnKeyType="done"
              onSubmitEditing={handleSave}
            />
            <Text style={styles.helperText}>{t("contacts.helperText")}</Text>

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <View style={styles.modalActions}>
              <Pressable style={styles.modalCancel} onPress={closeModal}>
                <Text style={styles.modalCancelText}>{t("common.cancel")}</Text>
              </Pressable>
              <Pressable style={styles.modalSave} onPress={handleSave}>
                <Text style={styles.modalSaveText}>
                  {editing ? t("contacts.saveChanges") : t("contacts.saveContact")}
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
