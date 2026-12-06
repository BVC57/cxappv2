import { useCallback, useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { Ionicons } from "@expo/vector-icons";
import Toast from "react-native-toast-message";
import { api, extractError } from "../../api/client";
import { Card, EmptyState, PrimaryButton, Screen } from "../../components/UI";
import { buttons, colors, fontSize, layout, padding, radius, rs, sizes, spacing } from "../../constants/theme";
import { subscribeAppRefresh } from "../../utils/refreshEvents";
import { getScreenCache, setScreenCache } from "../../utils/screenCache";

const CACHE_KEY = "account_orders";

const formatCurrency = (value = 0, currency = "INR") => {
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 0
    }).format(Number(value || 0));
  } catch {
    return `${currency} ${Number(value || 0).toLocaleString("en-IN")}`;
  }
};

const formatDateTime = (value) =>
  new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit"
  });

const formatLabel = (value, fallback = "Pending") => {
  if (!value) return fallback;
  return String(value)
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

export default function OrdersScreen({ navigation }) {
  const [items, setItems] = useState(() => getScreenCache(CACHE_KEY, []));
  const [hasLoaded, setHasLoaded] = useState(() => getScreenCache(CACHE_KEY) !== null);
  const [refreshing, setRefreshing] = useState(false);
  const [submittingId, setSubmittingId] = useState("");

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const { data } = await api.get("/coupons/my/purchased");
      const next = data.coupons || [];
      setScreenCache(CACHE_KEY, next);
      setItems(next);
    } catch {
      // Keep cached items
    } finally {
      setHasLoaded(true);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load(false);
  }, [load]);

  useEffect(
    () =>
      subscribeAppRefresh((reason) => {
        if (reason !== "auth_expired") {
          load(false);
        }
      }),
    [load]
  );

  const copyCode = async (code) => {
    if (!code) {
      Toast.show({ type: "error", text1: "Coupon code is not available yet" });
      return;
    }

    await Clipboard.setStringAsync(code);
    Toast.show({ type: "success", text1: "Coupon code copied" });
  };

  const submitFeedback = async (transactionId, worked) => {
    if (!transactionId) {
      Toast.show({ type: "error", text1: "Transaction not found" });
      return;
    }

    try {
      setSubmittingId(transactionId);
      const endpoint = worked ? "confirm-worked" : "report-not-working";
      const { data } = await api.post(`/payments/${endpoint}/${transactionId}`);
      const nextStatus = data.transaction?.buyerFeedbackStatus || (worked ? "worked" : "not_working");

      setItems((current) => {
        const next = (current || []).map((item) =>
          item.transactionId === transactionId
            ? { ...item, buyerFeedbackStatus: nextStatus, transactionStatus: data.transaction?.transactionStatus || item.transactionStatus }
            : item
        );
        setScreenCache(CACHE_KEY, next);
        return next;
      });

      Toast.show({ type: "success", text1: worked ? "Feedback saved" : "Issue reported" });
    } catch (error) {
      Toast.show({ type: "error", text1: extractError(error) });
    } finally {
      setSubmittingId("");
    }
  };

  return (
    <Screen title="My Orders" subtitle="Purchased coupons and revealed codes." onRefresh={() => load(true)} refreshing={refreshing}>
      {!items.length && hasLoaded ? (
        <EmptyState title="No purchased coupons" description="Purchased coupons will appear here after successful payment and reveal." />
      ) : null}

      {items.map((coupon) => {
        const feedbackStatus = coupon.buyerFeedbackStatus || "pending";
        const isSubmitting = submittingId === coupon.transactionId;

        return (
          <Card key={coupon._id} style={styles.card}>
            <View style={styles.topRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>{coupon.title}</Text>
                <Text style={styles.platform}>{coupon.platformName}</Text>
              </View>
              <View style={styles.priceBadge}>
                <Text style={styles.priceLabel}>Buy Price</Text>
                <Text style={styles.priceValue}>{formatCurrency(coupon.sellingPrice, coupon.currency)}</Text>
              </View>
            </View>

            <View style={styles.metaRow}>
              <View style={styles.statusChip}>
                <Text style={styles.statusChipText}>{formatLabel(coupon.transactionStatus)}</Text>
              </View>
              <View style={styles.amountChip}>
                <Text style={styles.amountChipText}>Purchased {formatDateTime(coupon.purchasedAt)}</Text>
              </View>
            </View>

            <View style={styles.infoPanel}>
              <View style={styles.infoRow}>
                <Ionicons name="calendar-outline" size={sizes.iconXs} color={colors.muted} />
                <Text style={styles.infoText}>Bought on {formatDateTime(coupon.purchasedAt)}</Text>
              </View>
              <View style={styles.infoRow}>
                <Ionicons name="time-outline" size={sizes.iconXs} color={colors.muted} />
                <Text style={styles.infoText}>Expires on {new Date(coupon.expiryDate).toLocaleDateString("en-IN")}</Text>
              </View>
            </View>

            <View style={styles.codePanel}>
              <Text style={styles.codeLabel}>Coupon Code</Text>
              <Text style={styles.codeValue}>{coupon.revealedCouponCode || "Code will be available after reveal."}</Text>
            </View>

            <View style={styles.actionRow}>
              <Pressable style={styles.viewButton} onPress={() => navigation.navigate("CouponDetail", { couponId: coupon._id })}>
                <Text style={styles.viewButtonText}>View Coupon</Text>
              </Pressable>
              <PrimaryButton
                label={coupon.revealedCouponCode ? "Copy Code" : "Code Not Ready"}
                disabled={!coupon.revealedCouponCode}
                onPress={() => copyCode(coupon.revealedCouponCode)}
                style={styles.copyButton}
              />
            </View>

            <View style={[styles.feedbackCard, feedbackStatus === "worked" ? styles.feedbackWorked : feedbackStatus === "not_working" ? styles.feedbackFailed : styles.feedbackPending]}>
              <Text style={styles.feedbackTitle}>Did this offer work for you?</Text>
              <Text style={[styles.feedbackText, feedbackStatus === "worked" ? styles.feedbackTextWorked : feedbackStatus === "not_working" ? styles.feedbackTextFailed : styles.feedbackTextPending]}>
                {feedbackStatus === "pending"
                  ? "Share your result after using this coupon."
                  : feedbackStatus === "worked"
                    ? "You marked this coupon as working."
                    : "You reported this coupon as not working."}
              </Text>

              {feedbackStatus === "pending" ? (
                <View style={styles.feedbackActionRow}>
                  <Pressable style={[styles.feedbackButton, styles.feedbackYesButton]} onPress={() => submitFeedback(coupon.transactionId, true)} disabled={isSubmitting}>
                    <Text style={styles.feedbackYesText}>{isSubmitting ? "Saving..." : "Yes, It Worked!"}</Text>
                  </Pressable>
                  <Pressable style={[styles.feedbackButton, styles.feedbackNoButton]} onPress={() => submitFeedback(coupon.transactionId, false)} disabled={isSubmitting}>
                    <Text style={styles.feedbackNoText}>No, It Didn't</Text>
                  </Pressable>
                </View>
              ) : (
                <View style={[styles.feedbackStatusBadge, feedbackStatus === "worked" ? styles.feedbackStatusWorked : styles.feedbackStatusFailed]}>
                  <Text style={[styles.feedbackStatusText, feedbackStatus === "worked" ? styles.feedbackStatusWorkedText : styles.feedbackStatusFailedText]}>
                    {feedbackStatus === "worked" ? "Marked as working" : "Reported as not working"}
                  </Text>
                </View>
              )}
            </View>
          </Card>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.sm },
  topRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: spacing.sm },
  title: { color: colors.text, fontSize: fontSize.lg, fontWeight: "900" },
  platform: { marginTop: 2, color: colors.muted, fontSize: fontSize.sm, fontWeight: "600" },
  priceBadge: { borderRadius: radius.md, backgroundColor: colors.primarySoft, paddingHorizontal: padding.chipX, paddingVertical: padding.chipY, alignItems: "flex-end" },
  priceLabel: { color: colors.primaryDark, fontSize: fontSize.xxs, fontWeight: "800", textTransform: "uppercase" },
  priceValue: { marginTop: 2, color: colors.primary, fontSize: fontSize.base, fontWeight: "900" },
  metaRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
  statusChip: { borderRadius: radius.pill, backgroundColor: colors.surface, paddingHorizontal: padding.chipX, paddingVertical: padding.chipY - 1 },
  statusChipText: { color: colors.textSecondary, fontSize: fontSize.xs, fontWeight: "800" },
  amountChip: { borderRadius: radius.pill, backgroundColor: colors.infoSoft, paddingHorizontal: padding.chipX, paddingVertical: padding.chipY - 1 },
  amountChipText: { color: colors.infoText, fontSize: fontSize.xs, fontWeight: "800" },
  infoPanel: { borderRadius: radius.md, backgroundColor: colors.surface, padding: layout.cardPaddingCompact, gap: spacing.xs },
  infoRow: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  infoText: { flex: 1, color: colors.muted, fontSize: fontSize.xs, lineHeight: rs(17), fontWeight: "600" },
  codePanel: { borderRadius: radius.md, backgroundColor: colors.primarySoft, padding: layout.cardPaddingCompact },
  codeLabel: { color: colors.primaryDark, fontSize: fontSize.xxs, fontWeight: "800", textTransform: "uppercase", letterSpacing: 0.8 },
  codeValue: { marginTop: 4, color: colors.successText, fontSize: fontSize.base, lineHeight: rs(19), fontWeight: "700" },
  actionRow: { flexDirection: "row", gap: spacing.xs },
  viewButton: { flex: 1, minHeight: buttons.height, borderRadius: buttons.radius, alignItems: "center", justifyContent: "center", backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  viewButtonText: { color: colors.primaryDark, fontSize: buttons.fontSize, fontWeight: "800" },
  copyButton: { flex: 1, minHeight: buttons.height },
  feedbackCard: { borderRadius: radius.lg, borderWidth: 1, padding: layout.cardPaddingCompact, gap: spacing.xs },
  feedbackPending: { borderColor: "#fde68a", backgroundColor: "#fffbeb" },
  feedbackWorked: { borderColor: colors.primaryBorder, backgroundColor: colors.primarySoft },
  feedbackFailed: { borderColor: "#fecdd3", backgroundColor: colors.dangerSoft },
  feedbackTitle: { color: colors.text, fontSize: fontSize.lg, fontWeight: "900" },
  feedbackText: { fontSize: fontSize.sm, lineHeight: rs(18), fontWeight: "600" },
  feedbackTextPending: { color: "#92400e" },
  feedbackTextWorked: { color: colors.successText },
  feedbackTextFailed: { color: "#be123c" },
  feedbackActionRow: { flexDirection: "row", gap: spacing.xs },
  feedbackButton: { flex: 1, minHeight: buttons.heightSm, borderRadius: buttons.radius, alignItems: "center", justifyContent: "center", paddingHorizontal: padding.chipX },
  feedbackYesButton: { backgroundColor: colors.primary },
  feedbackNoButton: { backgroundColor: colors.card, borderWidth: 1, borderColor: "#fda4af" },
  feedbackYesText: { color: colors.inverseText, fontSize: fontSize.sm, fontWeight: "900" },
  feedbackNoText: { color: colors.danger, fontSize: fontSize.sm, fontWeight: "900" },
  feedbackStatusBadge: { alignSelf: "flex-start", borderRadius: radius.pill, paddingHorizontal: padding.chipX, paddingVertical: padding.chipY },
  feedbackStatusWorked: { backgroundColor: colors.primaryTint },
  feedbackStatusFailed: { backgroundColor: "#ffe4e6" },
  feedbackStatusText: { fontSize: fontSize.xs, fontWeight: "900", textTransform: "uppercase" },
  feedbackStatusWorkedText: { color: colors.successText },
  feedbackStatusFailedText: { color: "#be123c" }
});
