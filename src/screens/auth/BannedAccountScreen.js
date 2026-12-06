import { Linking, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../auth/AuthContext";
import { PrimaryButton, Screen } from "../../components/UI";
import { colors, fontSize, layout, radius, rs, sizes, spacing } from "../../constants/theme";

export default function BannedAccountScreen() {
  const { signOut, user } = useAuth();

  return (
    <Screen title="Account Banned" subtitle="Your account access is currently restricted by platform review." showHeader={false}>
      <View style={styles.heroCard}>
        <View style={styles.iconWrap}>
          <Ionicons name="ban-outline" size={sizes.iconXl} color={colors.inverseText} />
        </View>
        <Text style={styles.heroTitle}>Your account is banned</Text>
        <Text style={styles.heroText}>
          This account cannot use CouponX features right now. When trust score falls below 40, the account is banned and buying, selling, payments, withdrawals, and other activity are disabled until admin or staff reviews the case.
        </Text>
        <View style={styles.statusPill}>
          <Text style={styles.statusPillText}>{user?.email || "Account under review"}</Text>
        </View>
      </View>

      <View style={styles.infoCard}>
        <Text style={styles.sectionTitle}>What this means</Text>
        {[
          "You cannot continue normal app activity while the ban is active.",
          "The restriction happens automatically when trust score falls below 40 or after serious policy violations.",
          "Only admin or support staff can review and recover the account if eligible."
        ].map((item) => (
          <View key={item} style={styles.infoRow}>
            <Ionicons name="alert-circle-outline" size={sizes.iconSm} color={colors.dangerLight} />
            <Text style={styles.infoText}>{item}</Text>
          </View>
        ))}
      </View>

      <View style={styles.actionCard}>
        <Text style={styles.sectionTitle}>Contact admin or staff</Text>
        <Text style={styles.sectionCopy}>
          If you believe this action was incorrect, contact admin or support and include your registered email, account issue summary, and any related transaction details.
        </Text>
        <PrimaryButton label="Email Admin" onPress={() => Linking.openURL("mailto:admin@couponx.com")} />
        <PrimaryButton
          label="Contact Support"
          onPress={() => Linking.openURL("mailto:support@couponx.com")}
          style={{ backgroundColor: "#be123c" }}
        />
        <PrimaryButton label="Logout" onPress={signOut} style={{ backgroundColor: colors.text }} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    borderRadius: radius.xxl,
    padding: layout.cardPadding,
    backgroundColor: "#7f1d1d",
    alignItems: "center"
  },
  iconWrap: {
    width: rs(60),
    height: rs(60),
    borderRadius: radius.xl,
    backgroundColor: "rgba(255,255,255,0.16)",
    alignItems: "center",
    justifyContent: "center"
  },
  heroTitle: {
    marginTop: spacing.sm,
    color: colors.inverseText,
    fontSize: fontSize.hero,
    fontWeight: "900",
    textAlign: "center"
  },
  heroText: {
    marginTop: spacing.xs,
    color: "#fecaca",
    fontSize: fontSize.base,
    lineHeight: rs(20),
    fontWeight: "600",
    textAlign: "center"
  },
  statusPill: {
    marginTop: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: "rgba(255,255,255,0.12)",
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs
  },
  statusPillText: {
    color: colors.inverseText,
    fontSize: fontSize.xs,
    fontWeight: "800"
  },
  infoCard: {
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: "#fee2e2",
    backgroundColor: "#fff7f7",
    padding: layout.cardPadding,
    gap: spacing.xs
  },
  actionCard: {
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderNeutral,
    backgroundColor: colors.card,
    padding: layout.cardPadding,
    gap: spacing.xs
  },
  sectionTitle: {
    color: colors.text,
    fontSize: fontSize.xl,
    fontWeight: "900"
  },
  sectionCopy: {
    color: colors.muted,
    fontSize: fontSize.base,
    lineHeight: rs(20),
    fontWeight: "600"
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.xs
  },
  infoText: {
    flex: 1,
    color: colors.textSecondary,
    fontSize: fontSize.base,
    lineHeight: rs(20),
    fontWeight: "600"
  }
});
