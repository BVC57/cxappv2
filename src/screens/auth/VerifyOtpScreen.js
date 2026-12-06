import { useEffect, useMemo, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Toast from "react-native-toast-message";
import { useAuth } from "../../auth/AuthContext";
import { extractError } from "../../api/client";
import { ThreeDotsLoader } from "../../components/UI";
import { buttons, colors, fontSize, layout, radius, rs, shadows, sizes, spacing } from "../../constants/theme";

const RESEND_SECONDS = 45;

export default function VerifyOtpScreen({ route, navigation }) {
  const insets = useSafeAreaInsets();
  const { verifyOtp, sendOtp } = useAuth();
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(RESEND_SECONDS);
  const inputRefs = useRef([]);
  const { email, intent, name, referralCode } = route.params;

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  useEffect(() => {
    if (!secondsLeft) return undefined;
    const timer = setTimeout(() => setSecondsLeft((current) => current - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  const digits = useMemo(() => Array.from({ length: 6 }, (_, index) => otp[index] || ""), [otp]);

  const handleDigitChange = (index, value) => {
    const nextDigit = value.replace(/\D/g, "").slice(-1);
    const nextDigits = Array.from({ length: 6 }, (_, itemIndex) => otp[itemIndex] || "");
    nextDigits[index] = nextDigit;
    const nextOtp = nextDigits.join("");
    setOtp(nextOtp);
    if (nextDigit && index < 5) inputRefs.current[index + 1]?.focus();
  };

  const handleKeyPress = (index, event) => {
    if (event.nativeEvent.key === "Backspace" && !digits[index] && index > 0) inputRefs.current[index - 1]?.focus();
  };

  const submit = async () => {
    if (otp.length !== 6) {
      Toast.show({ type: "error", text1: "Enter the full 6-digit OTP" });
      return;
    }

    try {
      setLoading(true);
      await verifyOtp({ email, otp, intent, name, referralCode });
      Toast.show({ type: "success", text1: "Authenticated successfully" });
    } catch (error) {
      Toast.show({ type: "error", text1: extractError(error) });
    } finally {
      setLoading(false);
    }
  };

  const resendOtp = async () => {
    try {
      const data = await sendOtp({ email, intent, referralCode });
      setSecondsLeft(RESEND_SECONDS);
      setOtp("");
      Toast.show({ type: "success", text1: data.message || "OTP sent again" });
      inputRefs.current[0]?.focus();
    } catch (error) {
      Toast.show({ type: "error", text1: extractError(error) });
    }
  };

  return (
    <View style={styles.page}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingTop: Math.max(insets.top, spacing.sm) + spacing.xs,
              paddingBottom: Math.max(insets.bottom, spacing.md) + spacing.sm,
              paddingLeft: Math.max(insets.left, layout.screenPaddingX),
              paddingRight: Math.max(insets.right, layout.screenPaddingX)
            }
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
            <Ionicons name="chevron-back" size={sizes.iconLg} color={colors.text} />
          </Pressable>

          <View style={styles.heroSection}>
            <View style={styles.shieldShadow} />
            <View style={styles.shieldWrap}>
              <Ionicons name="shield-checkmark" size={rs(56)} color={colors.inverseText} />
            </View>
            <View style={styles.pedestal} />
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Verify OTP</Text>
            <Text style={styles.cardSubtitle}>We've sent a 6-digit OTP to</Text>
            <Text style={styles.emailText}>{email}</Text>
            {referralCode ? <Text style={styles.referralText}>Referral code: {referralCode}</Text> : null}

            <View style={styles.otpRow}>
              {digits.map((digit, index) => (
                <TextInput
                  key={index}
                  ref={(ref) => {
                    inputRefs.current[index] = ref;
                  }}
                  value={digit}
                  onChangeText={(value) => handleDigitChange(index, value)}
                  onKeyPress={(event) => handleKeyPress(index, event)}
                  keyboardType="number-pad"
                  maxLength={1}
                  textAlign="center"
                  autoCapitalize="none"
                  style={[styles.otpBox, (digit || index === otp.length) && otp.length < 6 ? styles.otpBoxActive : null, styles.otpInput]}
                />
              ))}
            </View>

            <Text style={styles.resendText}>
              Resend OTP in <Text style={styles.resendAccent}>{secondsLeft > 0 ? `00:${String(secondsLeft).padStart(2, "0")}` : "now"}</Text>
            </Text>

            <Pressable
              onPress={submit}
              disabled={loading || otp.length !== 6}
              style={[styles.primaryButton, (loading || otp.length !== 6) && !loading && styles.buttonDisabled, loading && styles.buttonLoading]}
            >
              {loading ? (
                <View style={styles.loadingWrap}>
                  <Text style={styles.primaryButtonText}>Verifying</Text>
                  <ThreeDotsLoader color={buttons.primaryText} size={7} gap={5} />
                </View>
              ) : (
                <Text style={styles.primaryButtonText}>Verify & Login</Text>
              )}
            </Pressable>

            <Pressable onPress={resendOtp} disabled={secondsLeft > 0} style={styles.resendButton}>
              <Text style={[styles.resendButtonText, secondsLeft > 0 && { opacity: 0.45 }]}>Resend OTP</Text>
            </Pressable>
          </View>

          <View style={styles.securityCard}>
            <View style={styles.securityIcon}>
              <Ionicons name="shield-checkmark" size={sizes.iconMd} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.securityTitle}>Secure & Trusted</Text>
              <Text style={styles.securityBody}>Your data is protected with enterprise-grade security.</Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  scrollContent: { flexGrow: 1 },
  backButton: { width: rs(40), height: rs(40), borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  heroSection: { alignItems: "center", justifyContent: "center", paddingTop: spacing.md, paddingBottom: spacing.sm },
  shieldShadow: { position: "absolute", width: rs(148), height: rs(148), borderRadius: rs(74), backgroundColor: "rgba(34,197,94,0.08)" },
  shieldWrap: { width: rs(96), height: rs(104), borderRadius: radius.xxl, backgroundColor: colors.primaryLight, alignItems: "center", justifyContent: "center", ...shadows.card },
  pedestal: { width: rs(116), height: rs(30), marginTop: spacing.sm, borderRadius: radius.md, backgroundColor: "rgba(34,197,94,0.16)" },
  card: { backgroundColor: colors.card, borderRadius: radius.xxl, padding: layout.cardPadding, borderWidth: 1, borderColor: colors.borderLight, ...shadows.card },
  cardTitle: { fontSize: fontSize.heading, fontWeight: "900", color: colors.text },
  cardSubtitle: { marginTop: spacing.xs, fontSize: fontSize.base, color: colors.muted },
  emailText: { marginTop: spacing.xxs, fontSize: fontSize.lg, color: colors.primary, fontWeight: "800" },
  referralText: { marginTop: spacing.xxs, fontSize: fontSize.xs, color: colors.primaryDark, fontWeight: "700" },
  otpRow: { flexDirection: "row", justifyContent: "space-between", gap: spacing.xs, marginTop: spacing.md },
  otpBox: { flex: 1, height: rs(54), borderRadius: radius.md, borderWidth: 1, borderColor: colors.borderNeutral, alignItems: "center", justifyContent: "center", backgroundColor: colors.card },
  otpBoxActive: { borderColor: colors.primary },
  otpInput: { fontSize: fontSize.heading, fontWeight: "800", color: colors.text, paddingVertical: 0 },
  resendText: { textAlign: "center", marginTop: spacing.md, color: colors.muted, fontSize: fontSize.base },
  resendAccent: { color: colors.primary, fontWeight: "800" },
  primaryButton: { minHeight: buttons.heightLg, borderRadius: buttons.radius, backgroundColor: buttons.primaryBg, alignItems: "center", justifyContent: "center", marginTop: spacing.md, ...shadows.soft },
  buttonDisabled: { opacity: buttons.disabledOpacity },
  buttonLoading: { opacity: 0.92 },
  loadingWrap: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm },
  primaryButtonText: { color: buttons.primaryText, fontSize: buttons.fontSizeLg, fontWeight: "800" },
  resendButton: { alignSelf: "center", marginTop: spacing.sm, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
  resendButtonText: { color: colors.primary, fontSize: fontSize.base, fontWeight: "700" },
  securityCard: { marginTop: spacing.md, flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingHorizontal: spacing.xs },
  securityIcon: { width: rs(38), height: rs(38), borderRadius: radius.pill, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" },
  securityTitle: { color: colors.text, fontSize: fontSize.base, fontWeight: "800" },
  securityBody: { marginTop: 2, color: colors.muted, fontSize: fontSize.sm, lineHeight: rs(18) }
});
