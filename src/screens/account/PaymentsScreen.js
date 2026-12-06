import { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { api } from "../../api/client";
import { useAuth } from "../../auth/AuthContext";
import { EmptyState, Screen } from "../../components/UI";
import { buttons, colors, fontSize, layout, padding, radius, rs, shadows, sizes, spacing } from "../../constants/theme";
import { subscribeAppRefresh } from "../../utils/refreshEvents";
import { getScreenCache, setScreenCache } from "../../utils/screenCache";

const CACHE_KEY = "account_payments_snapshot";

const paymentToneMap = {
  captured: { label: "Success", icon: "checkmark-circle", accent: colors.primary, bg: colors.primarySoft, text: colors.successText },
  completed: { label: "Completed", icon: "checkmark-done-circle", accent: colors.primary, bg: colors.primarySoft, text: colors.successText },
  authorized: { label: "Authorized", icon: "time", accent: colors.info, bg: colors.infoSoft, text: colors.infoText },
  created: { label: "Pending", icon: "hourglass", accent: colors.warning, bg: colors.warningSoft, text: colors.warningText },
  refunded: { label: "Refunded", icon: "reload-circle", accent: colors.purple, bg: colors.purpleSoft, text: "#6d28d9" },
  cancelled: { label: "Cancelled", icon: "close-circle", accent: colors.dangerLight, bg: colors.dangerSoft, text: colors.dangerText },
  failed: { label: "Failed", icon: "alert-circle", accent: colors.dangerLight, bg: colors.dangerSoft, text: colors.dangerText },
  disputed: { label: "Disputed", icon: "shield", accent: colors.danger, bg: colors.dangerSoft, text: "#be123c" }
};

const formatCurrency = (value = 0, currency = "INR") => {
  try {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 }).format(Number(value || 0));
  } catch {
    return `${currency} ${Number(value || 0).toLocaleString("en-IN")}`;
  }
};

const formatDateTime = (value) =>
  new Date(value).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

const formatLabel = (value, fallback = "Not available") => {
  if (!value) return fallback;
  return String(value).replace(/[_-]+/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());
};

const resolvePaymentTone = (item) => {
  if (item.transactionStatus === "disputed") return paymentToneMap.disputed;
  return paymentToneMap[item.paymentStatus] || paymentToneMap.created;
};

function SummaryTile({ icon, label, value, accent, bg }) {
  return (
    <View style={styles.summaryTile}>
      <View style={[styles.summaryIconWrap, { backgroundColor: bg }]}>
        <Ionicons name={icon} size={sizes.iconMd} color={accent} />
      </View>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={styles.summaryValue}>{value}</Text>
    </View>
  );
}

function MetricCard({ label, value, icon, accent, bg, text }) {
  return (
    <View style={[styles.metricCard, { backgroundColor: bg }]}>
      <View style={styles.metricRow}>
        <Text style={styles.metricLabel}>{label}</Text>
        <Ionicons name={icon} size={sizes.iconSm} color={accent} />
      </View>
      <Text style={[styles.metricValue, { color: text }]}>{value}</Text>
    </View>
  );
}

