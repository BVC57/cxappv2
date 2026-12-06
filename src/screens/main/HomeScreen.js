import { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../api/client";
import MainAppHeader from "../../components/MainAppHeader";
import RewardsSection from "../../components/home/RewardsSection";
import { useAuth } from "../../auth/AuthContext";
import { buttons, colors, fontSize, layout, padding, radius, rs, shadows, sizes, spacing } from "../../constants/theme";
import { marketingContent } from "../../constants/marketingContent";
import { subscribeAppRefresh } from "../../utils/refreshEvents";
import { getScreenCache, setScreenCache } from "../../utils/screenCache";

const CACHE_KEY = "home_dashboard";

const quickActions = [
  { key: "sell", label: "SellCoupon", icon: "pricetag", colors: ["#ecfdf3", "#16a34a"], action: "SellTab" },
  { key: "orders", label: "Orders", icon: "bag-handle", colors: ["#fff7ed", "#f59e0b"], action: "Orders" },
  { key: "reports", label: "Payments", icon: "stats-chart", colors: ["#eff6ff", "#3b82f6"], action: "Payments" },
  { key: "disputes", label: "Disputes", icon: "shield-checkmark", colors: ["#fff1f2", "#ef4444"], action: "Disputes" },
  { key: "withdraw", label: "Withdrawal", icon: "wallet", colors: ["#f5f3ff", "#8b5cf6"], action: "Withdraw" },
  { key: "rewards", label: "Rewards", icon: "gift", colors: ["#ecfdf3", "#16a34a"], action: "Rewards" },
  { key: "more", label: "More", icon: "ellipsis-horizontal", colors: ["#f8fafc", "#64748b"], action: "SupportMenu" }
];

const periodOptions = [
  { key: "week", label: "This Week" },
  { key: "month", label: "This Month" }
];

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";
  return "Good Evening";
};

const formatCurrency = (value = 0, currency = "INR") => {
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 0
    }).format(Number(value || 0));
  } catch {
    return `Rs ${Number(value || 0).toLocaleString("en-IN")}`;
  }
};

const formatCompactNumber = (value = 0) => Number(value || 0).toLocaleString("en-IN");

const getCouponSegments = (coupons = []) => {
  const buckets = [
    { label: "Active", color: colors.primary, value: coupons.filter((item) => item.status === "available").length },
    { label: "Expired", color: colors.warning, value: coupons.filter((item) => item.status === "expired").length },
    { label: "Draft", color: colors.info, value: coupons.filter((item) => item.aiVerificationStatus && item.aiVerificationStatus !== "matched").length },
    { label: "Inactive", color: colors.placeholder, value: coupons.filter((item) => ["removed", "sold"].includes(item.status)).length }
  ];

  const total = buckets.reduce((sum, item) => sum + item.value, 0) || 1;
  return buckets.map((item) => ({
    ...item,
    percent: Math.round((item.value / total) * 100)
  }));
};

