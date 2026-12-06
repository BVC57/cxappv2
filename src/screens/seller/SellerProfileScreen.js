import { useEffect, useState } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { api, resolveUploadUrl } from "../../api/client";
import { Screen } from "../../components/UI";
import { colors, fontSize, layout, padding, radius, rs, sizes, spacing } from "../../constants/theme";
import { getScreenCache, setScreenCache } from "../../utils/screenCache";

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
    : "-";

const formatCurrency = (value = 0, currency = "INR") => {
  try {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 }).format(Number(value || 0));
  } catch {
    return `${currency} ${Number(value || 0).toLocaleString("en-IN")}`;
  }
};

export default function SellerProfileScreen({ route }) {
  const { sellerId } = route.params;
  const cacheKey = `seller_profile_${sellerId}`;
  const cached = getScreenCache(cacheKey, null);
  const [seller, setSeller] = useState(cached?.seller || null);
  const [coupons, setCoupons] = useState(cached?.coupons || []);
  const [hasLoaded, setHasLoaded] = useState(Boolean(cached));

  useEffect(() => {
    let active = true;

    api
      .get(`/users/public/sellers/${sellerId}`)
      .then(({ data }) => {
        if (active) {
          const next = { seller: data.seller || null, coupons: data.coupons || [] };
          setScreenCache(cacheKey, next);
          setSeller(next.seller);
          setCoupons(next.coupons);
        }
      })
      .catch(() => {
        if (active && !cached) {
          setSeller(null);
          setCoupons([]);
        }
      })
      .finally(() => {
        if (active) setHasLoaded(true);
      });

    return () => {
      active = false;
    };
  }, [sellerId, cacheKey]);

  if (!seller && hasLoaded) {
    return <Screen title="Seller Profile" subtitle="Seller profile not found." />;
  }

  const avatarUrl = resolveUploadUrl(seller?.avatar);

  return (
    <Screen title="Seller Profile" subtitle="Confirm the original seller account before purchase.">
      <View style={styles.heroCard}>
        {avatarUrl ? (
          <Image source={{ uri: avatarUrl }} style={styles.avatar} />
        ) : (
          <View style={styles.avatarFallback}>
            <Text style={styles.avatarFallbackText}>{String(seller?.name || "S").slice(0, 1).toUpperCase()}</Text>
          </View>
        )}
        <Text style={styles.name}>{seller?.name || "Seller"}</Text>
        <Text style={styles.meta}>{seller?.emailHint || "Email protected"}</Text>
        <Text style={styles.meta}>Member since {formatDate(seller?.memberSince)}</Text>
        <View style={styles.metricRow}>
          <Text style={styles.metricPill}>Trust {seller?.trustScore ?? 0}</Text>
          <Text style={styles.metricPill}>{seller?.activeCouponsCount ?? 0} active</Text>
          <Text style={styles.metricPill}>{seller?.soldCouponsCount ?? 0} sold</Text>
        </View>
      </View>

      <View style={styles.metricsGrid}>
        {[
          ["Listed Coupons", seller?.listedCouponsCount ?? 0],
          ["Active Coupons", seller?.activeCouponsCount ?? 0],
          ["Sold Coupons", seller?.soldCouponsCount ?? 0],
          ["Positive Feedback", seller?.successfulCouponFeedbackCount ?? 0]
        ].map(([label, value]) => (
          <View key={label} style={styles.metricCard}>
            <Text style={styles.metricLabel}>{label}</Text>
            <Text style={styles.metricValue}>{value}</Text>
          </View>
        ))}
      </View>

      <View style={styles.listCard}>
        <Text style={styles.sectionTitle}>Live listings</Text>
        {coupons.length ? (
          coupons.map((coupon) => (
            <View key={coupon._id} style={styles.couponRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.couponTitle}>{coupon.title}</Text>
                <Text style={styles.couponMeta}>{coupon.platformName}</Text>
                <Text style={styles.couponMeta}>Valid till {formatDate(coupon.expiryDate)}</Text>
              </View>
              <Text style={styles.couponPrice}>{formatCurrency(coupon.sellingPrice, coupon.currency || "INR")}</Text>
            </View>
          ))
        ) : (
          <Text style={styles.emptyText}>This seller has no active listings right now.</Text>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroCard: { borderRadius: radius.xl, borderWidth: 1, borderColor: colors.borderLight, backgroundColor: colors.card, padding: layout.cardPadding, alignItems: "center" },
  avatar: { width: sizes.avatarLg, height: sizes.avatarLg, borderRadius: radius.xl },
  avatarFallback: { width: sizes.avatarLg, height: sizes.avatarLg, borderRadius: radius.xl, backgroundColor: colors.primaryTint, alignItems: "center", justifyContent: "center" },
  avatarFallbackText: { color: colors.primaryDark, fontSize: fontSize.heading, fontWeight: "900" },
  name: { marginTop: spacing.xs, color: colors.text, fontSize: fontSize.title, fontWeight: "900" },
  meta: { marginTop: 2, color: colors.muted, fontSize: fontSize.sm },
  metricRow: { marginTop: spacing.xs, flexDirection: "row", flexWrap: "wrap", gap: spacing.xs, justifyContent: "center" },
  metricPill: { color: colors.textSecondary, fontSize: fontSize.xs, fontWeight: "700", backgroundColor: colors.surface, paddingHorizontal: padding.chipX, paddingVertical: padding.chipY - 1, borderRadius: radius.pill },
  metricsGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
  metricCard: { width: "47%", flexGrow: 1, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.borderLight, backgroundColor: colors.card, padding: layout.cardPaddingCompact },
  metricLabel: { color: colors.placeholder, fontSize: fontSize.xxs, fontWeight: "800", textTransform: "uppercase" },
  metricValue: { marginTop: 4, color: colors.text, fontSize: fontSize.heading, fontWeight: "900" },
  listCard: { borderRadius: radius.xl, borderWidth: 1, borderColor: colors.borderLight, backgroundColor: colors.card, padding: layout.cardPadding },
  sectionTitle: { color: colors.text, fontSize: fontSize.xl, fontWeight: "900" },
  couponRow: { marginTop: spacing.sm, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.divider, flexDirection: "row", alignItems: "center", gap: spacing.sm },
  couponTitle: { color: colors.text, fontSize: fontSize.base, fontWeight: "800" },
  couponMeta: { marginTop: 2, color: colors.muted, fontSize: fontSize.xs },
  couponPrice: { color: colors.primary, fontSize: fontSize.base, fontWeight: "900" },
  emptyText: { marginTop: spacing.sm, color: colors.muted, fontSize: fontSize.sm }
});
