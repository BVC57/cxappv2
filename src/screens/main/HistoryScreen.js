import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { Screen } from "../../components/UI";
import { colors, fontSize, layout, radius, rs, shadows, sizes, spacing } from "../../constants/theme";

const historyLinks = [
  { label: "My Orders", description: "Track purchased coupon orders and status.", icon: "bag-handle-outline", screen: "Orders" },
  { label: "Listed Coupons", description: "See all coupons you have listed for sale.", icon: "pricetags-outline", screen: "ListedCoupons" },
  { label: "Payments", description: "Review transactions, earnings, and wallet flow.", icon: "card-outline", screen: "Payments" },
  { label: "Withdraw", description: "Check payout history and request withdrawals.", icon: "wallet-outline", screen: "Withdraw" },
  { label: "Disputes", description: "Manage coupon and payment related disputes.", icon: "shield-checkmark-outline", screen: "Disputes" },
  { label: "Trust Score", description: "Review your trust level, score changes, and account standing.", icon: "ribbon-outline", screen: "TrustScore" }
];

export default function HistoryScreen() {
  const navigation = useNavigation();

  return (
    <Screen isTab>
      <View style={styles.hero}>
        <Text style={styles.eyebrow}>Account History</Text>
        <Text style={styles.title}>Orders, payouts, and activity in one place.</Text>
        <Text style={styles.subtitle}>Use history to review purchases, listed coupons, payments, disputes, trust score, and withdrawal flow.</Text>
      </View>

      <View style={styles.listWrap}>
        {historyLinks.map((item) => (
          <Pressable key={item.label} style={styles.card} onPress={() => navigation.navigate(item.screen)}>
            <View style={styles.iconWrap}>
              <Ionicons name={item.icon} size={sizes.iconMd} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>{item.label}</Text>
              <Text style={styles.cardText}>{item.description}</Text>
            </View>
            <Ionicons name="chevron-forward" size={sizes.iconMd} color={colors.text} />
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    padding: layout.cardPadding,
    borderRadius: radius.xl,
    backgroundColor: colors.surfaceSoft,
    borderWidth: 1,
    borderColor: colors.border
  },
  eyebrow: {
    color: colors.primary,
    fontSize: fontSize.xs,
    fontWeight: "900",
    textTransform: "uppercase",
    letterSpacing: 1.2
  },
  title: {
    marginTop: spacing.xs,
    color: colors.text,
    fontSize: fontSize.heading,
    lineHeight: rs(28),
    fontWeight: "900"
  },
  subtitle: {
    marginTop: spacing.xs,
    color: colors.muted,
    fontSize: fontSize.base,
    lineHeight: rs(20)
  },
  listWrap: {
    gap: layout.cardGap
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: layout.cardPadding,
    borderRadius: radius.xl,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.borderLight,
    ...shadows.soft
  },
  iconWrap: {
    width: rs(44),
    height: rs(44),
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center"
  },
  cardTitle: {
    color: colors.text,
    fontSize: fontSize.lg,
    fontWeight: "800"
  },
  cardText: {
    marginTop: 3,
    color: colors.muted,
    fontSize: fontSize.sm,
    lineHeight: rs(18)
  }
});
