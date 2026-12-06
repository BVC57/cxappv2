import { useEffect, useMemo, useState } from "react";
import { Image, Pressable, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import Toast from "react-native-toast-message";
import { api, extractError, resolveUploadUrl, unwrapApiPayload } from "../../api/client";
import MainAppHeader from "../../components/MainAppHeader";
import { EmptyState } from "../../components/UI";
import { useAuth } from "../../auth/AuthContext";
import { buttons, colors, fontSize, layout, padding, radius, rs, sizes, spacing } from "../../constants/theme";
import { getScreenCache, setScreenCache } from "../../utils/screenCache";

const formatCurrency = (value = 0, currency = "INR") => {
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(Number(value || 0));
  } catch {
    return `${currency} ${Number(value || 0).toFixed(2)}`;
  }
};

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
    : "-";

const getCategory = (coupon) => {
  const text = `${coupon.platformName || ""} ${coupon.title || ""} ${coupon.terms || ""}`.toLowerCase();
  if (text.match(/fashion|myntra|ajio|wear/)) return "Fashion";
  if (text.match(/food|zomato|swiggy|restaurant|mcdonald/)) return "Food";
  if (text.match(/travel|flight|trip|hotel/)) return "Travel";
  if (text.match(/electronic|mobile|laptop|gadget|amazon/)) return "Electronics";
  return "Coupon";
};

const brandThemes = {
  amazon: { accent: "#f59e0b", accentDark: "#b45309", surface: "#fff8eb", border: "#f8dfb0", soft: "#fff1cf", button: "#f59e0b" },
  flipkart: { accent: "#2563eb", accentDark: "#1d4ed8", surface: "#eff6ff", border: "#cfe0ff", soft: "#e0ecff", button: "#2563eb" },
  myntra: { accent: "#ec4899", accentDark: "#db2777", surface: "#fff1f7", border: "#f8cfe0", soft: "#ffe4ef", button: "#f43f5e" },
  zomato: { accent: "#ef4444", accentDark: "#dc2626", surface: "#fff5f5", border: "#ffd6d6", soft: "#ffe7e7", button: "#ef4444" },
  swiggy: { accent: "#f97316", accentDark: "#ea580c", surface: "#fff7ed", border: "#fed7aa", soft: "#ffedd5", button: "#f97316" },
  netflix: { accent: "#e11d48", accentDark: "#be123c", surface: "#fff1f2", border: "#fecdd3", soft: "#ffe4e6", button: "#e11d48" },
  spotify: { accent: "#16a34a", accentDark: "#15803d", surface: "#f0fdf4", border: "#bbf7d0", soft: "#dcfce7", button: "#16a34a" },
  playstation: { accent: "#4338ca", accentDark: "#3730a3", surface: "#eef2ff", border: "#c7d2fe", soft: "#e0e7ff", button: "#4338ca" },
  mcdonalds: { accent: "#db0007", accentDark: "#991b1b", surface: "#fff7ed", border: "#fed7aa", soft: "#fef3c7", button: "#db0007" },
  default: { accent: colors.primary, accentDark: "#15803d", surface: "#f0fdf4", border: "#d9f6e4", soft: "#e8f8ee", button: colors.primary }
};

const getBrandTheme = (coupon) => {
  const key = String(coupon?.platformBrandKey || coupon?.platformName || "").trim().toLowerCase();
  return brandThemes[key] || brandThemes.default;
};

function DetailRow({ label, value, bold = false, noBorder = false }) {
  return (
    <View style={[styles.detailRow, noBorder && styles.detailRowLast]}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={[styles.detailValue, bold && styles.detailValueBold]}>{value}</Text>
    </View>
  );
}

