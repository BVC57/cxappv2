import { useEffect, useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../api/client";
import { useAuth } from "../../auth/AuthContext";
import { Card, EmptyState, Screen } from "../../components/UI";
import { colors, fontSize, layout, padding, radius, rs, sizes, spacing } from "../../constants/theme";
import { getScreenCache, setScreenCache } from "../../utils/screenCache";

const CACHE_KEY = "account_trust_score";

const formatDateTime = (value) =>
  new Date(value).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

const formatLabel = (value, fallback = "Unknown") => {
  if (!value) return fallback;
  return String(value).replace(/[_-]+/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());
};

function StatCard({ label, value, icon, accent, bg }) {
  return (
    <View style={[styles.statCard, { backgroundColor: bg }]}>
      <View style={styles.statTopRow}>
        <Text style={styles.statLabel} numberOfLines={1}>{label}</Text>
        <Ionicons name={icon} size={sizes.iconSm} color={accent} />
      </View>
      <Text style={[styles.statValue, { color: accent }]}>{value}</Text>
    </View>
  );
}

export default function TrustScoreScreen() {
  const { user } = useAuth();
  const [snapshot, setSnapshot] = useState(() =>
    getScreenCache(CACHE_KEY, {
      trustScore: user?.trustScore ?? 100,
      accountStatus: user?.accountStatus || "active",
      history: []
    })
  );

  useEffect(() => {
    api
      .get("/users/trust-score")
      .then(({ data }) => {
        setScreenCache(CACHE_KEY, data);
        setSnapshot(data);
      })
      .catch(() => {});
  }, []);

  const summary = useMemo(() => {
    const history = snapshot?.history || [];
    const totalDecrease = history.reduce((sum, item) => sum + Math.abs(Number(item.change || 0)), 0);
    const lastChange = history[0];
    return { totalDecrease, lastChange };
  }, [snapshot?.history]);

  const trustScore = Number(snapshot.trustScore || 0);
  const tone =
    trustScore >= 80
      ? { label: "Healthy", accent: colors.primary, bg: colors.primarySoft, text: colors.successText }
      : trustScore >= 40
        ? { label: "Warning", accent: colors.warning, bg: colors.warningSoft, text: colors.warningText }
        : { label: "Critical", accent: colors.dangerLight, bg: colors.dangerSoft, text: colors.dangerText };

  return (
    <Screen
      title="Trust Score"
      subtitle="See your current trust status, why score changes happened, and know that accounts are banned when trust score falls below 40."
    >
      <View style={[styles.heroCard, { backgroundColor: tone.bg }]}>
        <View style={styles.heroRow}>
          <View style={styles.heroScoreWrap}>
            <Text style={[styles.heroScore, { color: tone.accent }]}>{trustScore}</Text>
            <Text style={[styles.heroStatus, { color: tone.text }]}>Status: {formatLabel(snapshot.accountStatus)}</Text>
          </View>
          <View style={[styles.heroIconWrap, { backgroundColor: colors.card }]}>
            <Ionicons name="shield-checkmark-outline" size={sizes.iconLg} color={tone.accent} />
          </View>
        </View>
        <View style={styles.heroBadge}>
          <Text style={[styles.heroBadgeText, { color: tone.text }]}>{tone.label} trust level</Text>
        </View>
        <Text style={styles.heroCopy}>
          Trust score decreases when platform review finds risk signals such as expired uploads, duplicate coupons, manipulated screenshots, or repeated AI mismatches. If your trust score falls below 40, your account is banned.
        </Text>
      </View>

      <View style={styles.statsGrid}>
        <StatCard label="Current" value={trustScore} icon="speedometer-outline" accent={tone.accent} bg={colors.card} />
        <StatCard label="Decrease" value={`-${summary.totalDecrease}`} icon="trending-down-outline" accent={colors.dangerLight} bg={colors.card} />
        <StatCard label="Last" value={summary.lastChange ? String(summary.lastChange.change) : "0"} icon="time-outline" accent={colors.info} bg={colors.card} />
      </View>

      <Card style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>How Trust Score Works</Text>
        <View style={styles.ruleList}>
          {[
            "Valid coupon uploads and safe marketplace behavior protect your score.",
            "Expired uploads, duplicate coupons, AI mismatches, and manipulated screenshots can reduce your score.",
            "When score falls below 80, account status can move to warning.",
            "When score falls below 40, the account is banned until admin review."
          ].map((item) => (
            <View key={item} style={styles.ruleRow}>
              <Ionicons name="information-circle-outline" size={sizes.iconSm} color={colors.primary} />
              <Text style={styles.ruleText}>{item}</Text>
            </View>
          ))}
        </View>
      </Card>

      <Card style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Score Change History</Text>
        {snapshot.history?.length ? (
          snapshot.history.map((item) => {
            const decrease = Number(item.change || 0);
            return (
              <View key={item._id} style={styles.historyCard}>
                <View style={styles.historyTopRow}>
                  <View style={styles.historyTitleWrap}>
                    <View style={styles.historyIconWrap}>
                      <Ionicons name="alert-circle-outline" size={sizes.iconMd} color={colors.dangerLight} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.historyReason}>{item.reason || "Trust update"}</Text>
                      <Text style={styles.historyDate}>{formatDateTime(item.createdAt)}</Text>
                    </View>
                  </View>
                  <View style={styles.deltaBadge}>
                    <Text style={styles.deltaBadgeText}>{decrease > 0 ? `+${decrease}` : `${decrease}`}</Text>
                  </View>
                </View>

                <View style={styles.historyDetails}>
                  <View style={styles.historyMetric}>
                    <Text style={styles.historyMetricLabel}>Previous</Text>
                    <Text style={styles.historyMetricValue}>{item.oldScore}</Text>
                  </View>
                  <View style={styles.historyMetric}>
                    <Text style={styles.historyMetricLabel}>New</Text>
                    <Text style={styles.historyMetricValue}>{item.newScore}</Text>
                  </View>
                  <View style={styles.historyMetric}>
                    <Text style={styles.historyMetricLabel}>Changed</Text>
                    <Text style={[styles.historyMetricValue, { color: colors.dangerLight }]}>{decrease}</Text>
                  </View>
                </View>
              </View>
            );
          })
        ) : (
          <EmptyState title="No trust changes yet" description="When your trust score changes, the reason, amount, and recorded time will appear here." />
        )}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroCard: { borderRadius: radius.xl, padding: layout.cardPadding },
  heroRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  heroScoreWrap: { flex: 1 },
  heroScore: { fontSize: rs(34), fontWeight: "900" },
  heroStatus: { marginTop: 4, fontSize: fontSize.base, fontWeight: "800" },
  heroIconWrap: { width: rs(52), height: rs(52), borderRadius: radius.lg, alignItems: "center", justifyContent: "center" },
  heroBadge: { alignSelf: "flex-start", marginTop: spacing.xs, borderRadius: radius.pill, backgroundColor: "rgba(255,255,255,0.72)", paddingHorizontal: padding.chipX, paddingVertical: padding.chipY - 1 },
  heroBadgeText: { fontSize: fontSize.xs, fontWeight: "900" },
  heroCopy: { marginTop: spacing.xs, color: colors.textSecondary, fontSize: fontSize.sm, lineHeight: rs(19), fontWeight: "600" },
  statsGrid: { flexDirection: "row", gap: spacing.xs },
  statCard: { flex: 1, minWidth: 0, borderRadius: radius.lg, padding: layout.cardPaddingCompact, borderWidth: 1, borderColor: colors.borderNeutral },
  statTopRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 4 },
  statLabel: { color: colors.muted, fontSize: fontSize.xs, fontWeight: "700", flex: 1 },
  statValue: { marginTop: spacing.xs, fontSize: fontSize.title, fontWeight: "900" },
  sectionCard: { gap: spacing.xs },
  sectionTitle: { color: colors.text, fontSize: fontSize.xl, fontWeight: "900" },
  ruleList: { gap: spacing.xs },
  ruleRow: { flexDirection: "row", alignItems: "flex-start", gap: spacing.xs },
  ruleText: { flex: 1, color: colors.textSecondary, fontSize: fontSize.sm, lineHeight: rs(19), fontWeight: "600" },
  historyCard: { borderRadius: radius.lg, borderWidth: 1, borderColor: colors.borderNeutral, backgroundColor: colors.surface, padding: layout.cardPaddingCompact, marginTop: spacing.xs },
  historyTopRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: spacing.xs },
  historyTitleWrap: { flex: 1, flexDirection: "row", alignItems: "center", gap: spacing.xs },
  historyIconWrap: { width: rs(36), height: rs(36), borderRadius: radius.md, backgroundColor: colors.dangerSoft, alignItems: "center", justifyContent: "center" },
  historyReason: { color: colors.text, fontSize: fontSize.base, lineHeight: rs(19), fontWeight: "800" },
  historyDate: { marginTop: 2, color: colors.muted, fontSize: fontSize.xs, fontWeight: "600" },
  deltaBadge: { borderRadius: radius.pill, backgroundColor: colors.dangerSoft, paddingHorizontal: padding.chipX, paddingVertical: padding.chipY - 1 },
  deltaBadgeText: { color: colors.dangerText, fontSize: fontSize.xs, fontWeight: "900" },
  historyDetails: { marginTop: spacing.xs, flexDirection: "row", gap: spacing.xs },
  historyMetric: { flex: 1, borderRadius: radius.md, backgroundColor: colors.card, padding: spacing.xs },
  historyMetricLabel: { color: colors.placeholder, fontSize: fontSize.xxs, fontWeight: "800", textTransform: "uppercase", letterSpacing: 0.6 },
  historyMetricValue: { marginTop: 3, color: colors.text, fontSize: fontSize.base, fontWeight: "900" }
});
