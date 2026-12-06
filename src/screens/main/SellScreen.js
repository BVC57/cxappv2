import { useCallback, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import DateTimePicker from "@react-native-community/datetimepicker";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useIsFocused } from "@react-navigation/native";
import Toast from "react-native-toast-message";
import { api, extractError } from "../../api/client";
import { marketingContent } from "../../constants/marketingContent";
import { buttons, colors, fontSize, layout, padding, radius, rs, shadows, sizes, spacing } from "../../constants/theme";
import MainAppHeader from "../../components/MainAppHeader";
import { emitAppRefresh } from "../../utils/refreshEvents";

const popularCategories = ["Electronics", "Food", "Fashion", "Travel", "Entertainment", "Gaming"];
const currencies = ["INR", "USD", "AED", "EUR"];
const countries = ["India", "United States", "UAE", "United Kingdom"];

const formatDate = (value) => value.toISOString().split("T")[0];
const safetyRules = [
  { icon: "checkmark", tone: "green", text: "Upload only original and valid coupons." },
  { icon: "checkmark", tone: "green", text: "Screenshot proof is compulsory." },
  { icon: "shield-checkmark", tone: "red", text: "Coupon code, expiry date and amount must match the screenshot." },
  { icon: "warning", tone: "amber", text: "Fake coupons reduce your trust score." },
  { icon: "shield-checkmark", tone: "red", text: "If your trust score falls below 40, your account will be banned." },
  { icon: "shield-checkmark", tone: "red", text: "Duplicate, expired, and edited screenshots are not allowed." }
];
const verificationTemplate = [
  { id: "upload", title: "Uploading screenshot", detail: "Screenshot uploaded to secure verification" },
  { id: "expired", title: "Checking expiry window", detail: "Validating that the coupon is not already expired" },
  { id: "duplicate", title: "Checking duplicate coupon", detail: "Looking for existing coupon code matches" },
  { id: "extract", title: "Extracting coupon data", detail: "Reading code, amount, and validity details" },
  { id: "code", title: "Matching coupon code", detail: "Code is visible in the screenshot" },
  { id: "expiry", title: "Matching expiry date", detail: "Expiry date matched with the screenshot" },
  { id: "amount", title: "Matching amount", detail: "Coupon amount matched with the screenshot" }
];

const buildPendingVerificationSteps = () =>
  verificationTemplate.map((step, index) => ({
    ...step,
    status: index === 0 ? "active" : "pending"
  }));

const mapVerificationStages = (stages = []) =>
  verificationTemplate.map((step, index) => {
    const match = stages.find((item) => item.id === step.id);
    return {
      ...step,
      detail: match?.detail || step.detail,
      status: match?.status || (index === 0 ? "active" : "pending")
    };
  });

function SafetyRule({ icon, tone, text }) {
  const tones = {
    green: { bg: "#f3fdf6", border: "#d8f5df", iconBg: "#dcfce7", icon: "#16a34a" },
    amber: { bg: "#fffaf0", border: "#fde7be", iconBg: "#fef3c7", icon: "#f59e0b" },
    red: { bg: "#fff5f5", border: "#ffd9d9", iconBg: "#fee2e2", icon: "#ef4444" }
  };
  const palette = tones[tone] || tones.green;

  return (
    <View style={[styles.ruleCard, { backgroundColor: palette.bg, borderColor: palette.border }]}>
      <View style={[styles.ruleIconWrap, { backgroundColor: palette.iconBg }]}>
        <Ionicons name={icon} size={sizes.iconSm} color={palette.icon} />
      </View>
      <Text style={styles.ruleText}>{text}</Text>
    </View>
  );
}

function SectionCard({ icon, title, subtitle, children }) {
  return (
    <View style={styles.sectionCard}>
      <View style={styles.sectionHeader}>
        <View style={styles.sectionIcon}>
          <Ionicons name={icon} size={sizes.iconMd} color={colors.inverseText} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.sectionTitle}>{title}</Text>
          <Text style={styles.sectionSubtitle}>{subtitle}</Text>
        </View>
      </View>
      <View style={styles.sectionDivider} />
      {children}
    </View>
  );
}

function FieldLabel({ label }) {
  return <Text style={styles.fieldLabel}>{label}</Text>;
}

