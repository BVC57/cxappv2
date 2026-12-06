import { useCallback, useEffect, useMemo, useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { api, unwrapApiPayload } from "../../api/client";
import MainAppHeader from "../../components/MainAppHeader";
import { EmptyState } from "../../components/UI";
import { marketingContent } from "../../constants/marketingContent";
import { colors, fontSize, layout, padding, radius, rs, SCREEN_WIDTH, shadows, sizes, spacing } from "../../constants/theme";
import { getScreenCache, setScreenCache } from "../../utils/screenCache";

const CACHE_KEY = "all_blogs_list";

const categoryConfig = [
  { key: "All", label: "All", icon: "grid-outline" },
  { key: "Saving Tips", label: "Saving Tips", icon: "bulb-outline" },
  { key: "Shopping Guide", label: "Shopping Guide", icon: "bag-handle-outline" },
  { key: "Coupons 101", label: "Coupons 101", icon: "pricetag-outline" },
  { key: "News & Updates", label: "News & Updates", icon: "notifications-outline" }
];

const formatDate = (value) => {
  if (!value) return "Draft";
  return new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
};

const sortBlogs = (blogs, sortOrder) =>
  [...blogs].sort((left, right) => {
    const rightDate = new Date(right.publishedAt || right.createdAt || 0).getTime();
    const leftDate = new Date(left.publishedAt || left.createdAt || 0).getTime();
    return sortOrder === "oldest" ? leftDate - rightDate : rightDate - leftDate;
  });

const estimateReadTime = (item) => {
  const sourceText = `${item.title || ""} ${item.excerpt || ""} ${item.content || ""}`.trim();
  const words = sourceText ? sourceText.split(/\s+/).length : 0;
  return `${Math.max(3, Math.ceil(words / 160))} min read`;
};

const inferCategory = (item) => {
  const sourceText = `${item.title || ""} ${item.excerpt || ""} ${item.content || ""}`.toLowerCase();
  if (sourceText.match(/guide|shop|shopping|compare|best deal|buy/)) return "Shopping Guide";
  if (sourceText.match(/news|update|alert|launch|latest|brand/)) return "News & Updates";
  if (sourceText.match(/promo|coupon code|what are|how do|code|discount/)) return "Coupons 101";
  return "Saving Tips";
};

function BlogIllustration() {
  return (
    <View style={styles.heroArt}>
      <View style={styles.heroPaper}>
        <View style={styles.heroPaperTop} />
        <Text style={styles.heroPaperText}>BLOG</Text>
        <View style={styles.heroLineWide} />
        <View style={styles.heroLineWrap}>
          <View style={styles.heroImageBlock} />
          <View style={{ flex: 1, gap: 5 }}>
            <View style={styles.heroLine} />
            <View style={styles.heroLine} />
            <View style={[styles.heroLine, { width: "75%" }]} />
          </View>
        </View>
      </View>
      <View style={styles.heroLeafOne} />
      <View style={styles.heroLeafTwo} />
      <View style={styles.heroCup} />
      <View style={styles.heroSearchBubble}>
        <Ionicons name="chatbubble-ellipses" size={sizes.iconSm} color={colors.primary} />
      </View>
      <View style={styles.heroPen} />
    </View>
  );
}

function BlogVisual({ item }) {
  if (item.coverImage) {
    return (
      <View style={styles.cardImage}>
        <Image source={{ uri: item.coverImage }} style={StyleSheet.absoluteFillObject} resizeMode="cover" />
      </View>
    );
  }

  return (
    <View style={styles.cardFallback}>
      <Ionicons name="pricetag" size={rs(36)} color={colors.primary} />
    </View>
  );
}

export default function AllBlogsScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const [blogs, setBlogs] = useState(() => getScreenCache(CACHE_KEY, []));
  const [hasLoaded, setHasLoaded] = useState(() => getScreenCache(CACHE_KEY) !== null);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [sortOrder, setSortOrder] = useState("newest");
  const [searchValue, setSearchValue] = useState("");
  const [savedBlogs, setSavedBlogs] = useState({});

  const loadBlogs = useCallback(async () => {
    try {
      const response = await api.get("/blogs");
      const payload = unwrapApiPayload(response);
      const next = Array.isArray(payload.blogs) ? payload.blogs : [];
      setScreenCache(CACHE_KEY, next);
      setBlogs(next);
    } catch {
      // Keep cached blogs
    } finally {
      setHasLoaded(true);
    }
  }, []);

  useEffect(() => {
    loadBlogs();
  }, [loadBlogs]);

  useFocusEffect(
    useCallback(() => {
      loadBlogs();
    }, [loadBlogs])
  );

  const preparedBlogs = useMemo(
    () =>
      blogs.map((item) => ({
        ...item,
        derivedCategory: inferCategory(item),
        readTime: estimateReadTime(item)
      })),
    [blogs]
  );

  const visibleBlogs = useMemo(() => {
    const normalizedQuery = searchValue.trim().toLowerCase();

    return sortBlogs(
      preparedBlogs.filter((item) => {
        const categoryMatch = selectedCategory === "All" || item.derivedCategory === selectedCategory;
        const searchMatch =
          !normalizedQuery ||
          `${item.title || ""} ${item.excerpt || ""} ${item.content || ""} ${item.authorName || ""}`
            .toLowerCase()
            .includes(normalizedQuery);

        return categoryMatch && searchMatch;
      }),
      sortOrder
    );
  }, [preparedBlogs, searchValue, selectedCategory, sortOrder]);

  const toggleSaved = (id) => {
    setSavedBlogs((current) => ({ ...current, [id]: !current[id] }));
  };

  return (
    <View style={styles.page}>
      <MainAppHeader title="Blogs" />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingLeft: Math.max(insets.left, layout.screenPaddingX),
            paddingRight: Math.max(insets.right, layout.screenPaddingX),
            paddingTop: layout.screenGapTop,
            paddingBottom: Math.max(insets.bottom, 0) + layout.screenGapBottom
          }
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.searchWrap}>
          <Ionicons name="search-outline" size={sizes.iconSm} color={colors.placeholder} />
          <TextInput
            value={searchValue}
            onChangeText={setSearchValue}
            placeholder="Search blogs"
            placeholderTextColor={colors.placeholder}
            style={styles.searchInput}
          />
        </View>

        <View style={styles.heroCard}>
          <View style={styles.heroContent}>
            <Text style={styles.heroEyebrow}>CouponX Blog</Text>
            <Text style={styles.heroTitle}>Tips, Guides, and Insights to Help You Save More</Text>
            <Text style={styles.heroSubtitle}>{marketingContent.shortDescription}</Text>
          </View>
          <BlogIllustration />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryRow}>
          {categoryConfig.map((category) => {
            const active = category.key === selectedCategory;
            return (
              <Pressable key={category.key} style={[styles.categoryChip, active && styles.categoryChipActive]} onPress={() => setSelectedCategory(category.key)}>
                <Ionicons name={category.icon} size={sizes.iconSm} color={active ? colors.inverseText : colors.primary} />
                <Text style={[styles.categoryChipText, active && styles.categoryChipTextActive]}>{category.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>All Blogs</Text>
          <Pressable style={styles.sortWrap} onPress={() => setSortOrder((current) => (current === "newest" ? "oldest" : "newest"))}>
            <Text style={styles.sortLabel}>Sort by</Text>
            <Text style={styles.sortValue}>{sortOrder === "newest" ? "Newest" : "Oldest"}</Text>
            <Ionicons name="chevron-down" size={sizes.iconSm} color={colors.primary} />
          </Pressable>
        </View>

        {visibleBlogs.length ? (
          <View style={styles.blogList}>
            {visibleBlogs.map((item) => (
              <Pressable key={item._id} style={styles.blogCard} onPress={() => navigation.navigate("BlogDetail", { slug: item.slug, title: item.title })}>
                <BlogVisual item={item} />

                <View style={styles.blogContent}>
                  <View style={styles.blogTopRow}>
                    <Text style={styles.blogCategory}>{item.derivedCategory}</Text>
                    <Pressable style={styles.bookmarkButton} onPress={() => toggleSaved(item._id)}>
                      <Ionicons name={savedBlogs[item._id] ? "bookmark" : "bookmark-outline"} size={sizes.iconMd} color={savedBlogs[item._id] ? colors.primary : colors.muted} />
                    </Pressable>
                  </View>

                  <Text style={styles.blogTitle} numberOfLines={2}>
                    {item.title}
                  </Text>
                  <Text style={styles.blogExcerpt} numberOfLines={3}>
                    {item.excerpt}
                  </Text>

                  <View style={styles.metaRow}>
                    <View style={styles.metaItem}>
                      <Ionicons name="calendar-outline" size={sizes.iconXs} color={colors.muted} />
                      <Text style={styles.metaText}>{formatDate(item.publishedAt || item.createdAt)}</Text>
                    </View>
                    <View style={styles.metaItem}>
                      <Ionicons name="time-outline" size={sizes.iconXs} color={colors.muted} />
                      <Text style={styles.metaText}>{item.readTime}</Text>
                    </View>
                  </View>
                </View>
              </Pressable>
            ))}
          </View>
        ) : hasLoaded ? (
          <EmptyState title="No blog posts found" description="Try another category or search term. Published admin blog posts will appear here." />
        ) : null}
      </ScrollView>
    </View>
  );
}

const BLOG_THUMB_SIZE = Math.min(rs(96), Math.round(SCREEN_WIDTH * 0.25));

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bgAlt },
  scrollContent: { gap: layout.cardGap },
  searchWrap: {
    minHeight: layout.inputHeight,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.borderLight,
    paddingHorizontal: padding.inputX,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs
  },
  searchInput: { flex: 1, color: colors.text, fontSize: fontSize.base, paddingVertical: 0 },
  heroCard: { borderRadius: radius.xl, overflow: "hidden", backgroundColor: colors.card, borderWidth: 1, borderColor: colors.borderLight, padding: layout.cardPadding, gap: spacing.sm },
  heroContent: { minWidth: 0 },
  heroEyebrow: { color: colors.primary, fontSize: fontSize.xs, fontWeight: "900", letterSpacing: 1 },
  heroTitle: { marginTop: 4, color: colors.text, fontSize: fontSize.heading, lineHeight: rs(28), fontWeight: "900" },
  heroSubtitle: { marginTop: spacing.xs, color: colors.muted, fontSize: fontSize.base, lineHeight: rs(20) },
  heroArt: { width: rs(140), height: rs(110), position: "relative", alignItems: "center", justifyContent: "center", alignSelf: "center" },
  heroPaper: { width: rs(80), height: rs(96), borderRadius: radius.md, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.primaryTint, paddingTop: rs(14), paddingHorizontal: rs(8), ...shadows.soft },
  heroPaperTop: { position: "absolute", top: 0, left: 0, right: 0, height: rs(12), backgroundColor: colors.primary, borderTopLeftRadius: radius.md, borderTopRightRadius: radius.md },
  heroPaperText: { textAlign: "center", color: colors.primary, fontSize: fontSize.sm, fontWeight: "900" },
  heroLineWide: { height: rs(6), borderRadius: 3, backgroundColor: colors.primarySoft, marginTop: spacing.xs },
  heroLineWrap: { flexDirection: "row", gap: 6, marginTop: spacing.xs },
  heroImageBlock: { width: rs(20), height: rs(20), borderRadius: 6, backgroundColor: colors.primaryTint },
  heroLine: { height: 5, borderRadius: 3, backgroundColor: colors.primarySoft, width: "100%" },
  heroLeafOne: { position: "absolute", left: rs(12), top: rs(32), width: rs(22), height: rs(42), borderRadius: radius.md, backgroundColor: colors.primaryBorder, transform: [{ rotate: "-32deg" }] },
  heroLeafTwo: { position: "absolute", left: rs(28), top: rs(44), width: rs(16), height: rs(28), borderRadius: radius.sm, backgroundColor: "#86efac", transform: [{ rotate: "-10deg" }] },
  heroCup: { position: "absolute", right: 2, bottom: 8, width: rs(34), height: rs(28), borderBottomLeftRadius: radius.md, borderBottomRightRadius: radius.md, borderTopLeftRadius: radius.xs, borderTopRightRadius: radius.xs, backgroundColor: "#4ade80" },
  heroSearchBubble: { position: "absolute", right: rs(22), top: rs(10), width: rs(28), height: rs(28), borderRadius: rs(14), backgroundColor: colors.primaryTint, alignItems: "center", justifyContent: "center" },
  heroPen: { position: "absolute", right: rs(40), bottom: rs(20), width: rs(8), height: rs(34), borderRadius: 4, backgroundColor: colors.primary, transform: [{ rotate: "28deg" }] },
  categoryRow: { gap: spacing.xs },
  categoryChip: { minHeight: rs(42), paddingHorizontal: padding.card, borderRadius: radius.lg, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.borderLight, flexDirection: "row", alignItems: "center", gap: spacing.xs },
  categoryChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  categoryChipText: { color: colors.text, fontSize: fontSize.sm, fontWeight: "700" },
  categoryChipTextActive: { color: colors.inverseText },
  sectionHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  sectionTitle: { color: colors.text, fontSize: fontSize.xl, fontWeight: "900" },
  sortWrap: { flexDirection: "row", alignItems: "center", gap: 5 },
  sortLabel: { color: colors.muted, fontSize: fontSize.sm, fontWeight: "600" },
  sortValue: { color: colors.primary, fontSize: fontSize.sm, fontWeight: "800" },
  blogList: { gap: layout.cardGap },
  blogCard: { borderRadius: radius.xl, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.borderLight, padding: layout.cardPaddingCompact, flexDirection: "row", gap: spacing.sm, ...shadows.soft },
  cardImage: { width: BLOG_THUMB_SIZE, height: BLOG_THUMB_SIZE, borderRadius: radius.md, overflow: "hidden" },
  cardFallback: { width: BLOG_THUMB_SIZE, height: BLOG_THUMB_SIZE, borderRadius: radius.md, backgroundColor: colors.primarySoft, borderWidth: 1, borderColor: colors.primaryTint, alignItems: "center", justifyContent: "center" },
  blogContent: { flex: 1, minWidth: 0 },
  blogTopRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: spacing.xs },
  blogCategory: { color: colors.primary, fontSize: fontSize.xs, fontWeight: "800" },
  bookmarkButton: { paddingLeft: spacing.xs, paddingBottom: 2 },
  blogTitle: { marginTop: 3, color: colors.text, fontSize: fontSize.lg, lineHeight: rs(21), fontWeight: "900" },
  blogExcerpt: { marginTop: 4, color: colors.muted, fontSize: fontSize.sm, lineHeight: rs(18) },
  metaRow: { marginTop: spacing.xs, flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  metaText: { color: colors.muted, fontSize: fontSize.xs, fontWeight: "500" }
});