export default function HomeScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const cached = getScreenCache(CACHE_KEY, {});
  const [refreshing, setRefreshing] = useState(false);
  const [period, setPeriod] = useState("week");
  const [coupons, setCoupons] = useState(cached.coupons || []);
  const [orders, setOrders] = useState(cached.orders || []);
  const [listedCoupons, setListedCoupons] = useState(cached.listedCoupons || []);
  const [wallet, setWallet] = useState(cached.wallet || null);

  const loadDashboard = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    }

    try {
      const [couponRes, orderRes, listedRes, walletRes] = await Promise.all([
        api.get("/coupons"),
        api.get("/coupons/my/purchased"),
        api.get("/coupons/my/listed"),
        api.get("/wallet")
      ]);

      const nextData = {
        coupons: couponRes.data.coupons || [],
        orders: orderRes.data.coupons || [],
        listedCoupons: listedRes.data.coupons || [],
        wallet: walletRes.data.wallet || null
      };

      setScreenCache(CACHE_KEY, nextData);
      setCoupons(nextData.coupons);
      setOrders(nextData.orders);
      setListedCoupons(nextData.listedCoupons);
      setWallet(nextData.wallet);
    } catch {
      // Keep cached/previous state on silent error
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadDashboard(false);
    }, [loadDashboard])
  );

  useEffect(
    () =>
      subscribeAppRefresh((reason) => {
        if (reason !== "auth_expired") {
          loadDashboard(false);
        }
      }),
    [loadDashboard]
  );

  const statCards = useMemo(
    () => [
      {
        label: "Total Coupons",
        value: formatCompactNumber(coupons.length),
        delta: "+12.5%",
        icon: "pricetag",
        tint: [colors.primarySoft, colors.primary]
      },
      {
        label: "Total Orders",
        value: formatCompactNumber(orders.length),
        delta: "+8.7%",
        icon: "bag-handle",
        tint: [colors.infoSoft, colors.info]
      },
      {
        label: "Revenue",
        value: formatCurrency(user?.totalSales || wallet?.availableBalance || 0, user?.currency || wallet?.currency || "INR"),
        delta: "+14.3%",
        icon: "cash",
        tint: [colors.warningSoft, colors.warning]
      },
      {
        label: "Trust Score",
        value: formatCompactNumber(user?.trustScore || 0),
        delta: "+9.3%",
        icon: "people",
        tint: [colors.purpleSoft, colors.purple]
      }
    ],
    [coupons.length, orders.length, user?.currency, user?.totalSales, user?.trustScore, wallet?.availableBalance, wallet?.currency]
  );

  const couponSegments = useMemo(() => getCouponSegments(listedCoupons), [listedCoupons]);
  const promoCoupons = useMemo(() => coupons.slice(0, 4), [coupons]);
  const recentOrders = useMemo(() => orders.slice(0, 5), [orders]);

  return (
    <View style={styles.page}>
      <View style={styles.pageGlowTopLeft} />
      <View style={styles.pageGlowTopRight} />
      <View style={styles.pageGlowMiddle} />
      <View style={styles.pageGlowBottom} />

      <MainAppHeader />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingLeft: Math.max(insets.left, layout.screenPaddingX),
            paddingRight: Math.max(insets.right, layout.screenPaddingX),
            paddingTop: layout.screenGapTop,
            paddingBottom: layout.screenGapBottom
          }
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadDashboard(true)} colors={[colors.primary]} tintColor={colors.primary} />}
      >
        <View style={styles.heroRow}>
          <View style={styles.heroGlowLeft} />
          <View style={styles.heroGlowRight} />
          <View style={styles.heroGlowCenter} />
          <View style={styles.heroTopFade} />
          <View style={styles.heroContent}>
            <View style={styles.heroBadge}>
              <Ionicons name="flame" size={sizes.iconXs} color="#f97316" />
              <Text style={styles.heroBadgeText}>{"India's 1st Coupon Buy & Sell Application"}</Text>
            </View>
            <Text style={styles.greeting}>
              {getGreeting()}, {user?.name || "CouponX User"}
            </Text>
            <Text style={styles.greetingName}>
              Trusted by Thousands,{"\n"}
              People for Real <Text style={styles.greetingAccent}>Savings</Text>
            </Text>
            <View style={styles.helperRow}>
              {marketingContent.trustBadges.slice(0, 2).map((badge) => (
                <View key={badge} style={styles.helperPill}>
                  <Text style={styles.helperPillText}>{badge}</Text>
                </View>
              ))}
            </View>
            <Text style={styles.heroMessage}>{marketingContent.heroSubheading}</Text>
          </View>

          <View style={styles.heroArt}>
            <View style={styles.heroDisc} />
            <View style={styles.heroTagBase} />
            <View style={styles.heroCoinOne} />
            <View style={styles.heroCoinTwo} />
            <View style={[styles.heroTicketCard, styles.heroTicketGreen]}>
              <Text style={styles.heroTicketText}>COUPON</Text>
            </View>
            <View style={[styles.heroTicketCard, styles.heroTicketYellow]}>
              <Text style={styles.heroTicketText}>BUY</Text>
            </View>
            <View style={[styles.heroTicketCard, styles.heroTicketPurple]}>
              <Text style={styles.heroTicketText}>SELL</Text>
            </View>

            <View style={styles.heroWalletWrap}>
              <View style={styles.heroWalletMain} />
              <View style={styles.heroWalletPocket} />
              <View style={styles.heroWalletStripe} />
            </View>

            <View style={styles.heroCouponChip}>
              <Text style={styles.heroCouponChipText}>COUPON</Text>
            </View>
          </View>
        </View>

        <View style={styles.statsGrid}>
          {statCards.map((item) => (
            <View key={item.label} style={styles.statCard}>
              <View style={[styles.statIconWrap, { backgroundColor: item.tint[0] }]}>
                <Ionicons name={item.icon} size={sizes.iconMd} color={item.tint[1]} />
              </View>
              <Text style={styles.statLabel} numberOfLines={1}>{item.label}</Text>
              <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>{item.value}</Text>
              <Text style={styles.statDelta}>+ {item.delta}</Text>
            </View>
          ))}
        </View>

        <View style={styles.actionsCard}>
          {quickActions.map((item) => (
            <Pressable key={item.key} style={styles.actionItem} onPress={() => navigation.navigate(item.action)}>
              <View style={[styles.actionIconWrap, { backgroundColor: item.colors[0] }]}>
                <Ionicons name={item.icon} size={sizes.iconLg} color={item.colors[1]} />
              </View>
              <Text style={styles.actionText} numberOfLines={1}>{item.label}</Text>
            </Pressable>
          ))}
        </View>

        <RewardsSection user={user} wallet={wallet} />

        <View style={styles.performanceCard}>
          <View style={styles.performanceHeader}>
            <View>
              <Text style={styles.sectionTitle}>Performance Overview</Text>
              <Text style={styles.performanceRevenueLabel}>Total Revenue</Text>
              <View style={styles.revenueRow}>
                <Text style={styles.revenueValue}>{formatCurrency(user?.totalSales || 0, user?.currency || "INR")}</Text>
                <View style={styles.deltaPill}>
                  <Text style={styles.deltaPillText}>+14.3%</Text>
                </View>
              </View>
              <Text style={styles.revenueSubtext}>vs last {period === "week" ? "week" : "month"}</Text>
            </View>

            <View style={styles.filterRow}>
              {periodOptions.map((item) => (
                <Pressable key={item.key} onPress={() => setPeriod(item.key)} style={[styles.filterChip, period === item.key && styles.filterChipActive]}>
                  <Text style={[styles.filterChipText, period === item.key && styles.filterChipTextActive]}>{item.label}</Text>
                  {period === item.key ? <Ionicons name="chevron-down" size={sizes.iconXs} color={colors.text} /> : null}
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.performanceBody}>
            <View style={styles.mixCard}>
              <View style={styles.mixRing}>
                <Text style={styles.mixRingTitle}>Total</Text>
                <Text style={styles.mixRingTitle}>Coupons</Text>
                <Text style={styles.mixRingValue}>{formatCompactNumber(listedCoupons.length)}</Text>
              </View>
              <View style={styles.mixLegend}>
                {couponSegments.map((item) => (
                  <View key={item.label} style={styles.mixLegendRow}>
                    <View style={styles.mixLegendLabelWrap}>
                      <View style={[styles.mixLegendDot, { backgroundColor: item.color }]} />
                      <Text style={styles.mixLegendLabel}>{item.label}</Text>
                    </View>
                    <Text style={styles.mixLegendValue}>
                      {formatCompactNumber(item.value)} ({item.percent}%)
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          </View>
        </View>

        <View style={styles.promoBanner}>
          <View style={styles.promoContent}>
            <Text style={styles.promoTitle}>{marketingContent.sellerHeadline}</Text>
            <Text style={styles.promoBody}>{marketingContent.sellerDescription}</Text>
            <Pressable style={styles.promoButton} onPress={() => navigation.navigate("SellTab")}>
              <Text style={styles.promoButtonText}>Sell Coupon</Text>
              <Ionicons name="arrow-forward" size={sizes.iconSm} color={colors.primary} />
            </Pressable>
          </View>
          <View style={styles.promoArt}>
            <View style={styles.promoGift}>
              <Ionicons name="gift" size={rs(48)} color={colors.inverseText} />
            </View>
          </View>
        </View>

        <View style={styles.bottomGrid}>
          <View style={styles.listCard}>
            <View style={styles.listHeader}>
              <Text style={styles.sectionTitle}>Recent Orders</Text>
              <Pressable onPress={() => navigation.navigate("Orders")}>
                <Text style={styles.viewMoreText}>View All</Text>
              </Pressable>
            </View>
            {recentOrders.length ? (
              recentOrders.map((item) => (
                <Pressable key={item._id} style={styles.orderRow} onPress={() => navigation.navigate("Orders")}>
                  <View style={styles.orderAvatar}>
                    <Ionicons name="person" size={sizes.iconMd} color={colors.text} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.orderName} numberOfLines={1}>{item.title || item.platformName}</Text>
                    <Text style={styles.orderSub} numberOfLines={1}>{item.platformName || "Coupon order"}</Text>
                  </View>
                  <View style={{ alignItems: "flex-end" }}>
                    <Text style={styles.orderAmount}>{formatCurrency(item.sellingPrice || item.couponAmount || 0, item.currency || "INR")}</Text>
                    <View style={[styles.orderStatus, { backgroundColor: item.revealedCouponCode ? colors.primarySoft : colors.infoSoft }]}>
                      <Text style={[styles.orderStatusText, { color: item.revealedCouponCode ? colors.primary : colors.info }]}>
                        {item.revealedCouponCode ? "Completed" : "Processing"}
                      </Text>
                    </View>
                  </View>
                </Pressable>
              ))
            ) : (
              <Text style={styles.emptyText}>No orders yet. Buy your first coupon from the marketplace.</Text>
            )}
            <Pressable style={styles.footerLinkButton} onPress={() => navigation.navigate("Orders")}>
              <Text style={styles.footerLinkText}>View All Orders</Text>
              <Ionicons name="arrow-forward" size={sizes.iconSm} color={colors.primary} />
            </Pressable>
          </View>

          <View style={styles.listCard}>
            <View style={styles.listHeader}>
              <Text style={styles.sectionTitle}>Top Coupons</Text>
              <Pressable onPress={() => navigation.navigate("MarketplaceTab")}>
                <Text style={styles.viewMoreText}>View All</Text>
              </Pressable>
            </View>
            {promoCoupons.length ? (
              promoCoupons.map((item) => (
                <Pressable key={item._id} style={styles.couponRow} onPress={() => navigation.navigate("CouponDetail", { couponId: item._id })}>
                  <View style={styles.couponIcon}>
                    <Ionicons name="pricetag" size={sizes.iconMd} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.orderName} numberOfLines={1}>{item.title}</Text>
                    <Text style={styles.orderSub} numberOfLines={1}>Code: {item.platformName}</Text>
                  </View>
                  <View style={{ alignItems: "flex-end" }}>
                    <Text style={styles.couponCount}>{formatCompactNumber(item.views || 0)}</Text>
                    <Text style={styles.orderSub}>Viewed</Text>
                  </View>
                </Pressable>
              ))
            ) : (
              <Text style={styles.emptyText}>No coupons available right now.</Text>
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: colors.bg
  },
  pageGlowTopLeft: {
    position: "absolute",
    top: -40,
    left: -90,
    width: rs(220),
    height: rs(220),
    borderRadius: rs(110),
    backgroundColor: "rgba(34,197,94,0.16)"
  },
  pageGlowTopRight: {
    position: "absolute",
    top: 90,
    right: -110,
    width: rs(230),
    height: rs(230),
    borderRadius: rs(115),
    backgroundColor: "rgba(187,247,208,0.38)"
  },
  pageGlowMiddle: {
    position: "absolute",
    top: 420,
    left: -70,
    width: rs(200),
    height: rs(200),
    borderRadius: rs(100),
    backgroundColor: "rgba(220,252,231,0.65)"
  },
  pageGlowBottom: {
    position: "absolute",
    bottom: 120,
    right: -80,
    width: rs(220),
    height: rs(220),
    borderRadius: rs(110),
    backgroundColor: "rgba(187,247,208,0.32)"
  },
  scrollContent: {
    gap: layout.sectionGap
  },
  heroRow: {
    borderRadius: radius.xxl,
    backgroundColor: colors.bgAlt,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: layout.cardPadding,
    paddingTop: layout.cardPadding,
    paddingBottom: layout.cardPadding,
    gap: spacing.sm,
    overflow: "hidden",
    position: "relative",
    ...shadows.card
  },
  heroGlowLeft: {
    position: "absolute",
    left: -80,
    top: 18,
    width: rs(180),
    height: rs(180),
    borderRadius: rs(90),
    backgroundColor: "rgba(34,197,94,0.14)"
  },
  heroGlowRight: {
    position: "absolute",
    right: -86,
    top: 44,
    width: rs(190),
    height: rs(190),
    borderRadius: rs(95),
    backgroundColor: "rgba(187,247,208,0.38)"
  },
  heroGlowCenter: {
    position: "absolute",
    left: "32%",
    top: 22,
    width: rs(120),
    height: rs(120),
    borderRadius: rs(60),
    backgroundColor: "rgba(220,252,231,0.65)"
  },
  heroTopFade: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    height: rs(72),
    backgroundColor: "rgba(255,255,255,0.14)"
  },
  heroContent: {
    minWidth: 0,
    zIndex: 2
  },
  heroBadge: {
    alignSelf: "flex-start",
    minHeight: rs(30),
    paddingHorizontal: padding.chipX,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    backgroundColor: colors.card,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs
  },
  heroBadgeText: {
    color: colors.text,
    fontSize: fontSize.xxs,
    fontWeight: "900",
    letterSpacing: 0.6,
    textTransform: "uppercase",
    flexShrink: 1
  },
  greeting: {
    fontSize: fontSize.lg,
    fontWeight: "800",
    color: colors.textSecondary,
    marginTop: spacing.sm
  },
  greetingName: {
    fontSize: fontSize.display,
    fontWeight: "900",
    color: colors.text,
    marginTop: spacing.xxs,
    lineHeight: rs(33),
    letterSpacing: -0.8
  },
  greetingAccent: {
    color: colors.primary
  },
  helperRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    marginTop: spacing.sm,
    flexWrap: "wrap"
  },
  helperPill: {
    minHeight: rs(28),
    paddingHorizontal: padding.chipX,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceSoft,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center"
  },
  helperPillText: {
    fontSize: fontSize.xs,
    color: colors.successText,
    fontWeight: "800"
  },
  heroMessage: {
    marginTop: spacing.sm,
    color: colors.muted,
    fontSize: fontSize.base,
    lineHeight: rs(20),
    fontWeight: "600"
  },
  heroArt: {
    width: "100%",
    maxWidth: rs(310),
    height: rs(166),
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    position: "relative",
    zIndex: 1
  },
  heroDisc: {
    position: "absolute",
    width: rs(168),
    height: rs(168),
    borderRadius: rs(84),
    backgroundColor: "rgba(187,247,208,0.45)",
    right: rs(4),
    bottom: -4
  },
  heroTagBase: {
    position: "absolute",
    left: rs(26),
    top: rs(44),
    width: rs(78),
    height: rs(86),
    borderRadius: radius.xl,
    backgroundColor: colors.primaryLight,
    ...shadows.card
  },
  heroTicketCard: {
    position: "absolute",
    borderRadius: radius.md,
    paddingHorizontal: rs(12),
    paddingVertical: rs(13),
    alignItems: "center",
    justifyContent: "center"
  },
  heroTicketGreen: {
    left: rs(8),
    top: rs(60),
    backgroundColor: "#facc15",
    transform: [{ rotate: "-20deg" }]
  },
  heroTicketYellow: {
    left: rs(46),
    top: rs(82),
    backgroundColor: "#fb923c",
    transform: [{ rotate: "14deg" }]
  },
  heroTicketPurple: {
    left: rs(62),
    top: rs(34),
    backgroundColor: "#7c3aed",
    transform: [{ rotate: "12deg" }]
  },
  heroTicketText: {
    color: colors.inverseText,
    fontSize: fontSize.xs,
    fontWeight: "900",
    letterSpacing: 0.8
  },
  heroCoinOne: {
    position: "absolute",
    left: 0,
    top: rs(52),
    width: rs(30),
    height: rs(30),
    borderRadius: rs(15),
    backgroundColor: "#fde68a"
  },
  heroCoinTwo: {
    position: "absolute",
    left: rs(92),
    top: rs(22),
    width: rs(30),
    height: rs(30),
    borderRadius: rs(15),
    backgroundColor: "#fde68a"
  },
  heroWalletWrap: {
    position: "absolute",
    right: 2,
    top: rs(18),
    width: rs(124),
    height: rs(110)
  },
  heroWalletMain: {
    position: "absolute",
    right: rs(28),
    top: rs(18),
    width: rs(80),
    height: rs(96),
    borderRadius: radius.xl,
    backgroundColor: colors.primaryLight
  },
  heroWalletPocket: {
    position: "absolute",
    right: 0,
    top: rs(44),
    width: rs(70),
    height: rs(66),
    borderRadius: radius.lg,
    backgroundColor: "#86efac"
  },
  heroWalletStripe: {
    position: "absolute",
    right: rs(76),
    top: 2,
    width: rs(14),
    height: rs(92),
    borderRadius: radius.pill,
    backgroundColor: colors.primary
  },
  heroCouponChip: {
    position: "absolute",
    right: rs(84),
    top: 2,
    borderRadius: radius.sm,
    backgroundColor: "#fb7185",
    paddingHorizontal: rs(8),
    paddingVertical: rs(10),
    transform: [{ rotate: "-42deg" }]
  },
  heroCouponChipText: {
    color: colors.inverseText,
    fontSize: fontSize.xxs,
    fontWeight: "900",
    letterSpacing: 0.8
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: layout.cardGap
  },
  statCard: {
    width: "48.5%",
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    padding: layout.cardPaddingCompact,
    borderWidth: 1,
    borderColor: colors.borderLight,
    ...shadows.soft
  },
  statIconWrap: {
    width: rs(36),
    height: rs(36),
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xs
  },
  statLabel: {
    fontSize: fontSize.sm,
    color: colors.muted,
    fontWeight: "600"
  },
  statValue: {
    fontSize: fontSize.title,
    color: colors.text,
    fontWeight: "900",
    marginTop: 3
  },
  statDelta: {
    marginTop: spacing.xxs,
    color: colors.primary,
    fontSize: fontSize.sm,
    fontWeight: "700"
  },
  actionsCard: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    paddingHorizontal: layout.cardPaddingCompact,
    paddingTop: layout.cardPadding,
    paddingBottom: spacing.xs,
    borderWidth: 1,
    borderColor: colors.borderLight,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between"
  },
  actionItem: {
    width: "31%",
    alignItems: "center",
    gap: spacing.xs,
    marginBottom: spacing.sm
  },
  actionIconWrap: {
    width: rs(50),
    height: rs(50),
    borderRadius: radius.lg,
    alignItems: "center",
    justifyContent: "center"
  },
  actionText: {
    textAlign: "center",
    color: colors.text,
    fontSize: fontSize.sm,
    fontWeight: "700"
  },
  performanceCard: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    padding: layout.cardPadding,
    borderWidth: 1,
    borderColor: colors.borderLight
  },
  performanceHeader: {
    gap: spacing.sm
  },
  sectionTitle: {
    fontSize: fontSize.xl,
    fontWeight: "900",
    color: colors.text
  },
  performanceRevenueLabel: {
    marginTop: spacing.xs,
    fontSize: fontSize.base,
    color: colors.successText,
    fontWeight: "700"
  },
  revenueRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    marginTop: 4
  },
  revenueValue: {
    fontSize: fontSize.hero,
    fontWeight: "900",
    color: colors.text
  },
  deltaPill: {
    backgroundColor: colors.primarySoft,
    borderRadius: radius.sm,
    paddingHorizontal: padding.chipX,
    paddingVertical: 4
  },
  deltaPillText: {
    color: colors.primary,
    fontSize: fontSize.xs,
    fontWeight: "800"
  },
  revenueSubtext: {
    marginTop: 3,
    color: colors.muted,
    fontSize: fontSize.sm
  },
  filterRow: {
    flexDirection: "row",
    gap: spacing.xs
  },
  filterChip: {
    minHeight: rs(34),
    paddingHorizontal: padding.chipX,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.borderNeutral,
    backgroundColor: colors.card,
    flexDirection: "row",
    alignItems: "center",
    gap: 4
  },
  filterChipActive: {
    borderColor: colors.primaryBorder,
    backgroundColor: colors.surfaceSoft
  },
  filterChipText: {
    color: colors.muted,
    fontSize: fontSize.sm,
    fontWeight: "700"
  },
  filterChipTextActive: {
    color: colors.text
  },
  performanceBody: {
    marginTop: spacing.sm
  },
  mixCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: layout.cardPaddingCompact,
    width: "100%"
  },
  mixRing: {
    width: rs(136),
    height: rs(136),
    borderRadius: rs(68),
    borderWidth: rs(14),
    borderColor: colors.primaryLight,
    alignSelf: "center",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm
  },
  mixRingTitle: {
    color: colors.text,
    fontSize: fontSize.base,
    fontWeight: "700"
  },
  mixRingValue: {
    marginTop: 2,
    color: colors.text,
    fontSize: fontSize.hero,
    fontWeight: "900"
  },
  mixLegend: {
    gap: spacing.xs
  },
  mixLegendRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  mixLegendLabelWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs
  },
  mixLegendDot: {
    width: 9,
    height: 9,
    borderRadius: 5
  },
  mixLegendLabel: {
    color: colors.text,
    fontSize: fontSize.sm,
    fontWeight: "600"
  },
  mixLegendValue: {
    color: colors.text,
    fontSize: fontSize.sm,
    fontWeight: "700"
  },
  promoBanner: {
    borderRadius: radius.xl,
    padding: layout.cardPadding,
    backgroundColor: colors.primary,
    overflow: "hidden",
    gap: spacing.sm
  },
  promoContent: {
    minWidth: 0
  },
  promoTitle: {
    color: colors.inverseText,
    fontSize: fontSize.heading,
    lineHeight: rs(28),
    fontWeight: "900"
  },
  promoBody: {
    marginTop: spacing.xs,
    color: "#e7ffe8",
    fontSize: fontSize.base,
    lineHeight: rs(20)
  },
  promoButton: {
    marginTop: spacing.sm,
    alignSelf: "flex-start",
    minHeight: buttons.heightSm,
    borderRadius: buttons.radius,
    backgroundColor: colors.card,
    paddingHorizontal: buttons.paddingX,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs
  },
  promoButtonText: {
    color: colors.primary,
    fontWeight: "800",
    fontSize: fontSize.base
  },
  promoArt: {
    width: rs(104),
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center"
  },
  promoGift: {
    width: rs(78),
    height: rs(78),
    borderRadius: radius.xl,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.18)"
  },
  bottomGrid: {
    gap: layout.cardGap
  },
  listCard: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    padding: layout.cardPadding,
    borderWidth: 1,
    borderColor: colors.borderLight
  },
  listHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.xs
  },
  viewMoreText: {
    color: colors.primary,
    fontWeight: "800",
    fontSize: fontSize.base
  },
  orderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.xs + 2,
    borderTopWidth: 1,
    borderTopColor: colors.divider
  },
  orderAvatar: {
    width: rs(38),
    height: rs(38),
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center"
  },
  orderName: {
    color: colors.text,
    fontSize: fontSize.base,
    fontWeight: "800"
  },
  orderSub: {
    marginTop: 2,
    color: colors.muted,
    fontSize: fontSize.xs
  },
  orderAmount: {
    color: colors.text,
    fontWeight: "800",
    fontSize: fontSize.base
  },
  orderStatus: {
    marginTop: 4,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.xs,
    paddingVertical: 3
  },
  orderStatusText: {
    fontWeight: "700",
    fontSize: fontSize.xxs
  },
  couponRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.xs + 2,
    borderTopWidth: 1,
    borderTopColor: colors.divider
  },
  couponIcon: {
    width: rs(40),
    height: rs(40),
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center"
  },
  couponCount: {
    color: colors.primary,
    fontWeight: "900",
    fontSize: fontSize.lg
  },
  footerLinkButton: {
    marginTop: spacing.xs,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs
  },
  footerLinkText: {
    color: colors.primary,
    fontWeight: "800",
    fontSize: fontSize.base
  },
  emptyText: {
    color: colors.muted,
    fontSize: fontSize.sm,
    lineHeight: rs(18),
    paddingVertical: spacing.xs
  }
});
