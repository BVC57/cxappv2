import { useCallback, useEffect, useState } from "react";
import { Share, StyleSheet, Text, View, Pressable } from "react-native";
import * as Clipboard from "expo-clipboard";
import Toast from "react-native-toast-message";
import { Screen, Card } from "../../components/UI";
import { apiGetWithFallback, extractError } from "../../api/client";
import { buttons, colors, fontSize, padding, spacing } from "../../constants/theme";
import { getScreenCache, setScreenCache } from "../../utils/screenCache";

const CACHE_KEY = "rewards_referrals";

export default function ReferralScreen() {
  const [data, setData] = useState(() => getScreenCache(CACHE_KEY, { referralCode: "", referralLink: "", referrals: [] }));
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const response = await apiGetWithFallback("/referrals/my");
      setScreenCache(CACHE_KEY, response.data);
      setData(response.data);
    } catch (error) {
      if (isRefresh) Toast.show({ type: "error", text1: extractError(error) });
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load(false);
  }, [load]);

  const copyLink = async () => {
    if (!data?.referralLink) return;
    await Clipboard.setStringAsync(data.referralLink);
    Toast.show({ type: "success", text1: "Referral link copied" });
  };

  const shareLink = async () => {
    const message = [
      "Join CouponX with my referral code.",
      `Referral Code: ${data?.referralCode || ""}`,
      `App Link: ${data?.appReferralLink || ""}`,
      `Web Link: ${data?.referralLink || ""}`
    ].filter(Boolean).join("\n");

    try {
      await Share.share({ message });
    } catch {
      Toast.show({ type: "error", text1: "Unable to share right now" });
    }
  };

  const totals = data?.totals || {
    total: (data?.referrals || []).length,
    verified: (data?.referrals || []).filter((item) => ["verified", "first_purchase"].includes(item.status)).length,
    firstPurchase: (data?.referrals || []).filter((item) => item.status === "first_purchase").length
  };

  return (
    <Screen title="Referrals" subtitle="Share your code and track invite progress." onRefresh={() => load(true)} refreshing={refreshing}>
      <Card>
        <Text style={styles.kicker}>Referral Code</Text>
        <Text style={styles.value}>{data?.referralCode || "-"}</Text>
        <Text style={styles.meta}>{data?.referralLink || ""}</Text>
        <View style={styles.buttonRow}>
          <Pressable style={[styles.actionButton, styles.primaryAction]} onPress={shareLink}>
            <Text style={styles.primaryActionText}>Share Link</Text>
          </Pressable>
          <Pressable style={styles.actionButton} onPress={copyLink}>
            <Text style={styles.actionText}>Copy Link</Text>
          </Pressable>
        </View>
      </Card>

      <View style={styles.statsGrid}>
        <Card style={styles.statCard}>
          <Text style={styles.statLabel}>Total Referrals</Text>
          <Text style={styles.statValue}>{totals.total}</Text>
        </Card>
        <Card style={styles.statCard}>
          <Text style={styles.statLabel}>Verified</Text>
          <Text style={styles.statValue}>{totals.verified}</Text>
        </Card>
        <Card style={styles.statCard}>
          <Text style={styles.statLabel}>First Purchase</Text>
          <Text style={styles.statValue}>{totals.firstPurchase}</Text>
        </Card>
      </View>

      {(data?.referrals || []).map((item) => (
        <Card key={item._id}>
          <Text style={styles.title}>{item.referredUserId?.name || item.referredUserId?.email || "New user"}</Text>
          <Text style={styles.meta}>Joined: {new Date(item.createdAt).toLocaleDateString("en-IN")}</Text>
          <Text style={styles.meta}>Status: {item.status}</Text>
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  kicker: { fontSize: fontSize.xs, fontWeight: "800", color: colors.primary, textTransform: "uppercase", letterSpacing: 1.1 },
  value: { fontSize: fontSize.hero, fontWeight: "900", color: colors.text },
  title: { fontSize: fontSize.lg, fontWeight: "800", color: colors.text },
  meta: { fontSize: fontSize.base, color: colors.muted },
  buttonRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs, marginTop: spacing.xs },
  actionButton: { minHeight: buttons.heightSm, borderRadius: buttons.radius, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center", paddingHorizontal: padding.card, backgroundColor: colors.card },
  primaryAction: { backgroundColor: buttons.primaryBg, borderColor: buttons.primaryBg },
  actionText: { color: colors.text, fontSize: fontSize.base, fontWeight: "800" },
  primaryActionText: { color: buttons.primaryText, fontSize: fontSize.base, fontWeight: "800" },
  statsGrid: { gap: spacing.xs },
  statCard: { paddingVertical: spacing.sm },
  statLabel: { fontSize: fontSize.xs, fontWeight: "800", color: colors.primary, textTransform: "uppercase", letterSpacing: 1 },
  statValue: { fontSize: fontSize.heading, fontWeight: "900", color: colors.text }
});
