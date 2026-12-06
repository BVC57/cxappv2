import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Toast from "react-native-toast-message";
import { api, extractError } from "../../api/client";
import { Card, Field, PrimaryButton, Screen } from "../../components/UI";
import { useAuth } from "../../auth/AuthContext";
import { colors, fontSize, layout, padding, radius, rs, sizes, spacing } from "../../constants/theme";

const supportTopics = [
  "Coupon issue",
  "Payment issue",
  "Withdrawal pending",
  "Trust score review",
  "Listing problem",
  "Account support"
];

export default function ContactSupportScreen() {
  const { user } = useAuth();
  const [form, setForm] = useState({
    fullName: user?.name || "",
    email: user?.email || "",
    topic: "Coupon issue",
    message: ""
  });
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    try {
      setSaving(true);
      await api.post("/contact/issues", form);
      Toast.show({ type: "success", text1: "Support issue submitted" });
      setForm((current) => ({ ...current, message: "" }));
    } catch (error) {
      Toast.show({ type: "error", text1: extractError(error) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen title="Contact Support" subtitle="Share your issue with enough detail so the support team can review it faster.">
      <View style={styles.heroCard}>
        <View style={styles.heroIconWrap}>
          <Ionicons name="mail-open-outline" size={sizes.iconLg} color={colors.primary} />
        </View>
        <Text style={styles.heroTitle}>We are here to help</Text>
        <Text style={styles.heroText}>
          For faster support, include what happened, when it happened, which coupon or payment it affected, and what result you expected.
        </Text>
      </View>

      <Card style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Best Details To Include</Text>
        {[
          "Coupon title or platform name",
          "Date and time the issue happened",
          "Payment, order, or withdrawal details",
          "Short summary of expected result and actual result"
        ].map((item) => (
          <View key={item} style={styles.tipRow}>
            <Ionicons name="checkmark-circle" size={sizes.iconSm} color={colors.primary} />
            <Text style={styles.tipText}>{item}</Text>
          </View>
        ))}
      </Card>

      <Card style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Choose Topic</Text>
        <View style={styles.topicGrid}>
          {supportTopics.map((topic) => {
            const active = form.topic === topic;
            return (
              <Pressable
                key={topic}
                onPress={() => setForm((current) => ({ ...current, topic }))}
                style={[styles.topicChip, active && styles.topicChipActive]}
              >
                <Text style={[styles.topicChipText, active && styles.topicChipTextActive]}>{topic}</Text>
              </Pressable>
            );
          })}
        </View>
      </Card>

      <Card style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Send Message</Text>
        <Field label="Full Name" value={form.fullName} onChangeText={(value) => setForm((current) => ({ ...current, fullName: value }))} placeholder="Your name" />
        <Field label="Email" value={form.email} onChangeText={(value) => setForm((current) => ({ ...current, email: value }))} placeholder="you@example.com" />
        <Field label="Topic" value={form.topic} onChangeText={(value) => setForm((current) => ({ ...current, topic: value }))} placeholder="Coupon issue" />
        <Field label="Message" value={form.message} onChangeText={(value) => setForm((current) => ({ ...current, message: value }))} placeholder="Describe your issue with complete details" multiline />
        <PrimaryButton label={saving ? "Sending" : "Send Message"} onPress={submit} loading={saving} />
      </Card>

      <Card style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>When To Use Support</Text>
        <Text style={styles.sectionBody}>
          Contact support if you see unexpected coupon behavior, payment mismatch, withdrawal delay, trust score issue, or account review problem. For general platform guidance, use the FAQ and policy pages first.
        </Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroCard: { borderRadius: radius.xl, backgroundColor: colors.primarySoft, padding: layout.cardPadding },
  heroIconWrap: { width: rs(46), height: rs(46), borderRadius: radius.md, backgroundColor: colors.card, alignItems: "center", justifyContent: "center" },
  heroTitle: { marginTop: spacing.xs, color: colors.text, fontSize: fontSize.title, fontWeight: "900" },
  heroText: { marginTop: spacing.xs, color: colors.textSecondary, fontSize: fontSize.base, lineHeight: rs(20), fontWeight: "600" },
  sectionCard: { gap: spacing.xs },
  sectionTitle: { color: colors.text, fontSize: fontSize.xl, fontWeight: "900" },
  tipRow: { flexDirection: "row", alignItems: "flex-start", gap: spacing.xs },
  tipText: { flex: 1, color: colors.textSecondary, fontSize: fontSize.sm, lineHeight: rs(19), fontWeight: "600" },
  topicGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
  topicChip: { borderRadius: radius.pill, borderWidth: 1, borderColor: colors.borderLight, backgroundColor: colors.card, paddingHorizontal: padding.chipX, paddingVertical: padding.chipY },
  topicChipActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  topicChipText: { color: colors.textSecondary, fontSize: fontSize.xs, fontWeight: "700" },
  topicChipTextActive: { color: colors.primaryDark },
  sectionBody: { color: colors.muted, fontSize: fontSize.sm, lineHeight: rs(20), fontWeight: "600" }
});
