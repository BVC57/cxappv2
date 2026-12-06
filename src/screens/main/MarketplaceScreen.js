import { useCallback, useMemo, useState } from "react";
import { Image, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { api, resolveUploadUrl } from "../../api/client";
import MainAppHeader from "../../components/MainAppHeader";
import { marketingContent } from "../../constants/marketingContent";
import { buttons, colors, fontSize, layout, padding, radius, rs, SCREEN_WIDTH, shadows, sizes, spacing } from "../../constants/theme";
import { getScreenCache, setScreenCache } from "../../utils/screenCache";

const categoryStyles = {
  All: { icon: "pricetag", iconBg: "#ecfdf3", color: "#16a34a" },
  Food: { icon: "restaurant", iconBg: "#fff7ed", color: "#f59e0b" },
  Electronics: { icon: "phone-portrait", iconBg: "#f5f3ff", color: "#8b5cf6" },
  Fashion: { icon: "bag-handle", iconBg: "#fdf2f8", color: "#ec4899" },
  Travel: { icon: "airplane", iconBg: "#eff6ff", color: "#3b82f6" },
  Entertainment: { icon: "film", iconBg: "#fffbeb", color: "#eab308" },
  Gaming: { icon: "game-controller", iconBg: "#ecfeff", color: "#06b6d4" }
};

const fallbackCategories = ["All", "Food", "Electronics", "Fashion", "Travel", "Entertainment", "Gaming"];

const brandThemes = {
  amazon: { accent: "#f59e0b", accentDark: "#b45309", surface: "#fff8eb", border: "#f8dfb0", soft: "#fff1cf", glow: "#ffedd5", button: "#f59e0b" },
  flipkart: { accent: "#2563eb", accentDark: "#1d4ed8", surface: "#eff6ff", border: "#cfe0ff", soft: "#e0ecff", glow: "#dbeafe", button: "#2563eb" },
  myntra: { accent: "#ec4899", accentDark: "#db2777", surface: "#fff1f7", border: "#f8cfe0", soft: "#ffe4ef", glow: "#fce7f3", button: "#f43f5e" },
  zomato: { accent: "#ef4444", accentDark: "#dc2626", surface: "#fff5f5", border: "#ffd6d6", soft: "#ffe7e7", glow: "#fee2e2", button: "#22c55e" },
  swiggy: { accent: "#f97316", accentDark: "#ea580c", surface: "#fff7ed", border: "#fed7aa", soft: "#ffedd5", glow: "#ffedd5", button: "#f97316" },
  netflix: { accent: "#e11d48", accentDark: "#be123c", surface: "#fff1f2", border: "#fecdd3", soft: "#ffe4e6", glow: "#ffe4e6", button: "#e11d48" },
  spotify: { accent: "#16a34a", accentDark: "#15803d", surface: "#f0fdf4", border: "#bbf7d0", soft: "#dcfce7", glow: "#dcfce7", button: "#16a34a" },
  playstation: { accent: "#4338ca", accentDark: "#3730a3", surface: "#eef2ff", border: "#c7d2fe", soft: "#e0e7ff", glow: "#e0e7ff", button: "#4338ca" },
  mcdonalds: { accent: "#db0007", accentDark: "#991b1b", surface: "#fff7ed", border: "#fed7aa", soft: "#fef3c7", glow: "#fde68a", button: "#db0007" },
  default: { accent: "#16a34a", accentDark: "#15803d", surface: "#f0fdf4", border: "#d9f6e4", soft: "#e8f8ee", glow: "#dcfce7", button: "#16a34a" }
};

const formatCurrency = (value = 0, currency = "INR") => {
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(Number(value || 0));
  } catch {
    return `Rs ${Number(value || 0).toFixed(2)}`;
  }
};