function ActivityDetail({ label, value, align = "left" }) {
  return (
    <View style={[styles.activityDetail, align === "right" && styles.activityDetailRight]}>
      <Text style={styles.activityDetailLabel}>{label}</Text>
      <Text style={[styles.activityDetailValue, align === "right" && { textAlign: "right" }]} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

export default function PaymentsScreen() {
  const navigation = useNavigation();
  const { user } = useAuth();
  const [snapshot, setSnapshot] = useState(() =>
    getScreenCache(CACHE_KEY, { transactions: [], wallet: { availableBalance: 0, pendingBalance: 0, currency: "INR" } })
  );
  const [refreshing, setRefreshing] = useState(false);

  const loadSnapshot = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const [historyRes, walletRes] = await Promise.all([api.get("/wallet/history"), api.get("/wallet")]);
      const next = {
        transactions: historyRes.data.transactions || [],
        wallet: walletRes.data.wallet || { availableBalance: 0, pendingBalance: 0, currency: "INR" }
      };
      setScreenCache(CACHE_KEY, next);
      setSnapshot(next);
    } catch {
      // Keep cached/default state
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadSnapshot(false);
  }, [loadSnapshot]);

  useEffect(
    () =>
      subscribeAppRefresh((reason) => {
        if (reason !== "auth_expired") {
          loadSnapshot(false);
        }
      }),
    [loadSnapshot]
  );

  const paymentSummary = useMemo(() => {
    const transactions = snapshot?.transactions || [];
    return transactions.reduce(
      (acc, item) => {
        if (item.paymentStatus === "captured") acc.success += 1;
        else if (item.paymentStatus === "failed" || item.paymentStatus === "cancelled") acc.failed += 1;
        else if (item.paymentStatus === "refunded") acc.refunded += 1;
        else acc.pending += 1;
        return acc;
      },
      { success: 0, failed: 0, pending: 0, refunded: 0 }
    );
  }, [snapshot?.transactions]);

  const paymentVolume = useMemo(
    () =>
      (snapshot?.transactions || []).reduce((sum, item) => {
        if (item.paymentStatus === "captured") return sum + Number(item.amount || 0);
        return sum;
      }, 0),
    [snapshot?.transactions]
  );

  return (
    <Screen title="Payments" subtitle="Track success, failed, pending, refunded, and disputed transactions." onRefresh={() => loadSnapshot(true)} refreshing={refreshing}>
      <View style={styles.heroCard}>
        <View style={styles.heroHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroEyebrow}>Wallet Overview</Text>
            <Text style={styles.heroBalance}>{formatCurrency(snapshot.wallet.availableBalance, snapshot.wallet.currency)}</Text>
            <Text style={styles.heroCaption}>Available balance ready for withdrawal</Text>
          </View>
          <View style={styles.heroBadge}>
            <Ionicons name="wallet" size={sizes.iconLg} color={colors.inverseText} />
          </View>
        </View>

        <View style={styles.summaryGrid}>
          <SummaryTile
            icon="cash-outline"
            label="Pending Balance"
            value={formatCurrency(snapshot.wallet.pendingBalance, snapshot.wallet.currency)}
            accent={colors.warning}
            bg="rgba(255,255,255,0.18)"
          />
          <SummaryTile
            icon="checkmark-circle-outline"
            label="Successful Volume"
            value={formatCurrency(paymentVolume, snapshot.wallet.currency)}
            accent="#dcfce7"
            bg="rgba(255,255,255,0.18)"
          />
        </View>
      </View>

      <View style={styles.metricsGrid}>
        <MetricCard label="Success" value={paymentSummary.success} {...paymentToneMap.captured} />
        <MetricCard label="Pending" value={paymentSummary.pending} {...paymentToneMap.created} />
        <MetricCard label="Failed" value={paymentSummary.failed} {...paymentToneMap.failed} />
        <MetricCard label="Refunded" value={paymentSummary.refunded} {...paymentToneMap.refunded} />
      </View>

      <View style={styles.timelineCard}>
        <View style={styles.timelineHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.timelineTitle}>Payment Activity</Text>
            <Text style={styles.timelineSubtitle}>Clean view of every payment result and transaction movement.</Text>
          </View>
          <View style={styles.timelinePill}>
            <Text style={styles.timelinePillText}>{snapshot.transactions.length} total</Text>
          </View>
        </View>

        {snapshot.transactions.length ? (
          snapshot.transactions.map((item) => {
            const buyerId = typeof item.buyerId === "object" ? item.buyerId?._id : item.buyerId;
            const canDispute = String(buyerId) === String(user?._id);
            const tone = resolvePaymentTone(item);

            return (
              <View key={item._id} style={styles.activityCard}>
                <View style={styles.activityTopRow}>
                  <View style={styles.activityTitleWrap}>
                    <View style={[styles.transactionIconWrap, { backgroundColor: tone.bg }]}>
                      <Ionicons name={tone.icon} size={sizes.iconMd} color={tone.accent} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.transactionTitle} numberOfLines={1}>{item.couponId?.title || "Transaction"}</Text>
                      <Text style={styles.activityMetaLine}>{item.couponId?.platformName || "Coupon payment"}</Text>
                    </View>
                  </View>
                  <View style={styles.activityAmountWrap}>
                    <Text style={styles.activityAmount}>{formatCurrency(item.amount, item.currency)}</Text>
                    <Text style={styles.activityDate}>{formatDateTime(item.createdAt)}</Text>
                  </View>
                </View>

                <View style={styles.activityStatusRow}>
                  <View style={[styles.statusChip, { backgroundColor: tone.bg }]}>
                    <Text style={[styles.statusChipText, { color: tone.text }]}>{tone.label}</Text>
                  </View>
                  <View style={styles.secondaryStatusChip}>
                    <Text style={styles.secondaryStatusChipText}>{formatLabel(item.transactionStatus)}</Text>
                  </View>
                  <View style={styles.secondaryStatusChip}>
                    <Text style={styles.secondaryStatusChipText}>{formatLabel(item.escrowStatus)}</Text>
                  </View>
                </View>

                <View style={styles.activityDetailsPanel}>
                  <View style={styles.activityDetailsRow}>
                    <ActivityDetail label="Gateway" value={item.paymentGateway || "Razorpay"} />
                    <ActivityDetail label="Seller Gets" value={formatCurrency(item.sellerAmount, item.currency)} align="right" />
                  </View>
                  <View style={styles.activityDivider} />
                  <View style={styles.activityDetailsRow}>
                    <ActivityDetail label="Payment Status" value={formatLabel(item.paymentStatus)} />
                    <ActivityDetail label="Reference" value={item.gatewayPaymentId || item.gatewayOrderId || "Not available"} align="right" />
                  </View>
                </View>

                {canDispute && ["captured", "authorized"].includes(item.paymentStatus) ? (
                  <Pressable style={styles.disputeButton} onPress={() => navigation.navigate("CreateDispute", { transactionId: item._id })}>
                    <Ionicons name="alert-circle-outline" size={sizes.iconSm} color={buttons.dangerText} />
                    <Text style={styles.disputeButtonText}>Report Payment or Coupon Issue</Text>
                  </Pressable>
                ) : null}
              </View>
            );
          })
        ) : (
          <EmptyState title="No transaction history" description="Successful, failed, pending, and refunded payments will appear here." />
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroCard: { borderRadius: radius.xl, padding: layout.cardPadding, backgroundColor: colors.text, overflow: "hidden" },
  heroHeader: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: spacing.sm },
  heroEyebrow: { color: "#a7f3d0", fontSize: fontSize.xs, fontWeight: "800", textTransform: "uppercase", letterSpacing: 1 },
  heroBalance: { marginTop: spacing.xs, color: colors.inverseText, fontSize: fontSize.hero, fontWeight: "900" },
  heroCaption: { marginTop: 4, color: "#cbd5e1", fontSize: fontSize.sm, lineHeight: rs(18) },
  heroBadge: { width: rs(48), height: rs(48), borderRadius: radius.lg, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
  summaryGrid: { marginTop: spacing.sm, flexDirection: "row", gap: spacing.xs },
  summaryTile: { flex: 1, borderRadius: radius.lg, padding: layout.cardPaddingCompact, backgroundColor: "rgba(255,255,255,0.08)" },
  summaryIconWrap: { width: rs(34), height: rs(34), borderRadius: radius.sm, alignItems: "center", justifyContent: "center" },
  summaryLabel: { marginTop: spacing.xs, color: "#cbd5e1", fontSize: fontSize.xs, fontWeight: "700" },
  summaryValue: { marginTop: 3, color: colors.inverseText, fontSize: fontSize.base, fontWeight: "800" },
  metricsGrid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: spacing.xs },
  metricCard: { width: "48.5%", borderRadius: radius.lg, padding: layout.cardPaddingCompact, borderWidth: 1, borderColor: colors.divider },
  metricRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  metricLabel: { color: colors.textSecondary, fontSize: fontSize.sm, fontWeight: "700" },
  metricValue: { marginTop: spacing.xs, fontSize: fontSize.hero, fontWeight: "900" },
  timelineCard: { borderRadius: radius.xl, padding: layout.cardPadding, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.borderLight },
  timelineHeader: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: spacing.sm },
  timelineTitle: { color: colors.text, fontSize: fontSize.xl, fontWeight: "900" },
  timelineSubtitle: { marginTop: 3, color: colors.muted, fontSize: fontSize.sm, lineHeight: rs(18) },
  timelinePill: { borderRadius: radius.pill, backgroundColor: colors.primarySoft, paddingHorizontal: padding.chipX, paddingVertical: padding.chipY },
  timelinePillText: { color: colors.primaryDark, fontSize: fontSize.xs, fontWeight: "800" },
  activityCard: { marginTop: spacing.sm, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.borderLight, backgroundColor: colors.card, padding: layout.cardPaddingCompact, ...shadows.soft },
  activityTopRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: spacing.sm },
  activityTitleWrap: { flex: 1, flexDirection: "row", alignItems: "center", gap: spacing.xs },
  activityAmountWrap: { alignItems: "flex-end", maxWidth: "38%" },
  activityAmount: { color: colors.text, fontSize: fontSize.lg, fontWeight: "900", textAlign: "right" },
  activityDate: { marginTop: 2, color: colors.muted, fontSize: fontSize.xxs, textAlign: "right" },
  activityMetaLine: { marginTop: 2, color: colors.muted, fontSize: fontSize.xs },
  activityStatusRow: { marginTop: spacing.xs, flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
  transactionIconWrap: { width: rs(38), height: rs(38), borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  transactionTitle: { color: colors.text, fontSize: fontSize.base, fontWeight: "900" },
  statusChip: { borderRadius: radius.pill, paddingHorizontal: padding.chipX, paddingVertical: padding.chipY - 1 },
  statusChipText: { fontSize: fontSize.xs, fontWeight: "800" },
  secondaryStatusChip: { borderRadius: radius.pill, backgroundColor: colors.surface, paddingHorizontal: padding.chipX, paddingVertical: padding.chipY - 1 },
  secondaryStatusChipText: { color: colors.textSecondary, fontSize: fontSize.xs, fontWeight: "700" },
  activityDetailsPanel: { marginTop: spacing.xs, borderRadius: radius.md, backgroundColor: colors.surfaceSoft, padding: layout.cardPaddingCompact },
  activityDetailsRow: { flexDirection: "row", gap: spacing.sm },
  activityDetail: { flex: 1 },
  activityDetailRight: { alignItems: "flex-end" },
  activityDetailLabel: { color: colors.placeholder, fontSize: fontSize.xxs, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.7 },
  activityDetailValue: { marginTop: 3, color: colors.text, fontSize: fontSize.sm, fontWeight: "800" },
  activityDivider: { height: 1, backgroundColor: colors.borderLight, marginVertical: spacing.xs },
  disputeButton: { marginTop: spacing.sm, minHeight: buttons.heightSm, borderRadius: buttons.radius, backgroundColor: buttons.dangerBg, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.xs },
  disputeButtonText: { color: buttons.dangerText, fontSize: fontSize.sm, fontWeight: "800" }
});