function VerificationStepCard({ status, title, detail }) {
  const isActive = status === "active";
  const isSuccess = status === "success";
  const isError = status === "error";

  return (
    <View
      style={[
        styles.verificationStep,
        isActive && styles.verificationStepActive,
        isError && styles.verificationStepError
      ]}
    >
      <View
        style={[
          styles.verificationStepIcon,
          isActive && styles.verificationStepIconActive,
          isSuccess && styles.verificationStepIconSuccess,
          isError && styles.verificationStepIconError
        ]}
      >
        {isActive ? (
          <ActivityIndicator size="small" color={colors.primary} />
        ) : isSuccess ? (
          <Ionicons name="checkmark" size={sizes.iconSm} color={colors.inverseText} />
        ) : isError ? (
          <Ionicons name="close" size={sizes.iconSm} color={colors.inverseText} />
        ) : (
          <Ionicons name="ellipse-outline" size={sizes.iconXs} color={colors.placeholder} />
        )}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.verificationStepTitle}>{title}</Text>
        <Text style={styles.verificationStepDetail}>{detail}</Text>
      </View>
    </View>
  );
}

function IconField({ icon, value, placeholder, onChangeText, keyboardType = "default", multiline = false, right = null, editable = true }) {
  return (
    <View style={[styles.inputShell, multiline && styles.textAreaShell, !editable && { opacity: 0.9 }]}>
      <View style={styles.inputIconWrap}>
        <Ionicons name={icon} size={sizes.iconMd} color={colors.primary} />
      </View>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.placeholder}
        keyboardType={keyboardType}
        multiline={multiline}
        editable={editable}
        style={[styles.input, multiline && styles.textAreaInput]}
      />
      {right}
    </View>
  );
}

function SelectField({ icon, value, placeholder, onPress }) {
  return (
    <Pressable onPress={onPress} style={styles.inputShell}>
      <View style={styles.inputIconWrap}>
        <Ionicons name={icon} size={sizes.iconMd} color={colors.primary} />
      </View>
      <Text style={[styles.input, { color: value ? colors.text : colors.placeholder, paddingVertical: 0 }]}>{value || placeholder}</Text>
      <Ionicons name="chevron-down" size={sizes.iconSm} color={colors.muted} />
    </Pressable>
  );
}