const getDiscountLabel = (coupon) => {
  const amount = Number(coupon.couponAmount || 0);
  const price = Number(coupon.sellingPrice || 0);
  if (!amount || !price) return "Best Deal";
  const percent = Math.max(0, Math.round(((amount - price) / amount) * 100));
  return percent > 0 ? `Flat ${percent}% OFF` : "Special Offer";
};

const getDiscountPercent = (coupon) => {
  const amount = Number(coupon.couponAmount || 0);
  const price = Number(coupon.sellingPrice || 0);
  if (!amount || !price || price >= amount) return 0;
  return Math.max(0, Math.round(((amount - price) / amount) * 100));
};

const getSaveAmount = (coupon) => {
  const amount = Number(coupon.couponAmount || 0);
  const price = Number(coupon.sellingPrice || 0);
  return Math.max(0, amount - price);
};

const getBrandTheme = (coupon) => {
  const key = String(coupon?.platformBrandKey || coupon?.platformName || "").trim().toLowerCase();
  return brandThemes[key] || brandThemes.default;
};

const getCouponTags = (coupon) => {
  const categories = (coupon.categories || []).filter(Boolean).slice(0, 2);
  return categories.length ? categories : ["Verified"];
};

const formatExpiryLabel = (coupon) => {
  if (!coupon.expiryDate) return "Limited time";
  return new Date(coupon.expiryDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
};

function CategoryChip({ label, active, onPress }) {
  const style = categoryStyles[label] || categoryStyles.All;
  return (
    <Pressable onPress={onPress} style={[styles.categoryChip, active && styles.categoryChipActive]}>
      <View style={[styles.categoryIconWrap, { backgroundColor: style.iconBg }]}>
        <Ionicons name={style.icon} size={sizes.iconMd} color={style.color} />
      </View>
      <Text style={[styles.categoryChipText, active && styles.categoryChipTextActive]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

function CouponMiniCard({ coupon, onPress }) {
  const theme = getBrandTheme(coupon);
  const saveAmount = getSaveAmount(coupon);
  const coverImageUrl = resolveUploadUrl(coupon.coverImagePath);

  return (
    <Pressable style={[styles.couponMiniCard, { borderColor: theme.border, backgroundColor: theme.surface }]} onPress={onPress}>
      {coverImageUrl ? (
        <Image source={{ uri: coverImageUrl }} style={styles.couponMiniCoverImage} resizeMode="contain" />
      ) : (
        <View style={[styles.couponMiniLogo, { backgroundColor: theme.soft }]}>
          <Text style={[styles.couponMiniLogoText, { color: theme.accentDark }]}>{String(coupon.platformName || "C").slice(0, 2).toUpperCase()}</Text>
        </View>
      )}
      <Text style={[styles.couponMiniBrand, { color: theme.accentDark }]} numberOfLines={1}>
        {String(coupon.platformName || "").toUpperCase()}
      </Text>
      <Text style={styles.couponMiniTitle} numberOfLines={1}>{getDiscountLabel(coupon)}</Text>
      <Text style={styles.couponMiniSubtitle} numberOfLines={2}>
        on orders above {formatCurrency(coupon.couponAmount || coupon.sellingPrice || 0, coupon.currency || "INR")}
      </Text>
      <View style={[styles.codePill, { borderColor: theme.border }]}>
        <Text style={[styles.codePillText, { color: theme.accentDark }]} numberOfLines={1}>Code hidden until payment</Text>
        <Ionicons name="lock-closed-outline" size={sizes.iconSm} color={theme.accentDark} />
      </View>
      <Text style={styles.sellerMetaText} numberOfLines={1}>Sold by {coupon?.sellerId?.name || "Unknown Seller"}</Text>
      <View style={styles.couponMetaRow}>
        <View style={styles.totalSavingPill}>
          <Ionicons name="star-outline" size={sizes.iconXs} color={colors.primary} />
          <Text style={styles.totalSavingPillText} numberOfLines={1}>
            Save {formatCurrency(saveAmount, coupon.currency || "INR")}
          </Text>
        </View>
        <Text style={styles.couponMetaText} numberOfLines={1}>Valid till {formatExpiryLabel(coupon)}</Text>
      </View>
      <Pressable style={[styles.buyNowSoftButton, { backgroundColor: theme.button }]} onPress={onPress}>
        <Text style={styles.buyNowSoftButtonText}>Buy In {formatCurrency(coupon.sellingPrice || 0, coupon.currency || "INR")}</Text>
      </Pressable>
    </Pressable>
  );
}

function OfferCard({ coupon, onPress }) {
  const theme = getBrandTheme(coupon);
  const tags = getCouponTags(coupon);
  const title = String(coupon.title || getDiscountLabel(coupon)).trim().toUpperCase();
  const saveAmount = getSaveAmount(coupon);
  const coverImageUrl = resolveUploadUrl(coupon.coverImagePath);

  return (
    <Pressable style={[styles.offerCard, { borderColor: theme.border, backgroundColor: theme.surface }]} onPress={onPress}>
      <View style={[styles.offerGlow, { backgroundColor: theme.glow }]} />

      <View style={styles.offerTopRow}>
        <View style={[styles.verifiedPill, { backgroundColor: theme.soft }]}>
          <Text style={[styles.verifiedPillText, { color: theme.accentDark }]}>VERIFIED</Text>
        </View>
        <View style={styles.offerWishButton}>
          <Ionicons name="heart-outline" size={sizes.iconMd} color={colors.placeholder} />
        </View>
      </View>

      {coverImageUrl ? (
        <View style={styles.offerMediaWrap}>
          <Image source={{ uri: coverImageUrl }} style={styles.offerCoverImage} resizeMode="contain" />
        </View>
      ) : (
        <View style={styles.offerBrandCenter}>
          <View style={[styles.offerBrandLogo, { backgroundColor: theme.soft }]}>
            <Text style={[styles.offerBrandLogoText, { color: theme.accentDark }]}>{String(coupon.platformName || "C").slice(0, 1).toUpperCase()}</Text>
          </View>
          <Text style={[styles.offerBrandWordmark, { color: theme.accentDark }]}>{coupon.platformName}</Text>
        </View>
      )}

      <Text style={styles.offerHeadline}>{title}</Text>
      <Text style={styles.offerDescription}>{coupon.description || `On ${coupon.platformName} purchases`}</Text>

      <View style={styles.offerTagRow}>
        {tags.map((tag) => (
          <View key={tag} style={[styles.offerTag, { backgroundColor: theme.soft }]}>
            <Text style={[styles.offerTagText, { color: theme.accentDark }]}>{String(tag).toUpperCase()}</Text>
          </View>
        ))}
      </View>

      <View style={styles.offerPriceRow}>
        <Text style={styles.offerSellingPrice}>{formatCurrency(coupon.sellingPrice || 0, coupon.currency || "INR")}</Text>
        <Text style={styles.offerOriginalPrice}>{formatCurrency(coupon.couponAmount || coupon.sellingPrice || 0, coupon.currency || "INR")}</Text>
      </View>

      <View style={styles.totalSavingPillLarge}>
        <Ionicons name="star-outline" size={sizes.iconXs} color={colors.primary} />
        <Text style={styles.totalSavingPillText}>Total Saving {formatCurrency(saveAmount, coupon.currency || "INR")}</Text>
      </View>

      <View style={[styles.offerCodeBox, { borderColor: theme.border }]}>
        <Ionicons name="lock-closed-outline" size={sizes.iconSm} color={colors.placeholder} />
        <Text style={styles.offerCodeText}>Code hidden until payment</Text>
        <Ionicons name="lock-closed-outline" size={sizes.iconSm} color={colors.placeholder} />
      </View>

      <Pressable style={[styles.buyNowPrimaryButton, { backgroundColor: theme.button }]} onPress={onPress}>
        <Text style={styles.buyNowPrimaryText}>Buy In {formatCurrency(coupon.sellingPrice || 0, coupon.currency || "INR")}</Text>
        <Ionicons name="open-outline" size={sizes.iconSm} color={colors.inverseText} />
      </Pressable>

      <Text style={styles.sellerMetaText}>Sold by {coupon?.sellerId?.name || "Unknown Seller"}</Text>
      <View style={styles.offerFooterRow}>
        <View style={styles.offerFooterItem}>
          <Ionicons name="calendar-outline" size={sizes.iconXs} color={colors.muted} />
          <Text style={styles.offerFooterText}>Valid till {formatExpiryLabel(coupon)}</Text>
        </View>
      </View>
    </Pressable>
  );
}

export default function MarketplaceScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [coupons, setCoupons] = useState(() => getScreenCache("marketplace_coupons_All", []));
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [expiryFilter, setExpiryFilter] = useState("all");
  const [brandFilter, setBrandFilter] = useState("all");
  const [discountFilter, setDiscountFilter] = useState("all");

  const loadCoupons = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    }

    const cacheKey = `marketplace_coupons_${activeCategory}`;
    const cached = getScreenCache(cacheKey);
    if (cached && !isRefresh) {
      setCoupons(cached);
    }

    try {
      const params = {
        category: activeCategory === "All" ? undefined : activeCategory
      };

      const couponRes = await api.get("/coupons", { params });
      const nextCoupons = couponRes.data.coupons || [];
      setScreenCache(cacheKey, nextCoupons);
      setCoupons(nextCoupons);
    } catch {
      if (!cached) {
        setCoupons([]);
      }
    } finally {
      setRefreshing(false);
    }
  }, [activeCategory]);

  useFocusEffect(
    useCallback(() => {
      loadCoupons(false);
    }, [loadCoupons])
  );

  const categoryTabs = useMemo(() => {
    const dynamic = [...new Set(coupons.flatMap((coupon) => coupon.categories || []))].filter(Boolean);
    return [...new Set([...fallbackCategories, ...dynamic])];
  }, [coupons]);

  const brandOptions = useMemo(
    () => ["all", ...new Set(coupons.map((coupon) => String(coupon.platformName || "").trim()).filter(Boolean))],
    [coupons]
  );

  const filteredCoupons = useMemo(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const sevenDaysFromNow = new Date(now);
    sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);
    const searchValue = search.trim().toLowerCase();

    return coupons.filter((coupon) => {
      const couponSearchText = [coupon.platformName, coupon.title, coupon.description, ...(coupon.categories || [])]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      if (searchValue && !couponSearchText.includes(searchValue)) {
        return false;
      }

      if (brandFilter !== "all" && String(coupon.platformName || "").trim().toLowerCase() !== brandFilter.toLowerCase()) {
        return false;
      }

      const discountPercent = getDiscountPercent(coupon);
      if (discountFilter === "50" && discountPercent < 50) return false;
      if (discountFilter === "70" && discountPercent < 70) return false;
      if (discountFilter === "30" && discountPercent < 30) return false;

      if (expiryFilter !== "all") {
        if (!coupon.expiryDate) return false;
        const expiryDate = new Date(coupon.expiryDate);
        expiryDate.setHours(0, 0, 0, 0);
        if (expiryFilter === "today" && expiryDate.getTime() !== now.getTime()) return false;
        if (expiryFilter === "7days" && (expiryDate < now || expiryDate > sevenDaysFromNow)) return false;
      }

      return true;
    });
  }, [brandFilter, coupons, discountFilter, expiryFilter, search]);

  const newlyAddedCoupons = useMemo(() => filteredCoupons.slice(0, 6), [filteredCoupons]);

  const clearFilters = () => {
    setExpiryFilter("all");
    setBrandFilter("all");
    setDiscountFilter("all");
    setSearch("");
  };

  return (
    <View style={styles.page}>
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
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadCoupons(true)} colors={[colors.primary]} tintColor={colors.primary} />}
      >
        <View style={styles.heroBanner}>
          <View style={styles.heroContent}>
            <Text style={styles.heroEyebrow}>Buy Coupons</Text>
            <Text style={styles.heroTitle}>Find Verified Deals From Real Sellers</Text>
            <Text style={styles.heroBody}>Search the best coupon offers, compare discounts, and unlock trusted savings across your favorite brands.</Text>
            <View style={styles.heroBadgeRow}>
              {marketingContent.trustBadges.slice(0, 2).map((badge) => (
                <View key={badge} style={styles.heroBadgePill}>
                  <Text style={styles.heroBadgeText}>{badge}</Text>
                </View>
              ))}
            </View>
          </View>
          <View style={styles.heroVisual}>
            <View style={styles.heroGift}>
              <Ionicons name="gift" size={rs(34)} color={colors.inverseText} />
            </View>
            <View style={styles.heroTicket}>
              <Ionicons name="pricetag" size={rs(48)} color={colors.inverseText} />
            </View>
          </View>
        </View>

        <View style={styles.searchWrap}>
          <Ionicons name="search" size={sizes.iconMd} color={colors.muted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search brands, categories or offers..."
            placeholderTextColor={colors.placeholder}
            style={styles.searchInput}
          />
          <Pressable style={[styles.filterButton, filtersOpen && styles.filterButtonActive]} onPress={() => setFiltersOpen((current) => !current)}>
            <Ionicons name="options-outline" size={sizes.iconSm} color={filtersOpen ? colors.inverseText : colors.primary} />
            <Text style={[styles.filterButtonText, filtersOpen && styles.filterButtonTextActive]}>Filter</Text>
          </Pressable>
        </View>

        <Pressable style={styles.sellerDirectoryButton} onPress={() => navigation.navigate("SellerDirectory")}>
          <Ionicons name="shield-checkmark-outline" size={sizes.iconSm} color={colors.primary} />
          <Text style={styles.sellerDirectoryButtonText}>Search seller profiles</Text>
        </Pressable>

        {filtersOpen ? (
          <View style={styles.filterPanel}>
            <View style={styles.filterPanelHeader}>
              <Text style={styles.filterPanelTitle}>Find best coupons</Text>
              <Pressable onPress={clearFilters}>
                <Text style={styles.clearFilterText}>Clear all</Text>
              </Pressable>
            </View>

            <Text style={styles.filterLabel}>Valid Till</Text>
            <View style={styles.filterChipRow}>
              {[
                { key: "all", label: "All" },
                { key: "today", label: "Today" },
                { key: "7days", label: "Next 7 Days" }
              ].map((item) => (
                <Pressable
                  key={item.key}
                  style={[styles.filterChip, expiryFilter === item.key && styles.filterChipActive]}
                  onPress={() => setExpiryFilter(item.key)}
                >
                  <Text style={[styles.filterChipText, expiryFilter === item.key && styles.filterChipTextActive]}>{item.label}</Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.filterLabel}>Company</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterChipRow}>
              {brandOptions.map((brand) => {
                const label = brand === "all" ? "All" : brand;
                const active = brandFilter === brand;
                return (
                  <Pressable key={brand} style={[styles.filterChip, active && styles.filterChipActive]} onPress={() => setBrandFilter(brand)}>
                    <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>{label}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Text style={styles.filterLabel}>Discount</Text>
            <View style={styles.filterChipRow}>
              {[
                { key: "all", label: "All" },
                { key: "30", label: "30%+" },
                { key: "50", label: "50%+" },
                { key: "70", label: "70%+" }
              ].map((item) => (
                <Pressable
                  key={item.key}
                  style={[styles.filterChip, discountFilter === item.key && styles.filterChipActive]}
                  onPress={() => setDiscountFilter(item.key)}
                >
                  <Text style={[styles.filterChipText, discountFilter === item.key && styles.filterChipTextActive]}>{item.label}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryRow}>
          {categoryTabs.map((category) => (
            <CategoryChip key={category} label={category} active={activeCategory === category} onPress={() => setActiveCategory(category)} />
          ))}
        </ScrollView>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Newly Added Coupons</Text>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalCards}>
          {newlyAddedCoupons.map((coupon) => (
            <CouponMiniCard key={coupon._id} coupon={coupon} onPress={() => navigation.navigate("CouponDetail", { couponId: coupon._id })} />
          ))}
          {!newlyAddedCoupons.length ? <Text style={styles.emptyText}>No coupons found for this category.</Text> : null}
        </ScrollView>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>All Coupons</Text>
        </View>

        <View style={styles.offerCardGrid}>
          {filteredCoupons.map((coupon) => (
            <OfferCard key={coupon._id} coupon={coupon} onPress={() => navigation.navigate("CouponDetail", { couponId: coupon._id })} />
          ))}
          {!filteredCoupons.length ? <Text style={styles.emptyText}>No offers available for the selected filters.</Text> : null}
        </View>
      </ScrollView>
    </View>
  );
}

const MINI_CARD_WIDTH = Math.min(rs(218), Math.round(SCREEN_WIDTH * 0.66));

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: colors.bg
  },
  scrollContent: {
    gap: layout.cardGap
  },
  searchWrap: {
    minHeight: layout.inputHeight,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    backgroundColor: colors.card,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: padding.inputX,
    gap: spacing.xs
  },
  searchInput: {
    flex: 1,
    color: colors.text,
    fontSize: fontSize.base,
    paddingVertical: 0
  },
  filterButton: {
    minHeight: rs(32),
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: padding.chipX,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.primarySoft
  },
  filterButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary
  },
  filterButtonText: {
    color: colors.primary,
    fontSize: fontSize.xs,
    fontWeight: "800"
  },
  filterButtonTextActive: {
    color: colors.inverseText
  },
  heroBanner: {
    borderRadius: radius.xl,
    padding: layout.cardPadding,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.borderLight,
    gap: spacing.sm
  },
  heroContent: {
    minWidth: 0
  },
  heroEyebrow: {
    color: colors.primary,
    fontSize: fontSize.sm,
    fontWeight: "800"
  },
  heroTitle: {
    marginTop: spacing.xxs,
    color: colors.text,
    fontSize: fontSize.heading,
    lineHeight: rs(28),
    fontWeight: "900"
  },
  heroBody: {
    marginTop: spacing.xs,
    color: colors.muted,
    fontSize: fontSize.base,
    lineHeight: rs(20)
  },
  heroBadgeRow: {
    marginTop: spacing.sm,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs
  },
  heroBadgePill: {
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: padding.chipX,
    paddingVertical: padding.chipY - 1
  },
  heroBadgeText: {
    color: colors.primary,
    fontSize: fontSize.xs,
    fontWeight: "800"
  },
  heroVisual: {
    width: rs(136),
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    minHeight: rs(104)
  },
  heroGift: {
    position: "absolute",
    left: 6,
    bottom: 14,
    width: rs(48),
    height: rs(48),
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center"
  },
  heroTicket: {
    width: rs(92),
    height: rs(92),
    borderRadius: radius.xl,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    transform: [{ rotate: "-10deg" }]
  },
  categoryRow: {
    paddingVertical: spacing.xs,
    gap: spacing.xs
  },
  sellerDirectoryButton: {
    minHeight: buttons.heightSm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs
  },
  sellerDirectoryButtonText: {
    color: colors.primary,
    fontSize: fontSize.base,
    fontWeight: "800"
  },
  filterPanel: {
    padding: layout.cardPaddingCompact,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.borderLight,
    gap: spacing.xs
  },
  filterPanelHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  filterPanelTitle: {
    color: colors.text,
    fontSize: fontSize.lg,
    fontWeight: "800"
  },
  clearFilterText: {
    color: colors.primary,
    fontSize: fontSize.sm,
    fontWeight: "800"
  },
  filterLabel: {
    color: colors.textSecondary,
    fontSize: fontSize.sm,
    fontWeight: "800",
    marginTop: 2
  },
  filterChipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs
  },
  filterChip: {
    minHeight: rs(32),
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderNeutral,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: padding.chipX
  },
  filterChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary
  },
  filterChipText: {
    color: colors.textSecondary,
    fontSize: fontSize.xs,
    fontWeight: "700"
  },
  filterChipTextActive: {
    color: colors.inverseText
  },
  categoryChip: {
    width: rs(82),
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    borderWidth: 1,
    borderColor: colors.borderLight,
    alignItems: "center",
    gap: spacing.xs
  },
  categoryChipActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft
  },
  categoryIconWrap: {
    width: rs(42),
    height: rs(42),
    borderRadius: rs(21),
    alignItems: "center",
    justifyContent: "center"
  },
  categoryChipText: {
    textAlign: "center",
    color: colors.text,
    fontSize: fontSize.xs,
    fontWeight: "700"
  },
  categoryChipTextActive: {
    color: colors.primary
  },
  sectionHeader: {
    marginTop: spacing.xxs,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  sectionTitle: {
    color: colors.text,
    fontSize: fontSize.xl,
    fontWeight: "900"
  },
  horizontalCards: {
    gap: spacing.sm,
    paddingBottom: spacing.xxs
  },
  couponMiniCard: {
    width: MINI_CARD_WIDTH,
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: layout.cardPaddingCompact
  },
  couponMiniCoverImage: {
    width: "100%",
    height: rs(90),
    borderRadius: radius.md,
    marginBottom: spacing.xs,
    backgroundColor: colors.card
  },
  couponMiniLogo: {
    width: rs(36),
    height: rs(36),
    borderRadius: radius.sm,
    alignItems: "center",
    justifyContent: "center"
  },
  couponMiniLogoText: {
    fontWeight: "900",
    fontSize: fontSize.sm
  },
  couponMiniBrand: {
    marginTop: spacing.xs,
    fontSize: fontSize.xs,
    fontWeight: "800"
  },
  couponMiniTitle: {
    marginTop: spacing.xxs,
    color: colors.text,
    fontSize: fontSize.lg,
    fontWeight: "900"
  },
  couponMiniSubtitle: {
    marginTop: 3,
    color: colors.textSecondary,
    fontSize: fontSize.sm,
    lineHeight: rs(18)
  },
  codePill: {
    marginTop: spacing.sm,
    minHeight: rs(36),
    borderRadius: radius.sm,
    borderWidth: 1,
    backgroundColor: colors.bgAlt,
    paddingHorizontal: padding.chipX,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.xs
  },
  codePillText: {
    fontWeight: "800",
    fontSize: fontSize.xs,
    flex: 1
  },
  sellerMetaText: {
    marginTop: spacing.xs,
    color: colors.textSecondary,
    fontSize: fontSize.xs,
    fontWeight: "700",
    textAlign: "center"
  },
  couponMetaRow: {
    marginTop: spacing.xs,
    gap: spacing.xs
  },
  couponMetaText: {
    color: colors.muted,
    fontSize: fontSize.xs,
    fontWeight: "600"
  },
  totalSavingPill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryTint,
    paddingHorizontal: padding.chipX,
    paddingVertical: padding.chipY - 1
  },
  totalSavingPillLarge: {
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryTint,
    paddingHorizontal: padding.chipX + 2,
    paddingVertical: padding.chipY
  },
  totalSavingPillText: {
    color: colors.primaryDark,
    fontSize: fontSize.xs,
    fontWeight: "800"
  },
  buyNowSoftButton: {
    marginTop: spacing.sm,
    minHeight: buttons.heightSm,
    borderRadius: buttons.radius,
    alignItems: "center",
    justifyContent: "center"
  },
  buyNowSoftButtonText: {
    color: buttons.primaryText,
    fontSize: fontSize.base,
    fontWeight: "800"
  },
  offerCardGrid: {
    gap: layout.cardGap
  },
  offerCard: {
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: layout.cardPadding,
    gap: spacing.xs + 2,
    overflow: "hidden",
    ...shadows.card
  },
  offerGlow: {
    position: "absolute",
    top: -18,
    left: -12,
    width: rs(112),
    height: rs(112),
    borderRadius: rs(56),
    opacity: 0.5
  },
  offerTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  verifiedPill: {
    paddingHorizontal: padding.chipX,
    paddingVertical: padding.chipY - 1,
    borderRadius: radius.pill
  },
  verifiedPillText: {
    fontSize: fontSize.xxs,
    fontWeight: "900",
    letterSpacing: 1.1
  },
  offerWishButton: {
    width: rs(36),
    height: rs(36),
    borderRadius: rs(18),
    backgroundColor: "rgba(255,255,255,0.85)",
    borderWidth: 1,
    borderColor: colors.borderNeutral,
    alignItems: "center",
    justifyContent: "center"
  },
  offerBrandCenter: {
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    paddingTop: 2
  },
  offerMediaWrap: {
    borderRadius: radius.lg,
    overflow: "hidden",
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.75)"
  },
  offerCoverImage: {
    width: "100%",
    height: rs(130),
    backgroundColor: colors.card
  },
  offerBrandLogo: {
    width: rs(46),
    height: rs(46),
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center"
  },
  offerBrandLogoText: {
    fontWeight: "900",
    fontSize: fontSize.lg
  },
  offerBrandWordmark: {
    fontSize: fontSize.xl,
    fontWeight: "900",
    textAlign: "center"
  },
  offerHeadline: {
    color: colors.text,
    fontSize: fontSize.title,
    lineHeight: rs(25),
    fontWeight: "900",
    textAlign: "center"
  },
  offerDescription: {
    color: colors.muted,
    fontSize: fontSize.base,
    textAlign: "center"
  },
  offerTagRow: {
    flexDirection: "row",
    justifyContent: "center",
    flexWrap: "wrap",
    gap: spacing.xs
  },
  offerTag: {
    borderRadius: radius.pill,
    paddingHorizontal: padding.chipX,
    paddingVertical: padding.chipY - 1
  },
  offerTagText: {
    fontSize: fontSize.xxs,
    fontWeight: "900",
    letterSpacing: 1
  },
  offerPriceRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "center",
    gap: spacing.sm,
    flexWrap: "wrap"
  },
  offerSellingPrice: {
    color: colors.primary,
    fontSize: fontSize.heading,
    lineHeight: rs(28),
    fontWeight: "900"
  },
  offerOriginalPrice: {
    color: colors.placeholder,
    fontSize: fontSize.lg,
    fontWeight: "700",
    textDecorationLine: "line-through",
    paddingBottom: 2
  },
  offerCodeBox: {
    minHeight: rs(44),
    borderRadius: radius.md,
    borderWidth: 1,
    backgroundColor: colors.card,
    paddingHorizontal: padding.inputX,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.xs
  },
  offerCodeText: {
    color: colors.textSecondary,
    fontSize: fontSize.sm,
    fontWeight: "700",
    flex: 1,
    textAlign: "center"
  },
  buyNowPrimaryButton: {
    minHeight: buttons.height,
    borderRadius: buttons.radius,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: spacing.xs
  },
  buyNowPrimaryText: {
    color: buttons.primaryText,
    fontSize: buttons.fontSizeLg,
    fontWeight: "800"
  },
  offerFooterRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: spacing.xs,
    flexWrap: "wrap"
  },
  offerFooterItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5
  },
  offerFooterText: {
    color: colors.muted,
    fontSize: fontSize.xs,
    fontWeight: "600"
  },
  emptyText: {
    color: colors.muted,
    fontSize: fontSize.sm,
    lineHeight: rs(18),
    paddingVertical: spacing.xs
  }
});
