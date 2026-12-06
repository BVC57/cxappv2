import { View, Text, StyleSheet, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import { buttons, colors, fontSize, layout, padding, radius, rs, shadows, sizes, spacing } from "../../constants/theme";

const formatCurrency = (value = 0) => {
  try {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(value || 0));
  } catch {
    return `Rs ${Number(value || 0).toLocaleString("en-IN")}`;
  }
};

export default function RewardsSection({ user, wallet }) {
  const navigation = useNavigation();

  return (
    <View style={styles.container}>
      <View style={styles.heroWrapper}>
        <LinearGradient colors={["#064e3b", "#022c22"]} style={styles.heroCard} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
          <View style={styles.heroGlow1} />
          <View style={styles.heroGlow2} />

          <Text style={styles.welcomeText}>REWARDS DASHBOARD</Text>
          <Text style={styles.heroTitle}>
            Earn <Text style={styles.accentYellow}>Coins</Text>. Get <Text style={styles.accentGreen}>Money</Text>.
          </Text>
          <Text style={styles.heroSubtitle}>
            Complete missions, invite friends, and convert your rewards into real wallet balance instantly.
          </Text>

          <View style={styles.heroButtonsRow}>
            <Pressable style={styles.btnPrimary} onPress={() => navigation.navigate("Rewards")}>
              <LinearGradient colors={["#10b981", "#059669"]} style={styles.btnGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                <Ionicons name="gift" size={sizes.iconSm} color={colors.inverseText} style={styles.btnIcon} />
                <Text style={styles.btnPrimaryText} numberOfLines={1} adjustsFontSizeToFit>Open Rewards</Text>
              </LinearGradient>
            </Pressable>

            <Pressable style={styles.btnSecondary} onPress={() => navigation.navigate("Referrals")}>
              <Ionicons name="person-add" size={sizes.iconSm} color={colors.inverseText} style={styles.btnIcon} />
              <Text style={styles.btnSecondaryText} numberOfLines={1} adjustsFontSizeToFit>Invite Friends</Text>
            </Pressable>
          </View>

          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <View style={[styles.statIconWrap, { backgroundColor: "#fef3c7" }]}>
                <Ionicons name="cash" size={sizes.iconMd} color={colors.warning} />
              </View>
              <View style={styles.statContent}>
                <Text style={styles.statLabel}>My Coins</Text>
                <Text style={styles.statValue} numberOfLines={1}>{Number(user?.coinsBalance || 0).toLocaleString("en-IN")}</Text>
              </View>
            </View>

            <View style={styles.statBox}>
              <View style={[styles.statIconWrap, { backgroundColor: "#d1fae5" }]}>
                <Ionicons name="wallet" size={sizes.iconMd} color="#10b981" />
              </View>
              <View style={styles.statContent}>
                <Text style={styles.statLabel}>Wallet</Text>
                <Text style={styles.statValue} numberOfLines={1}>{formatCurrency(wallet?.availableBalance || 0)}</Text>
              </View>
            </View>
          </View>
        </LinearGradient>
      </View>

      <View style={styles.missionsCardWrapper}>
        <LinearGradient colors={["#10b981", "#047857"]} style={styles.missionsCard} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
          <View style={styles.missionGlow} />
          <Ionicons name="trophy" size={rs(44)} color="#fde047" style={styles.missionsIcon} />
          <Text style={styles.missionsCardTitle}>Complete missions,</Text>
          <Text style={styles.missionsCardSubtitle}>Earn more coins!</Text>
          <Pressable style={styles.btnMissionsWhite} onPress={() => navigation.navigate("Rewards")}>
            <Text style={styles.btnMissionsText}>View Missions</Text>
            <Ionicons name="arrow-forward" size={sizes.iconXs} color="#047857" style={{ marginLeft: 4 }} />
          </Pressable>
        </LinearGradient>
      </View>

      <View style={styles.referralCard}>
        <View style={styles.referralHeader}>
          <View style={styles.referralIconWrap}>
            <Ionicons name="people" size={sizes.iconMd} color="#10b981" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.sectionTitle}>Referral Rewards</Text>
            <Text style={styles.sectionSub}>Invite friends and earn coins together</Text>
          </View>
        </View>

        <View style={styles.referralList}>
          <View style={styles.referralListItem}>
            <View style={styles.refListLeft}>
              <View style={styles.refListIcon}>
                <Ionicons name="person-add" size={sizes.iconSm} color="#10b981" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.refListTitle}>Every Referral</Text>
                <Text style={styles.refListSub}>When they verify email</Text>
              </View>
            </View>
            <View style={styles.refCoinBadge}>
              <Text style={styles.refCoinText}>50 Coins</Text>
            </View>
          </View>
          <View style={styles.referralListItem}>
            <View style={styles.refListLeft}>
              <View style={styles.refListIcon}>
                <Ionicons name="cart" size={sizes.iconSm} color="#10b981" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.refListTitle}>First Purchase</Text>
                <Text style={styles.refListSub}>When they buy a coupon</Text>
              </View>
            </View>
            <View style={styles.refCoinBadge}>
              <Text style={styles.refCoinText}>70 Coins</Text>
            </View>
          </View>
        </View>

        <Pressable style={styles.btnInviteFull} onPress={() => navigation.navigate("Referrals")}>
          <LinearGradient colors={["#10b981", "#059669"]} style={styles.btnInviteGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
            <Ionicons name="paper-plane" size={sizes.iconSm} color={colors.inverseText} style={styles.btnIcon} />
            <Text style={styles.btnInviteText}>Invite Friends Now</Text>
          </LinearGradient>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: layout.cardGap
  },
  heroWrapper: {
    ...shadows.card,
    borderRadius: radius.xl
  },
  heroCard: {
    borderRadius: radius.xl,
    padding: layout.cardPadding,
    overflow: "hidden",
    position: "relative"
  },
  heroGlow1: {
    position: "absolute",
    top: -40,
    right: -40,
    width: rs(130),
    height: rs(130),
    borderRadius: rs(65),
    backgroundColor: "rgba(16, 185, 129, 0.2)"
  },
  heroGlow2: {
    position: "absolute",
    bottom: -60,
    left: -20,
    width: rs(170),
    height: rs(170),
    borderRadius: rs(85),
    backgroundColor: "rgba(5, 150, 105, 0.2)"
  },
  welcomeText: {
    color: "#a7f3d0",
    fontSize: fontSize.xxs,
    fontWeight: "800",
    letterSpacing: 1,
    marginBottom: spacing.xxs
  },
  heroTitle: {
    color: colors.inverseText,
    fontSize: fontSize.hero,
    fontWeight: "900",
    lineHeight: rs(30),
    letterSpacing: -0.4
  },
  accentYellow: { color: "#fde047" },
  accentGreen: { color: "#6ee7b7" },
  heroSubtitle: {
    color: "rgba(255,255,255,0.78)",
    fontSize: fontSize.base,
    marginTop: spacing.xs,
    lineHeight: rs(19),
    fontWeight: "500"
  },
  heroButtonsRow: {
    flexDirection: "row",
    gap: spacing.xs,
    marginTop: spacing.md
  },
  btnPrimary: {
    flex: 1,
    borderRadius: buttons.radius,
    overflow: "hidden"
  },
  btnGradient: {
    minHeight: buttons.heightSm,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: padding.chipX
  },
  btnPrimaryText: {
    color: buttons.primaryText,
    fontWeight: "800",
    fontSize: fontSize.sm
  },
  btnSecondary: {
    flex: 1,
    minHeight: buttons.heightSm,
    backgroundColor: "rgba(255,255,255,0.12)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.22)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: padding.chipX,
    borderRadius: buttons.radius
  },
  btnSecondaryText: {
    color: colors.inverseText,
    fontWeight: "800",
    fontSize: fontSize.sm
  },
  btnIcon: {
    marginRight: spacing.xxs + 2
  },
  statsRow: {
    marginTop: spacing.md,
    flexDirection: "row",
    gap: spacing.xs,
    backgroundColor: "rgba(255,255,255,0.1)",
    padding: layout.cardPaddingCompact,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.15)"
  },
  statBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs
  },
  statIconWrap: {
    width: rs(34),
    height: rs(34),
    borderRadius: radius.sm,
    alignItems: "center",
    justifyContent: "center"
  },
  statContent: {
    flex: 1,
    minWidth: 0
  },
  statLabel: {
    fontSize: fontSize.xs,
    fontWeight: "600",
    color: "rgba(255,255,255,0.8)"
  },
  statValue: {
    fontSize: fontSize.lg,
    fontWeight: "900",
    color: colors.inverseText,
    marginTop: 1
  },
  missionsCardWrapper: {
    ...shadows.soft
  },
  missionsCard: {
    borderRadius: radius.xl,
    padding: layout.cardPadding,
    overflow: "hidden",
    position: "relative"
  },
  missionGlow: {
    position: "absolute",
    top: -20,
    right: -20,
    width: rs(86),
    height: rs(86),
    borderRadius: rs(43),
    backgroundColor: "rgba(253, 224, 71, 0.15)"
  },
  missionsIcon: {
    position: "absolute",
    right: 6,
    top: 10,
    opacity: 0.9,
    transform: [{ rotate: "15deg" }]
  },
  missionsCardTitle: {
    color: colors.inverseText,
    fontSize: fontSize.lg,
    fontWeight: "900"
  },
  missionsCardSubtitle: {
    color: "#a7f3d0",
    fontSize: fontSize.sm,
    fontWeight: "700",
    marginTop: 2
  },
  btnMissionsWhite: {
    backgroundColor: colors.card,
    alignSelf: "flex-start",
    paddingHorizontal: padding.chipX + 2,
    paddingVertical: padding.chipY + 1,
    borderRadius: radius.sm,
    marginTop: spacing.sm,
    flexDirection: "row",
    alignItems: "center"
  },
  btnMissionsText: {
    color: "#047857",
    fontSize: fontSize.xs,
    fontWeight: "900"
  },
  referralCard: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    padding: layout.cardPadding,
    ...shadows.soft,
    borderWidth: 1,
    borderColor: colors.borderLight
  },
  referralHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm
  },
  referralIconWrap: {
    width: rs(44),
    height: rs(44),
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.primaryBorder
  },
  sectionTitle: {
    fontSize: fontSize.xl,
    fontWeight: "900",
    color: colors.text
  },
  sectionSub: {
    fontSize: fontSize.sm,
    color: colors.muted,
    marginTop: 2,
    fontWeight: "500"
  },
  referralList: {
    marginTop: spacing.sm,
    gap: spacing.xs
  },
  referralListItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: colors.surface,
    padding: layout.cardPaddingCompact,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.divider,
    gap: spacing.xs
  },
  refListLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm
  },
  refListIcon: {
    width: rs(34),
    height: rs(34),
    borderRadius: radius.sm,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center"
  },
  refListTitle: {
    fontSize: fontSize.base,
    fontWeight: "800",
    color: colors.text
  },
  refListSub: {
    fontSize: fontSize.xs,
    color: colors.muted,
    fontWeight: "500",
    marginTop: 1
  },
  refCoinBadge: {
    backgroundColor: colors.primaryTint,
    paddingHorizontal: padding.chipX,
    paddingVertical: padding.chipY - 1,
    borderRadius: radius.xs
  },
  refCoinText: {
    fontSize: fontSize.xs,
    fontWeight: "900",
    color: colors.primaryDark
  },
  btnInviteFull: {
    marginTop: spacing.sm,
    borderRadius: buttons.radius,
    overflow: "hidden"
  },
  btnInviteGradient: {
    minHeight: buttons.height,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center"
  },
  btnInviteText: {
    color: buttons.primaryText,
    fontWeight: "900",
    fontSize: buttons.fontSize
  }
});
