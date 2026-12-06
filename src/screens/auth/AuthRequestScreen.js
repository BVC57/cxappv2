import { useEffect, useMemo, useState } from "react";
import { KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import ToastMessage from "react-native-toast-message";
import { useAuth } from "../../auth/AuthContext";
import { extractError } from "../../api/client";
import { ThreeDotsLoader } from "../../components/UI";
import { marketingContent } from "../../constants/marketingContent";
import { buttons, colors, fontSize, layout, padding, radius, rs, shadows, sizes, spacing } from "../../constants/theme";

const extractReferralCode = (url) => {
  if (!url) return "";

  const queryIndex = url.indexOf("?");
  if (queryIndex === -1) return "";

  const query = url.slice(queryIndex + 1).split("#")[0];
  const params = query.split("&").reduce((accumulator, pair) => {
    const [rawKey, rawValue = ""] = pair.split("=");
    const key = decodeURIComponent(rawKey || "");
    if (!key) return accumulator;
    accumulator[key] = decodeURIComponent(rawValue || "");
    return accumulator;
  }, {});

  return String(params.ref || params.referralCode || "").trim().toUpperCase();
};

/**
 * Calculates password strength score (1: Weak, 2: Poor, 3: Strong)
 */
const getPasswordStrength = (pass) => {
  if (!pass) return { score: 0, label: "", color: colors.borderNeutral, textColor: colors.placeholder, bars: 0 };
  let points = 0;
  if (pass.length >= 6) points += 1;
  if (pass.length >= 8) points += 1;
  if (/[a-z]/.test(pass) && /[A-Z]/.test(pass)) points += 1;
  if (/\d/.test(pass)) points += 1;
  if (/[^a-zA-Z0-9]/.test(pass)) points += 1;

  if (points <= 2) {
    return { score: 1, label: "Weak", color: colors.dangerLight, textColor: colors.dangerLight, bars: 1 };
  } else if (points <= 3) {
    return { score: 2, label: "Poor", color: colors.warning, textColor: colors.warning, bars: 2 };
  } else {
    return { score: 3, label: "Strong", color: colors.primary, textColor: colors.primary, bars: 3 };
  }
};

export default function AuthRequestScreen() {
  const insets = useSafeAreaInsets();
  const { login, register } = useAuth();
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [referralCode, setReferralCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const heading = useMemo(() => (mode === "login" ? "Welcome Back!" : "Create Account"), [mode]);
  const helper = useMemo(
    () => (mode === "login" ? "Enter your email & password to login" : "Enter your details to create an account"),
    [mode]
  );

  useEffect(() => {
    let active = true;

    const applyReferralLink = (url) => {
      const code = extractReferralCode(url);
      if (code && active) {
        setMode("register");
        setReferralCode(code);
      }
    };

    Linking.getInitialURL().then(applyReferralLink).catch(() => {});
    const subscription = Linking.addEventListener("url", ({ url }) => applyReferralLink(url));
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  const strength = useMemo(() => getPasswordStrength(password), [password]);
  const passwordsMatch = confirmPassword.length > 0 && password === confirmPassword;
  const passwordsMismatch = confirmPassword.length > 0 && password !== confirmPassword;

  const submit = async () => {
    if (loading) return;
    const normalizedEmail = email.trim().toLowerCase();
    const cleanPassword = password.trim();

    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      ToastMessage.show({ type: "error", text1: "Enter a valid email address" });
      return;
    }

    if (!cleanPassword) {
      ToastMessage.show({ type: "error", text1: "Password is required" });
      return;
    }

    if (mode === "register") {
      if (!name.trim()) {
        ToastMessage.show({ type: "error", text1: "Full name is required" });
        return;
      }
      if (cleanPassword.length < 6) {
        ToastMessage.show({ type: "error", text1: "Password must be at least 6 characters" });
        return;
      }
      if (password !== confirmPassword) {
        ToastMessage.show({ type: "error", text1: "Passwords do not match" });
        return;
      }
    }

    try {
      setLoading(true);
      if (mode === "login") {
        await login({ email: normalizedEmail, password: cleanPassword });
        ToastMessage.show({ type: "success", text1: "Login successful!" });
      } else {
        const normalizedReferralCode = referralCode.trim().toUpperCase();
        await register({
          name: name.trim(),
          email: normalizedEmail,
          password: cleanPassword,
          referralCode: normalizedReferralCode
        });
        ToastMessage.show({ type: "success", text1: "Account created successfully!" });
      }
    } catch (error) {
      ToastMessage.show({ type: "error", text1: extractError(error) });
    } finally {
      setLoading(false);
    }
  };

  const isSubmitDisabled = loading || !email.trim() || !password.trim();

  return (
    <View style={styles.page}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingTop: Math.max(insets.top, spacing.md) + spacing.sm,
              paddingBottom: Math.max(insets.bottom, spacing.md) + spacing.sm,
              paddingLeft: Math.max(insets.left, layout.screenPaddingX),
              paddingRight: Math.max(insets.right, layout.screenPaddingX)
            }
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.heroSection}>
            <Text style={styles.brandText}>
              Coupon<Text style={{ color: colors.primary }}>X</Text>
            </Text>
            <Text style={styles.heroTitle}>{marketingContent.heroHeadline}</Text>
            <Text style={styles.heroCopy}>{marketingContent.authCopy}</Text>
          </View>

          <View style={styles.card}>
            <View style={styles.modeRow}>
              <Pressable onPress={() => setMode("login")} style={[styles.modeChip, mode === "login" && styles.modeChipActive]}>
                <Text style={[styles.modeChipText, mode === "login" && styles.modeChipTextActive]}>Login</Text>
              </Pressable>
              <Pressable onPress={() => setMode("register")} style={[styles.modeChip, mode === "register" && styles.modeChipActive]}>
                <Text style={[styles.modeChipText, mode === "register" && styles.modeChipTextActive]}>Register</Text>
              </Pressable>
            </View>

            <Text style={styles.cardTitle}>{heading}</Text>
            <Text style={styles.cardSubtitle}>{helper}</Text>

            {mode === "register" ? (
              <View style={styles.inputWrap}>
                <Ionicons name="person-outline" size={sizes.iconMd} color={colors.primary} />
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder="Full Name"
                  placeholderTextColor={colors.placeholder}
                  style={styles.input}
                />
              </View>
            ) : null}

            <View style={styles.inputWrap}>
              <Ionicons name="mail-outline" size={sizes.iconMd} color={colors.primary} />
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="Email address"
                placeholderTextColor={colors.placeholder}
                keyboardType="email-address"
                autoCapitalize="none"
                style={styles.input}
              />
            </View>

            <View style={styles.inputWrap}>
              <Ionicons name="lock-closed-outline" size={sizes.iconMd} color={colors.primary} />
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder={mode === "register" ? "Create Password (min. 6 chars)" : "Enter Password"}
                placeholderTextColor={colors.placeholder}
                secureTextEntry={!showPassword}
                style={styles.input}
              />
              <Pressable onPress={() => setShowPassword(!showPassword)} hitSlop={10}>
                <Ionicons name={showPassword ? "eye-off-outline" : "eye-outline"} size={sizes.iconMd} color={colors.placeholder} />
              </Pressable>
            </View>

            {mode === "register" && password.length > 0 ? (
              <View style={styles.strengthBox}>
                <View style={styles.strengthHeader}>
                  <Text style={styles.strengthTitle}>Password Strength:</Text>
                  <Text style={[styles.strengthLabel, { color: strength.textColor }]}>{strength.label}</Text>
                </View>
                <View style={styles.strengthBarsRow}>
                  <View style={[styles.strengthBar, { backgroundColor: strength.bars >= 1 ? strength.color : colors.borderNeutral }]} />
                  <View style={[styles.strengthBar, { backgroundColor: strength.bars >= 2 ? strength.color : colors.borderNeutral }]} />
                  <View style={[styles.strengthBar, { backgroundColor: strength.bars >= 3 ? strength.color : colors.borderNeutral }]} />
                </View>
              </View>
            ) : null}

            {mode === "register" ? (
              <>
                <View style={[styles.inputWrap, passwordsMismatch && styles.inputWrapError, passwordsMatch && styles.inputWrapSuccess]}>
                  <Ionicons name="lock-closed-outline" size={sizes.iconMd} color={colors.primary} />
                  <TextInput
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    placeholder="Confirm Password"
                    placeholderTextColor={colors.placeholder}
                    secureTextEntry={!showConfirmPassword}
                    style={styles.input}
                  />
                  <Pressable onPress={() => setShowConfirmPassword(!showConfirmPassword)} hitSlop={10}>
                    <Ionicons name={showConfirmPassword ? "eye-off-outline" : "eye-outline"} size={sizes.iconMd} color={colors.placeholder} />
                  </Pressable>
                </View>

                {confirmPassword.length > 0 ? (
                  <View style={styles.matchRow}>
                    <Ionicons
                      name={passwordsMatch ? "checkmark-circle" : "close-circle"}
                      size={sizes.iconSm}
                      color={passwordsMatch ? colors.primary : colors.dangerLight}
                    />
                    <Text style={[styles.matchText, { color: passwordsMatch ? colors.primary : colors.dangerLight }]}>
                      {passwordsMatch ? "Passwords match" : "Passwords do not match"}
                    </Text>
                  </View>
                ) : null}

                <View style={styles.inputWrap}>
                  <Ionicons name="gift-outline" size={sizes.iconMd} color={colors.primary} />
                  <TextInput
                    value={referralCode}
                    onChangeText={(value) => setReferralCode(value.toUpperCase())}
                    placeholder="Referral Code (optional)"
                    placeholderTextColor={colors.placeholder}
                    style={styles.input}
                    autoCapitalize="characters"
                  />
                </View>
                {referralCode ? <Text style={styles.referralHint}>Referral code applied.</Text> : null}
              </>
            ) : null}

            <Pressable
              onPress={submit}
              disabled={isSubmitDisabled}
              style={[
                styles.primaryButton,
                isSubmitDisabled && !loading && styles.buttonDisabled,
                loading && styles.buttonLoading
              ]}
            >
              {loading ? (
                <View style={styles.loadingBtnContent}>
                  <Text style={styles.primaryButtonText}>
                    {mode === "login" ? "Logging in" : "Creating Account"}
                  </Text>
                  <ThreeDotsLoader color={buttons.primaryText} size={7} gap={5} />
                </View>
              ) : (
                <>
                  <Text style={styles.primaryButtonText}>{mode === "login" ? "Login" : "Create Account"}</Text>
                  <Ionicons name="arrow-forward" size={sizes.iconMd} color={buttons.primaryText} />
                </>
              )}
            </Pressable>
          </View>

          <Text style={styles.footerText}>
            {mode === "login" ? "Don't have an account?" : "Already have an account?"}{" "}
            <Text style={styles.footerLink} onPress={() => setMode(mode === "login" ? "register" : "login")}>
              {mode === "login" ? "Sign Up" : "Login"}
            </Text>
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: colors.bg
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center"
  },
  heroSection: {
    alignItems: "center",
    paddingTop: spacing.xs,
    paddingBottom: spacing.md
  },
  brandText: {
    fontSize: fontSize.display,
    fontWeight: "900",
    color: colors.text
  },
  heroTitle: {
    marginTop: spacing.xs,
    fontSize: fontSize.xl,
    lineHeight: rs(24),
    color: colors.text,
    fontWeight: "900",
    textAlign: "center"
  },
  heroCopy: {
    fontSize: fontSize.base,
    lineHeight: rs(20),
    color: colors.muted,
    marginTop: spacing.xs,
    textAlign: "center"
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.xxl,
    padding: layout.cardPadding,
    borderWidth: 1,
    borderColor: colors.borderLight,
    ...shadows.card
  },
  modeRow: {
    flexDirection: "row",
    gap: spacing.xs,
    marginBottom: spacing.md
  },
  modeChip: {
    flex: 1,
    minHeight: buttons.heightSm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderNeutral,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.card
  },
  modeChipActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primaryBorder
  },
  modeChipText: {
    color: colors.muted,
    fontSize: fontSize.base,
    fontWeight: "700"
  },
  modeChipTextActive: {
    color: colors.primary
  },
  cardTitle: {
    fontSize: fontSize.heading,
    fontWeight: "900",
    color: colors.text
  },
  cardSubtitle: {
    fontSize: fontSize.base,
    color: colors.muted,
    marginTop: spacing.xxs,
    marginBottom: spacing.md
  },
  inputWrap: {
    minHeight: layout.inputHeight,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    paddingHorizontal: padding.inputX,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginBottom: spacing.sm,
    backgroundColor: colors.inputBg
  },
  inputWrapError: {
    borderColor: colors.dangerLight
  },
  inputWrapSuccess: {
    borderColor: colors.primary
  },
  input: {
    flex: 1,
    fontSize: fontSize.base,
    color: colors.text,
    paddingVertical: 0
  },
  strengthBox: {
    marginTop: -spacing.xxs,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.xxs
  },
  strengthHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.xxs
  },
  strengthTitle: {
    fontSize: fontSize.xs,
    color: colors.muted,
    fontWeight: "600"
  },
  strengthLabel: {
    fontSize: fontSize.xs,
    fontWeight: "800"
  },
  strengthBarsRow: {
    flexDirection: "row",
    gap: spacing.xs
  },
  strengthBar: {
    flex: 1,
    height: rs(4),
    borderRadius: 2
  },
  matchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    marginTop: -spacing.xxs,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.xxs
  },
  matchText: {
    fontSize: fontSize.xs,
    fontWeight: "700"
  },
  referralHint: {
    marginTop: -spacing.xxs,
    marginBottom: spacing.sm,
    fontSize: fontSize.xs,
    lineHeight: rs(16),
    color: colors.primaryDark
  },
  primaryButton: {
    minHeight: buttons.heightLg,
    borderRadius: buttons.radius,
    backgroundColor: buttons.primaryBg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    marginTop: spacing.xs,
    ...shadows.soft
  },
  buttonDisabled: {
    opacity: buttons.disabledOpacity
  },
  buttonLoading: {
    opacity: 0.92
  },
  loadingBtnContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm
  },
  primaryButtonText: {
    color: buttons.primaryText,
    fontSize: buttons.fontSizeLg,
    fontWeight: "800"
  },
  footerText: {
    textAlign: "center",
    fontSize: fontSize.base,
    color: colors.muted,
    marginTop: spacing.md
  },
  footerLink: {
    color: colors.primary,
    fontWeight: "800"
  }
});