function BrandLogo({ name, theme }) {
  return (
    <View style={[styles.brandLogoCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Text style={[styles.brandLogoText, { color: theme.accentDark }]}>{String(name || "brand").toLowerCase()}</Text>
    </View>
  );
}

export default function CouponDetailScreen({ route, navigation }) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { couponId } = route.params;
  const cacheKey = `coupon_detail_${couponId}`;
  const cached = getScreenCache(cacheKey, null);
  const [coupon, setCoupon] = useState(cached?.coupon || null);
  const [revealedCouponCode, setRevealedCouponCode] = useState(cached?.revealedCouponCode || "");
  const [hasLoaded, setHasLoaded] = useState(Boolean(cached));
  const [buying, setBuying] = useState(false);
  const [liked, setLiked] = useState(false);
  const [rewardSummary, setRewardSummary] = useState(null);

  useEffect(() => {
    let active = true;
    api
      .get(`/coupons/${couponId}`)
      .then((response) => {
        if (!active) return;
        const payload = unwrapApiPayload(response);
        const nextCoupon = payload.coupon || null;
        setCoupon(nextCoupon);
        setScreenCache(cacheKey, { coupon: nextCoupon, revealedCouponCode });
        api.get("/rewards/summary").then((rewardResponse) => {
          if (active) setRewardSummary(rewardResponse.data);
        }).catch(() => null);
      })
      .catch(() => {
        if (active && !cached) setCoupon(null);
      })
      .finally(() => {
        if (active) setHasLoaded(true);
      });

    return () => {
      active = false;
    };
  }, [couponId, cacheKey]);

  useEffect(() => {
    if (!couponId) return;
    let active = true;

    api
      .get("/coupons/my/purchased")
      .then((response) => {
        if (!active) return;
        const payload = unwrapApiPayload(response);
        const purchasedCoupons = Array.isArray(payload.coupons) ? payload.coupons : response?.data?.coupons || [];
        const purchasedMatch = purchasedCoupons.find((item) => String(item._id) === String(couponId));
        const code = purchasedMatch?.revealedCouponCode || "";
        setRevealedCouponCode(code);
      })
      .catch(() => {
        if (active) setRevealedCouponCode("");
      });

    return () => {
      active = false;
    };
  }, [couponId]);

  const buyCoupon = async () => {
    if (!coupon) return;
    try {
      setBuying(true);
      const walletAmount = Number(rewardSummary?.user?.rewardWalletBalance || 0);
      const response = await api.post("/payments/create-order", { couponId, useRewardWallet: walletAmount > 0, walletAmount });
      const payload = unwrapApiPayload(response);
      if (response.data?.paymentRequired === false) {
        await api.post(`/payments/reveal-coupon/${payload.transaction._id}`);
        Toast.show({ type: "success", text1: "Coupon unlocked using your CouponX wallet" });
        navigation.replace("Orders");
        return;
      }
      navigation.navigate("PaymentCheckout", {
        order: payload.order,
        transaction: payload.transaction,
        razorpayKey: payload.razorpayKey,
        coupon
      });
    } catch (error) {
      Toast.show({ type: "error", text1: extractError(error) });
    } finally {
      setBuying(false);
    }
  };

  const shareCoupon = async () => {
    if (!coupon) return;
    try {
      await Share.share({
        message: `${coupon.title} on ${coupon.platformName} for ${formatCurrency(coupon.sellingPrice, coupon.currency || "INR")}`
      });
    } catch {}
  };

  const copyCouponCode = async () => {
    if (!revealedCouponCode) return;
    await Clipboard.setStringAsync(revealedCouponCode);
    Toast.show({ type: "success", text1: "Coupon code copied" });
  };

  const derived = useMemo(() => {
    if (!coupon) return null;
    const amount = Number(coupon.couponAmount || 0);
    const price = Number(coupon.sellingPrice || 0);
    const saveAmount = Math.max(0, amount - price);
    const discountPercent = amount ? Math.max(0, Math.round((saveAmount / amount) * 100)) : 0;
    const rating = (4.4 + ((Number(coupon.views || 0) % 5) * 0.1)).toFixed(1);
    return {
      amount,
      price,
      saveAmount,
      discountPercent,
      rating,
      category: getCategory(coupon)
    };
  }, [coupon]);

  const theme = getBrandTheme(coupon);
  const bottomBarPadding = Math.max(insets.bottom, spacing.xs) + spacing.xs;

  if (!coupon && hasLoaded) {
    return (
      <View style={styles.page}>
        <MainAppHeader />
        <View style={{ padding: layout.screenPaddingX }}>
          <EmptyState title="Coupon not found" description="This coupon may have been sold or removed." />
        </View>
      </View>
    );
  }

  const isOwnCoupon = String(coupon?.sellerId?._id || "") === String(user?._id || "");
  const trustScore = coupon?.sellerId?.trustScore || 0;
  const heroImageUrl = resolveUploadUrl(coupon?.coverImagePath);
  const sellerName = coupon?.sellerId?.name || "Unknown Seller";

  return (
    <View style={[styles.page, { backgroundColor: theme.surface }]}>
      <MainAppHeader />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingLeft: Math.max(insets.left, layout.screenPaddingX),
            paddingRight: Math.max(insets.right, layout.screenPaddingX),
            paddingTop: layout.screenGapTop,
            paddingBottom: rs(96) + bottomBarPadding
          }
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.brandHeaderRow}>
          <View style={styles.brandTitleWrap}>
            <View style={[styles.logoBadge, { backgroundColor: theme.accent }]}>
              <Ionicons name="pricetag" size={sizes.iconSm} color={colors.inverseText} />
            </View>
            <Text style={styles.brandHeaderText}>
              {coupon?.platformName || "CouponX"}
            </Text>
          </View>

          <View style={styles.headerActions}>
            <Pressable style={styles.circleButton} onPress={() => setLiked((current) => !current)}>
              <Ionicons name={liked ? "heart" : "heart-outline"} size={sizes.iconMd} color={liked ? colors.danger : colors.text} />
            </Pressable>
            <Pressable style={styles.circleButton} onPress={shareCoupon}>
              <Ionicons name="share-social-outline" size={sizes.iconMd} color={colors.text} />
            </Pressable>
          </View>
        </View>

        <View style={styles.heroCard}>
          {heroImageUrl ? (
            <Image source={{ uri: heroImageUrl }} style={styles.heroPromoImage} resizeMode="contain" />
          ) : (
            <BrandLogo name={coupon?.platformName || "couponx"} theme={theme} />
          )}
        </View>

        <View style={styles.summaryCard}>
          <View style={styles.badgeRow}>
            <View style={[styles.verifiedBadge, { backgroundColor: theme.soft }]}>
              <Ionicons name="shield-checkmark" size={sizes.iconXs} color={theme.accent} />
              <Text style={[styles.verifiedText, { color: theme.accentDark }]}>Verified</Text>
            </View>
            <Text style={[styles.categoryBadge, { backgroundColor: theme.soft, color: theme.accentDark }]}>
              {derived?.category || "Coupon"}
            </Text>
          </View>

          <Text style={styles.offerTitle}>{coupon?.title || "Coupon Offer"}</Text>
          <Text style={styles.offerSubtitle}>On {coupon?.platformName || "Brand"} purchases</Text>

          <View style={styles.ratingRow}>
            <Ionicons name="star" size={sizes.iconSm} color={colors.warning} />
            <Text style={styles.ratingText}>{derived?.rating || "4.5"}</Text>
            <Text style={styles.ratingMeta}>Seller trust {trustScore}</Text>
          </View>

          <View style={styles.sellerRow}>
            <Text style={styles.sellerRowText}>Sold by {sellerName}</Text>
            {coupon?.sellerId?._id ? (
              <Pressable onPress={() => navigation.navigate("SellerProfile", { sellerId: coupon.sellerId._id })}>
                <Text style={[styles.sellerRowLink, { color: theme.accent }]}>View seller profile</Text>
              </Pressable>
            ) : null}
          </View>
        </View>

        <View style={[styles.priceCard, { borderColor: theme.border }]}>
          <Text style={styles.sectionTitle}>Price Details</Text>
          <DetailRow label="Offer Price" value={formatCurrency(derived?.price || 0, coupon?.currency || "INR")} bold />
          <DetailRow label="Actual Value" value={formatCurrency(derived?.amount || derived?.price || 0, coupon?.currency || "INR")} />
          <DetailRow label="Discount" value={`${derived?.discountPercent || 0}% OFF`} />
          <DetailRow label="You Save" value={formatCurrency(derived?.saveAmount || 0, coupon?.currency || "INR")} bold noBorder />
        </View>

        <View style={[styles.infoCard, { borderColor: theme.border }]}>
          <Text style={styles.sectionTitle}>Coupon Information</Text>
          <DetailRow label="Country" value={coupon?.country || "India"} />
          <DetailRow label="Expiry Date" value={formatDate(coupon?.expiryDate)} />
          <DetailRow label="Coupon Code" value={revealedCouponCode ? "Revealed after payment" : "Hidden until payment"} />
          <DetailRow label="Delivery" value="Instant after payment" noBorder />
        </View>

        <View style={styles.infoCard}>
          <Text style={styles.sectionTitle}>Coupon Code</Text>
          <Pressable
            style={[styles.codeHighlightBox, { borderColor: revealedCouponCode ? theme.border : colors.borderLight, backgroundColor: theme.surface }, !revealedCouponCode && styles.codeHighlightBoxMuted]}
            onPress={copyCouponCode}
            disabled={!revealedCouponCode}
          >
            <Ionicons name={revealedCouponCode ? "copy-outline" : "lock-closed-outline"} size={sizes.iconMd} color={theme.accent} />
            <Text style={[styles.codeHighlightText, !revealedCouponCode && styles.codeHighlightTextMuted]}>
              {revealedCouponCode || "Code will show here after successful payment"}
            </Text>
          </Pressable>
        </View>

        <View style={styles.infoCard}>
          <Text style={styles.sectionTitle}>Terms & Conditions</Text>
          <Text style={styles.termsText}>{coupon?.terms || "No extra terms provided for this coupon."}</Text>
        </View>
      </ScrollView>

      <View
        style={[
          styles.bottomBar,
          {
            paddingLeft: Math.max(insets.left, layout.screenPaddingX),
            paddingRight: Math.max(insets.right, layout.screenPaddingX),
            paddingBottom: bottomBarPadding
          }
        ]}
      >
        <View style={styles.bottomPriceWrap}>
          <Text style={styles.bottomLabel}>Total Payable</Text>
          <View style={styles.bottomPriceRow}>
            <Text style={[styles.bottomPrice, { color: theme.accent }]} numberOfLines={1}>
              {formatCurrency(derived?.price || 0, coupon?.currency || "INR")}
            </Text>
            <Text style={styles.bottomStrike} numberOfLines={1}>
              {formatCurrency(derived?.amount || derived?.price || 0, coupon?.currency || "INR")}
            </Text>
          </View>
          <Text style={styles.bottomMeta} numberOfLines={1}>
            {rewardSummary?.user?.rewardWalletBalance
              ? `Wallet auto-apply: ${formatCurrency(Math.min(Number(rewardSummary.user.rewardWalletBalance || 0), Number(derived?.price || 0)), coupon?.currency || "INR")}`
              : "Secure Payment | 100% Safe & Trusted"}
          </Text>
        </View>

        {revealedCouponCode ? (
          <Pressable style={[styles.checkoutButton, { backgroundColor: theme.button }]} onPress={copyCouponCode}>
            <Text style={styles.checkoutText}>Copy Code</Text>
            <View style={styles.checkoutArrow}>
              <Ionicons name="copy-outline" size={sizes.iconSm} color={colors.inverseText} />
            </View>
          </Pressable>
        ) : (
          <Pressable
            style={[styles.checkoutButton, { backgroundColor: theme.button }, (!coupon || buying || isOwnCoupon) && styles.checkoutButtonDisabled]}
            onPress={buyCoupon}
            disabled={!coupon || buying || isOwnCoupon}
          >
            <Text style={styles.checkoutText}>{isOwnCoupon ? "Own Coupon" : buying ? "Starting..." : "Checkout"}</Text>
            <View style={styles.checkoutArrow}>
              <Ionicons name="arrow-forward" size={sizes.iconSm} color={colors.inverseText} />
            </View>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  scrollContent: { gap: layout.cardGap },
  brandHeaderRow: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    paddingHorizontal: layout.cardPadding,
    paddingVertical: layout.cardPaddingCompact,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  brandTitleWrap: { flexDirection: "row", alignItems: "center", gap: spacing.sm, flex: 1 },
  logoBadge: { width: rs(42), height: rs(42), borderRadius: radius.md, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
  brandHeaderText: { fontSize: fontSize.xl, fontWeight: "900", color: colors.text, flexShrink: 1 },
  headerActions: { flexDirection: "row", gap: spacing.xs },
  circleButton: { width: rs(40), height: rs(40), borderRadius: radius.pill, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.borderNeutral, alignItems: "center", justifyContent: "center" },
  heroCard: { backgroundColor: colors.card, borderRadius: radius.xl, padding: layout.cardPadding, alignItems: "center" },
  heroPromoImage: { width: "100%", height: rs(180), borderRadius: radius.lg, borderWidth: 1, borderColor: colors.borderNeutral, backgroundColor: colors.card },
  brandLogoCard: { width: "100%", height: rs(110), borderRadius: radius.lg, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.borderNeutral, alignItems: "center", justifyContent: "center" },
  brandLogoText: { color: colors.text, fontSize: fontSize.heading, fontWeight: "900", textTransform: "lowercase" },
  summaryCard: { borderRadius: radius.xl, backgroundColor: colors.card, padding: layout.cardPadding },
  badgeRow: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  verifiedBadge: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: padding.chipX, paddingVertical: padding.chipY - 1, borderRadius: radius.pill, backgroundColor: colors.primarySoft },
  verifiedText: { color: colors.primary, fontSize: fontSize.xs, fontWeight: "800" },
  categoryBadge: { color: colors.primary, fontSize: fontSize.xs, fontWeight: "800", backgroundColor: colors.primarySoft, paddingHorizontal: padding.chipX, paddingVertical: padding.chipY - 1, borderRadius: radius.pill },
  offerTitle: { marginTop: spacing.xs, color: colors.text, fontSize: fontSize.heading, lineHeight: rs(28), fontWeight: "900" },
  offerSubtitle: { marginTop: 4, color: colors.textSecondary, fontSize: fontSize.base, fontWeight: "600" },
  sellerRow: { marginTop: spacing.xs, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.xs, flexWrap: "wrap" },
  sellerRowText: { color: colors.textSecondary, fontSize: fontSize.sm, fontWeight: "700" },
  sellerRowLink: { fontSize: fontSize.sm, fontWeight: "800" },
  ratingRow: { marginTop: spacing.xs, flexDirection: "row", alignItems: "center", gap: 6 },
  ratingText: { color: colors.text, fontSize: fontSize.base, fontWeight: "800" },
  ratingMeta: { color: colors.muted, fontSize: fontSize.sm, fontWeight: "600" },
  priceCard: { borderRadius: radius.xl, backgroundColor: colors.card, padding: layout.cardPadding },
  infoCard: { borderRadius: radius.xl, backgroundColor: colors.card, padding: layout.cardPadding },
  sectionTitle: { color: colors.text, fontSize: fontSize.lg, fontWeight: "800", marginBottom: 4 },
  detailRow: { paddingVertical: spacing.xs + 2, borderBottomWidth: 1, borderBottomColor: colors.divider, flexDirection: "row", justifyContent: "space-between", gap: spacing.sm },
  detailRowLast: { borderBottomWidth: 0 },
  detailLabel: { color: colors.muted, fontSize: fontSize.sm, fontWeight: "600", flex: 1 },
  detailValue: { color: colors.text, fontSize: fontSize.sm, fontWeight: "700", flex: 1, textAlign: "right" },
  detailValueBold: { fontWeight: "900" },
  termsText: { color: colors.textSecondary, fontSize: fontSize.sm, lineHeight: rs(20), marginTop: 4 },
  codeHighlightBox: { marginTop: spacing.xs, minHeight: rs(58), borderRadius: radius.lg, borderWidth: 1, borderColor: colors.primaryBorder, backgroundColor: colors.bgAlt, flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingHorizontal: layout.cardPaddingCompact },
  codeHighlightBoxMuted: { borderColor: colors.borderLight },
  codeHighlightText: { color: colors.textSecondary, fontSize: fontSize.lg, fontWeight: "800", letterSpacing: 0.4, flex: 1 },
  codeHighlightTextMuted: { color: colors.muted, fontSize: fontSize.sm, fontWeight: "600", letterSpacing: 0 },
  bottomBar: { position: "absolute", left: 0, right: 0, bottom: 0, backgroundColor: colors.card, borderTopWidth: 1, borderTopColor: colors.borderNeutral, paddingTop: spacing.sm, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  bottomPriceWrap: { flex: 1, minWidth: 0 },
  bottomLabel: { color: colors.textSecondary, fontSize: fontSize.xs, fontWeight: "700" },
  bottomPriceRow: { marginTop: 2, flexDirection: "row", alignItems: "center", gap: spacing.xs },
  bottomPrice: { color: colors.primary, fontSize: fontSize.title, fontWeight: "900" },
  bottomStrike: { color: colors.placeholder, fontSize: fontSize.base, fontWeight: "800", textDecorationLine: "line-through" },
  bottomMeta: { marginTop: 2, color: colors.muted, fontSize: fontSize.xs, fontWeight: "500" },
  checkoutButton: { minWidth: rs(118), minHeight: buttons.height, borderRadius: buttons.radius, backgroundColor: buttons.primaryBg, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.xs, paddingHorizontal: buttons.paddingX, flexShrink: 0 },
  checkoutButtonDisabled: { opacity: buttons.disabledOpacity },
  checkoutText: { color: buttons.primaryText, fontSize: buttons.fontSize, fontWeight: "900" },
  checkoutArrow: { width: rs(26), height: rs(26), borderRadius: rs(13), backgroundColor: "rgba(255,255,255,0.16)", alignItems: "center", justifyContent: "center" }
});