export default function SellScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const verificationPlaybackRef = useRef(0);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showCountryPicker, setShowCountryPicker] = useState(false);
  const [showCurrencyPicker, setShowCurrencyPicker] = useState(false);
  const [showSafetyModal, setShowSafetyModal] = useState(false);
  const [agreedToRules, setAgreedToRules] = useState(false);
  const [image, setImage] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [showVerificationModal, setShowVerificationModal] = useState(false);
  const [verificationSteps, setVerificationSteps] = useState(() => buildPendingVerificationSteps());
  const [verificationError, setVerificationError] = useState("");
  const [form, setForm] = useState({
    title: "",
    couponCode: "",
    couponAmount: "",
    sellingPrice: "",
    expiryDate: "",
    country: "India",
    currency: "INR",
    terms: ""
  });
  const [selectedCategory, setSelectedCategory] = useState("Food");

  const minDate = useMemo(() => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    return date;
  }, []);

  useFocusEffect(
    useCallback(() => {
      setShowSafetyModal(true);
      setAgreedToRules(false);
      return () => {
        setShowSafetyModal(false);
      };
    }, [])
  );

  const updateField = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  const resetVerificationSteps = () => {
    setVerificationSteps(buildPendingVerificationSteps());
  };

  const buildSuccessStagesFallback = () =>
    verificationTemplate.map((step) => ({
      ...step,
      status: "success"
    }));

  const buildErrorStagesFallback = (failureText) =>
    verificationTemplate.map((step, index) => ({
      ...step,
      status: index === 0 ? "error" : "pending",
      detail: index === 0 ? failureText : step.detail
    }));

  const getStageDelay = (stageId) => (stageId === "code" ? 3600 : 320);

  const playVerificationStages = async (stages = []) => {
    const playbackId = Date.now();
    verificationPlaybackRef.current = playbackId;
    const normalizedStages = mapVerificationStages(stages);
    let stagedState = normalizedStages.map((step) => ({ ...step, status: "pending" }));

    for (let index = 0; index < normalizedStages.length; index += 1) {
      const step = normalizedStages[index];
      if (step.status === "pending") break;

      stagedState = stagedState.map((item, itemIndex) => {
        if (itemIndex < index) return normalizedStages[itemIndex];
        if (itemIndex === index) return { ...step, status: "active" };
        return { ...normalizedStages[itemIndex], status: "pending" };
      });

      setVerificationSteps(stagedState);
      await new Promise((resolve) => setTimeout(resolve, getStageDelay(step.id)));

      if (verificationPlaybackRef.current !== playbackId) {
        return normalizedStages;
      }

      stagedState = stagedState.map((item, itemIndex) => (itemIndex === index ? normalizedStages[itemIndex] : item));
      setVerificationSteps(stagedState);

      if (step.status === "error") {
        return normalizedStages;
      }
    }

    setVerificationSteps(normalizedStages);
    return normalizedStages;
  };

  const setVerificationFailure = (error) => {
    const failureText = error?.response?.data?.message || extractError(error);
    const serverStages = error?.response?.data?.verificationStages;

    if (serverStages?.length) {
      return playVerificationStages(serverStages).then(() => {
        setVerificationError(failureText);
      });
    }
    return playVerificationStages(buildErrorStagesFallback(failureText)).then(() => {
      setVerificationError(failureText);
    });
  };

  const goToHome = () => {
    setShowSafetyModal(false);
    setAgreedToRules(false);
    navigation.navigate("HomeTab");
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.9
    });
    if (!result.canceled) {
      setImage(result.assets[0]);
    }
  };

  const handleDateChange = useCallback((_, nextDate) => {
    if (Platform.OS === "android") {
      setShowDatePicker(false);
    }
    if (nextDate) {
      setSelectedDate(nextDate);
      updateField("expiryDate", formatDate(nextDate));
    }
  }, []);

  const handleDateDismiss = useCallback(() => {
    setShowDatePicker(false);
  }, []);

  const validateForm = () => {
    if (!form.title.trim()) return "Coupon title is required";
    if (!form.couponCode.trim()) return "Coupon code is required";
    if (!form.couponAmount || Number(form.couponAmount) <= 0) return "Coupon amount must be greater than 0";
    if (!form.sellingPrice || Number(form.sellingPrice) <= 0) return "Selling price must be greater than 0";
    if (Number(form.sellingPrice) > Number(form.couponAmount)) return "Selling price cannot be greater than coupon amount";
    if (!form.expiryDate) return "Expiry date is required";
    if (!form.country.trim()) return "Country is required";
    if (!form.currency.trim()) return "Currency is required";
    if (!selectedCategory) return "Select one category";
    if (!image) return "Coupon screenshot is required";
    return "";
  };

  const submit = async () => {
    const validationError = validateForm();
    if (validationError) {
      Toast.show({ type: "error", text1: validationError });
      return;
    }

    try {
      setSubmitting(true);
      setVerificationError("");
      resetVerificationSteps();
      setShowVerificationModal(true);

      const payload = new FormData();
      payload.append("title", form.title.trim());
      payload.append("couponCode", form.couponCode.trim());
      payload.append("couponAmount", String(Number(form.couponAmount)));
      payload.append("sellingPrice", String(Number(form.sellingPrice)));
      payload.append("expiryDate", form.expiryDate);
      payload.append("country", form.country.trim());
      payload.append("currency", form.currency.trim().toUpperCase());
      payload.append("terms", form.terms.trim());
      payload.append("categories", JSON.stringify([selectedCategory]));
      payload.append("proofImage", {
        uri: image.uri,
        name: image.fileName || "coupon.jpg",
        type: image.mimeType || "image/jpeg"
      });

      const { data } = await api.post("/coupons/sell", payload, {
        headers: { "Content-Type": "multipart/form-data" }
      });

      await playVerificationStages(data.verificationStages?.length ? data.verificationStages : buildSuccessStagesFallback());
      await new Promise((resolve) => setTimeout(resolve, 700));
      setShowVerificationModal(false);
      emitAppRefresh("coupon_created");
      Toast.show({ type: "success", text1: "Coupon listed successfully" });
      navigation.navigate("ListedCoupons");
    } catch (error) {
      try {
        await setVerificationFailure(error);
      } catch {}
      Toast.show({ type: "error", text1: extractError(error) });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.page}>
      <MainAppHeader />

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingLeft: Math.max(insets.left, layout.screenPaddingX),
              paddingRight: Math.max(insets.right, layout.screenPaddingX),
              paddingTop: layout.screenGapTop,
              paddingBottom: layout.screenGapBottom
            }
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.heroRow}>
            <View style={styles.heroContent}>
              <Text style={styles.heroTitle}>{marketingContent.sellerHeadline}</Text>
              <Text style={styles.heroSubtitle}>{marketingContent.sellerDescription}</Text>
            </View>
            <View style={styles.heroArt}>
              <View style={styles.heroTicket}>
                <Ionicons name="pricetag" size={rs(42)} color={colors.inverseText} />
              </View>
              <View style={styles.coinLeft}>
                <Ionicons name="logo-bitcoin" size={sizes.iconSm} color={colors.warning} />
              </View>
              <View style={styles.coinRight}>
                <Ionicons name="gift" size={sizes.iconSm} color={colors.primary} />
              </View>
            </View>
          </View>

          <SectionCard icon="storefront" title="Basic Information" subtitle="Provide the basic details of your coupon">
            <View style={styles.fieldGrid}>
              <View style={styles.fieldBlock}>
                <FieldLabel label="Brand Detection" />
                <View style={styles.autoDetectInfo}>
                  <Ionicons name="sparkles-outline" size={sizes.iconMd} color={colors.primary} />
                  <Text style={styles.autoDetectInfoText}>
                    Brand name is auto-detected from the uploaded coupon screenshot. No manual company selection is needed.
                  </Text>
                </View>
              </View>

              <View style={styles.fieldBlock}>
                <FieldLabel label="Coupon Title" />
                <IconField icon="pricetag-outline" value={form.title} onChangeText={(value) => updateField("title", value)} placeholder="e.g. Rs 150 OFF Food Delivery" />
              </View>

              <View style={styles.fieldBlock}>
                <FieldLabel label="Coupon Code" />
                <IconField icon="sparkles-outline" value={form.couponCode} onChangeText={(value) => updateField("couponCode", value)} placeholder="Enter the actual code" />
              </View>

              <View style={styles.fieldBlock}>
                <FieldLabel label="Coupon Value Amount" />
                <IconField icon="cash-outline" value={form.couponAmount} onChangeText={(value) => updateField("couponAmount", value)} placeholder="e.g. 150" keyboardType="numeric" />
              </View>

              <View style={styles.fieldBlock}>
                <FieldLabel label="Selling Price" />
                <IconField icon="wallet-outline" value={form.sellingPrice} onChangeText={(value) => updateField("sellingPrice", value)} placeholder="Enter selling price" keyboardType="numeric" />
              </View>

              <View style={styles.fieldBlock}>
                <FieldLabel label="Expiry Date" />
                <SelectField icon="calendar-outline" value={form.expiryDate} placeholder="dd - mm - yyyy" onPress={() => setShowDatePicker(true)} />
                {showDatePicker ? (
                  <DateTimePicker
                    value={selectedDate}
                    mode="date"
                    minimumDate={minDate}
                    display={Platform.OS === "ios" ? "spinner" : "default"}
                    onValueChange={handleDateChange}
                    onDismiss={handleDateDismiss}
                  />
                ) : null}
              </View>

              <View style={styles.fieldBlock}>
                <FieldLabel label="Country" />
                <SelectField icon="globe-outline" value={form.country} placeholder="Select country" onPress={() => setShowCountryPicker((current) => !current)} />
                {showCountryPicker ? (
                  <View style={styles.dropdownList}>
                    {countries.map((country) => (
                      <Pressable
                        key={country}
                        style={styles.dropdownItem}
                        onPress={() => {
                          updateField("country", country);
                          setShowCountryPicker(false);
                        }}
                      >
                        <Text style={styles.dropdownText}>{country}</Text>
                      </Pressable>
                    ))}
                  </View>
                ) : null}
              </View>

              <View style={styles.fieldBlock}>
                <FieldLabel label="Currency" />
                <SelectField icon="cash-outline" value={form.currency} placeholder="Select currency" onPress={() => setShowCurrencyPicker((current) => !current)} />
                {showCurrencyPicker ? (
                  <View style={styles.dropdownList}>
                    {currencies.map((currency) => (
                      <Pressable
                        key={currency}
                        style={styles.dropdownItem}
                        onPress={() => {
                          updateField("currency", currency);
                          setShowCurrencyPicker(false);
                        }}
                      >
                        <Text style={styles.dropdownText}>{currency}</Text>
                      </Pressable>
                    ))}
                  </View>
                ) : null}
              </View>
            </View>
          </SectionCard>

          <SectionCard icon="apps" title="Categories" subtitle="Select relevant categories for your coupon">
            <Text style={styles.categoryLabel}>Popular Categories</Text>
            <View style={styles.categoryWrap}>
              {popularCategories.map((category) => {
                const active = selectedCategory === category;
                return (
                  <Pressable key={category} style={[styles.categoryChip, active && styles.categoryChipActive]} onPress={() => setSelectedCategory(category)}>
                    <Ionicons name="apps-outline" size={sizes.iconSm} color={active ? colors.inverseText : colors.muted} />
                    <Text style={[styles.categoryChipText, active && styles.categoryChipTextActive]}>{category}</Text>
                  </Pressable>
                );
              })}
            </View>
          </SectionCard>

          <SectionCard icon="shield-checkmark" title="Terms & Conditions" subtitle="Set rules and restrictions for this coupon">
            <View style={styles.termsWrap}>
              <IconField
                icon="document-text-outline"
                value={form.terms}
                onChangeText={(value) => updateField("terms", value)}
                placeholder="Provide rules, minimum cart values, etc."
                multiline
                right={<Text style={styles.charCount}>{`${form.terms.length}/300`}</Text>}
              />
            </View>
          </SectionCard>

          <SectionCard icon="image" title="Coupon Screenshot" subtitle="Upload the screenshot of the coupon">
            <Pressable style={styles.uploadCard} onPress={pickImage}>
              {image ? (
                <View style={styles.uploadPreviewWrap}>
                  <Image source={{ uri: image.uri }} style={styles.uploadPreview} resizeMode="contain" />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.uploadTitle} numberOfLines={1}>{image.fileName || "Selected screenshot"}</Text>
                    <Text style={styles.uploadSubtext}>Tap to change screenshot</Text>
                  </View>
                </View>
              ) : (
                <View style={styles.uploadPreviewWrap}>
                  <View style={styles.uploadIconWrap}>
                    <Ionicons name="cloud-upload-outline" size={sizes.iconLg} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.uploadTitle}>Upload Coupon Screenshot</Text>
                    <Text style={styles.uploadSubtext}>PNG, JPG, WEBP up to 5MB</Text>
                  </View>
                </View>
              )}
            </Pressable>
          </SectionCard>

          <Pressable onPress={submit} disabled={submitting} style={[styles.submitButton, submitting && { opacity: buttons.disabledOpacity }]}>
            <Text style={styles.submitButtonText}>{submitting ? "Starting AI Verification..." : "Start AI Verification"}</Text>
            <Ionicons name="arrow-forward" size={sizes.iconMd} color={buttons.primaryText} />
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal visible={Boolean(isFocused && showSafetyModal)} transparent animationType="fade" onRequestClose={goToHome}>
        <View
          style={[
            styles.modalBackdrop,
            {
              paddingTop: Math.max(insets.top, spacing.md),
              paddingBottom: Math.max(insets.bottom, spacing.md),
              paddingLeft: Math.max(insets.left, layout.screenPaddingX),
              paddingRight: Math.max(insets.right, layout.screenPaddingX)
            }
          ]}
        >
          <View style={styles.modalCard}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Pressable style={styles.modalCloseButton} onPress={goToHome}>
                <Ionicons name="close" size={sizes.iconMd} color={colors.muted} />
              </Pressable>

              <View style={styles.modalHero}>
                <View style={styles.modalHeroIcon}>
                  <Ionicons name="shield-checkmark-outline" size={sizes.iconXl} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalEyebrow}>COUPON SAFETY RULES</Text>
                  <Text style={styles.modalTitle}>Review before you{"\n"}list a coupon</Text>
                </View>
              </View>

              <View style={styles.ruleList}>
                {safetyRules.map((rule) => (
                  <SafetyRule key={rule.text} {...rule} />
                ))}
              </View>

              <Pressable style={styles.agreementRow} onPress={() => setAgreedToRules((current) => !current)}>
                <View style={[styles.checkbox, agreedToRules && styles.checkboxActive]}>
                  {agreedToRules ? <Ionicons name="checkmark" size={sizes.iconXs} color={colors.inverseText} /> : null}
                </View>
                <Text style={styles.agreementText}>
                  I have read and agree to all the safety rules. I understand that listing invalid, expired, or manipulated coupons
                  will decrease my trust score, and if my trust score falls below 40, my account will be banned.
                </Text>
              </Pressable>

              <View style={styles.modalActions}>
                <Pressable style={styles.cancelButton} onPress={goToHome}>
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </Pressable>
                <Pressable
                  style={[styles.continueButton, !agreedToRules && styles.continueButtonDisabled]}
                  disabled={!agreedToRules}
                  onPress={() => setShowSafetyModal(false)}
                >
                  <Text style={styles.continueButtonText}>I Understand & Continue</Text>
                  <Ionicons name="arrow-forward" size={sizes.iconMd} color={buttons.primaryText} />
                </Pressable>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={showVerificationModal} animationType="slide" onRequestClose={() => {}}>
        <View style={styles.verificationBackdrop}>
          <View
            style={[
              styles.verificationModalCard,
              {
                paddingTop: Math.max(insets.top, spacing.md) + spacing.xs,
                paddingBottom: Math.max(insets.bottom, spacing.md),
                paddingLeft: Math.max(insets.left, layout.screenPaddingX),
                paddingRight: Math.max(insets.right, layout.screenPaddingX)
              }
            ]}
          >
            <View style={styles.verificationHeader}>
              <View style={styles.verificationHeaderIcon}>
                {verificationError ? (
                  <Ionicons name="alert-circle" size={sizes.iconMd} color={colors.dangerLight} />
                ) : (
                  <ActivityIndicator size="small" color={colors.primary} />
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.verificationTitle}>
                  {verificationError ? "Verification failed" : "AI Verification Progress"}
                </Text>
                <Text style={styles.verificationSubtitle}>
                  {verificationError ? verificationError : "Showing real backend verification results for each coupon check"}
                </Text>
              </View>
            </View>

            <View style={styles.verificationDivider} />

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.verificationList}>
              {verificationSteps.map((step) => (
                <VerificationStepCard key={step.id} status={step.status} title={step.title} detail={step.detail} />
              ))}
            </ScrollView>

            {verificationError ? (
              <View style={styles.verificationActions}>
                <Pressable
                  style={styles.cancelButton}
                  onPress={() => {
                    setShowVerificationModal(false);
                    setVerificationError("");
                    resetVerificationSteps();
                  }}
                >
                  <Text style={styles.cancelButtonText}>Close</Text>
                </Pressable>
              </View>
            ) : null}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: colors.bg
  },
  scrollContent: {
    gap: layout.cardGap
  },
  heroRow: {
    borderRadius: radius.xl,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: layout.cardPadding,
    gap: spacing.xs
  },
  heroContent: {
    minWidth: 0
  },
  heroTitle: {
    fontSize: fontSize.heading,
    fontWeight: "900",
    color: colors.text
  },
  heroSubtitle: {
    marginTop: spacing.xs,
    color: colors.muted,
    fontSize: fontSize.base,
    lineHeight: rs(20)
  },
  heroArt: {
    width: rs(150),
    height: rs(104),
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center"
  },
  heroTicket: {
    width: rs(98),
    height: rs(72),
    borderRadius: radius.lg,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    transform: [{ rotate: "6deg" }],
    ...shadows.card
  },
  coinLeft: {
    position: "absolute",
    left: 12,
    bottom: 8,
    width: rs(26),
    height: rs(26),
    borderRadius: rs(13),
    backgroundColor: colors.warningSoft,
    alignItems: "center",
    justifyContent: "center"
  },
  coinRight: {
    position: "absolute",
    right: 12,
    bottom: 12,
    width: rs(26),
    height: rs(26),
    borderRadius: rs(13),
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center"
  },
  sectionCard: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderLight,
    overflow: "hidden",
    ...shadows.soft
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: layout.cardPadding,
    paddingVertical: layout.cardPaddingCompact
  },
  sectionIcon: {
    width: rs(40),
    height: rs(40),
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center"
  },
  sectionTitle: {
    fontSize: fontSize.lg,
    fontWeight: "800",
    color: colors.text
  },
  sectionSubtitle: {
    marginTop: 2,
    fontSize: fontSize.sm,
    color: colors.muted
  },
  sectionDivider: {
    height: 1,
    backgroundColor: colors.borderLight
  },
  fieldGrid: {
    paddingHorizontal: layout.cardPadding,
    paddingVertical: layout.cardPaddingCompact,
    gap: spacing.sm
  },
  fieldBlock: {
    gap: spacing.xxs + 2
  },
  autoDetectInfo: {
    minHeight: rs(48),
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: padding.inputX,
    paddingVertical: padding.inputY,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs
  },
  autoDetectInfoText: {
    flex: 1,
    color: colors.successText,
    fontSize: fontSize.sm,
    fontWeight: "700",
    lineHeight: rs(18)
  },
  fieldLabel: {
    fontSize: fontSize.sm,
    fontWeight: "700",
    color: colors.text
  },
  inputShell: {
    minHeight: layout.inputHeight,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    backgroundColor: colors.inputBg,
    paddingHorizontal: padding.inputX,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs
  },
  inputIconWrap: {
    width: rs(26),
    alignItems: "center",
    justifyContent: "center"
  },
  input: {
    flex: 1,
    color: colors.text,
    fontSize: fontSize.base,
    paddingVertical: 0
  },
  textAreaShell: {
    minHeight: rs(92),
    alignItems: "flex-start",
    paddingTop: padding.inputY
  },
  textAreaInput: {
    minHeight: rs(68),
    textAlignVertical: "top"
  },
  termsWrap: {
    padding: layout.cardPadding
  },
  dropdownList: {
    marginTop: spacing.xxs,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    overflow: "hidden"
  },
  dropdownItem: {
    paddingHorizontal: padding.inputX,
    paddingVertical: spacing.xs + 2,
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.divider
  },
  dropdownText: {
    color: colors.text,
    fontSize: fontSize.base,
    fontWeight: "600"
  },
  categoryLabel: {
    paddingHorizontal: layout.cardPadding,
    paddingTop: spacing.sm,
    fontSize: fontSize.base,
    fontWeight: "700",
    color: colors.text
  },
  categoryWrap: {
    paddingHorizontal: layout.cardPadding,
    paddingTop: spacing.xs,
    paddingBottom: layout.cardPadding,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs
  },
  categoryChip: {
    flexGrow: 1,
    minWidth: "45%",
    minHeight: rs(42),
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    backgroundColor: colors.card,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    paddingHorizontal: padding.chipX
  },
  categoryChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary
  },
  categoryChipText: {
    color: colors.text,
    fontSize: fontSize.sm,
    fontWeight: "700"
  },
  categoryChipTextActive: {
    color: colors.inverseText
  },
  charCount: {
    position: "absolute",
    right: 0,
    bottom: 0,
    color: colors.placeholder,
    fontSize: fontSize.xs,
    fontWeight: "600"
  },
  uploadCard: {
    margin: layout.cardPadding,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.borderNeutral,
    minHeight: rs(88),
    justifyContent: "center",
    paddingHorizontal: layout.cardPadding,
    backgroundColor: colors.card
  },
  uploadPreviewWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm
  },
  uploadIconWrap: {
    width: rs(46),
    height: rs(46),
    borderRadius: rs(23),
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center"
  },
  uploadTitle: {
    color: colors.text,
    fontSize: fontSize.lg,
    fontWeight: "700"
  },
  uploadSubtext: {
    marginTop: 3,
    color: colors.muted,
    fontSize: fontSize.sm
  },
  uploadPreview: {
    width: rs(68),
    height: rs(68),
    borderRadius: radius.md,
    backgroundColor: colors.card
  },
  submitButton: {
    minHeight: buttons.heightLg,
    borderRadius: buttons.radius,
    backgroundColor: buttons.primaryBg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    marginTop: spacing.xxs,
    ...shadows.card
  },
  submitButtonText: {
    color: buttons.primaryText,
    fontSize: buttons.fontSizeLg,
    fontWeight: "800"
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: "center"
  },
  modalCard: {
    backgroundColor: colors.card,
    borderRadius: radius.xxl,
    padding: layout.cardPadding,
    maxHeight: "88%"
  },
  modalCloseButton: {
    alignSelf: "flex-end",
    width: rs(38),
    height: rs(38),
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderNeutral,
    alignItems: "center",
    justifyContent: "center"
  },
  modalHero: {
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: spacing.xxs,
    alignItems: "flex-start"
  },
  modalHeroIcon: {
    width: rs(50),
    height: rs(50),
    borderRadius: radius.lg,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center"
  },
  modalEyebrow: {
    color: colors.primary,
    fontSize: fontSize.xs,
    fontWeight: "900",
    letterSpacing: 1
  },
  modalTitle: {
    marginTop: spacing.xxs,
    color: colors.text,
    fontSize: fontSize.xl,
    lineHeight: rs(24),
    fontWeight: "900"
  },
  ruleList: {
    marginTop: spacing.sm,
    gap: spacing.xs
  },
  ruleCard: {
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: layout.cardPaddingCompact,
    flexDirection: "row",
    gap: spacing.sm,
    alignItems: "flex-start"
  },
  ruleIconWrap: {
    width: rs(32),
    height: rs(32),
    borderRadius: rs(16),
    alignItems: "center",
    justifyContent: "center"
  },
  ruleText: {
    flex: 1,
    color: colors.textSecondary,
    fontSize: fontSize.sm,
    lineHeight: rs(18),
    fontWeight: "600"
  },
  agreementRow: {
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: spacing.sm,
    alignItems: "flex-start"
  },
  checkbox: {
    width: rs(24),
    height: rs(24),
    borderRadius: radius.xs,
    borderWidth: 2,
    borderColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2
  },
  checkboxActive: {
    backgroundColor: colors.primary
  },
  agreementText: {
    flex: 1,
    color: colors.textSecondary,
    fontSize: fontSize.sm,
    lineHeight: rs(18)
  },
  modalActions: {
    marginTop: spacing.md,
    gap: spacing.xs
  },
  cancelButton: {
    minHeight: buttons.height,
    borderRadius: buttons.radius,
    borderWidth: 1,
    borderColor: colors.borderNeutral,
    alignItems: "center",
    justifyContent: "center"
  },
  cancelButtonText: {
    color: colors.muted,
    fontSize: buttons.fontSize,
    fontWeight: "800"
  },
  continueButton: {
    minHeight: buttons.heightLg,
    borderRadius: buttons.radius,
    backgroundColor: buttons.primaryBg,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: spacing.xs
  },
  continueButtonDisabled: {
    opacity: buttons.disabledOpacity
  },
  continueButtonText: {
    color: buttons.primaryText,
    fontSize: buttons.fontSizeLg,
    fontWeight: "800"
  },
  verificationBackdrop: {
    flex: 1,
    backgroundColor: colors.bg
  },
  verificationModalCard: {
    flex: 1,
    backgroundColor: colors.card
  },
  verificationHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm
  },
  verificationHeaderIcon: {
    width: rs(40),
    height: rs(40),
    borderRadius: rs(20),
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center"
  },
  verificationTitle: {
    color: colors.text,
    fontSize: fontSize.lg,
    fontWeight: "900"
  },
  verificationSubtitle: {
    marginTop: 2,
    color: colors.muted,
    fontSize: fontSize.xs
  },
  verificationDivider: {
    height: 1,
    backgroundColor: colors.borderLight,
    marginTop: spacing.sm,
    marginBottom: spacing.sm
  },
  verificationList: {
    gap: spacing.xs
  },
  verificationStep: {
    borderWidth: 1,
    borderColor: colors.borderLight,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: layout.cardPaddingCompact,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm
  },
  verificationStepActive: {
    backgroundColor: colors.surfaceSoft,
    borderColor: colors.primaryBorder
  },
  verificationStepError: {
    backgroundColor: colors.dangerSoft,
    borderColor: "#ffd6d6"
  },
  verificationStepIcon: {
    width: rs(30),
    height: rs(30),
    borderRadius: rs(15),
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center"
  },
  verificationStepIconActive: {
    backgroundColor: colors.primaryTint
  },
  verificationStepIconSuccess: {
    backgroundColor: colors.primary
  },
  verificationStepIconError: {
    backgroundColor: colors.dangerLight
  },
  verificationStepTitle: {
    color: colors.text,
    fontSize: fontSize.sm,
    fontWeight: "800"
  },
  verificationStepDetail: {
    marginTop: 2,
    color: colors.muted,
    fontSize: fontSize.xs,
    lineHeight: rs(16)
  },
  verificationActions: {
    marginTop: spacing.sm
  }
});
