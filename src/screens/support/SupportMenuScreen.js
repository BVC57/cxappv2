import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useAuth } from "../../auth/AuthContext";
import MainAppHeader from "../../components/MainAppHeader";
import { marketingContent } from "../../constants/marketingContent";
import { colors, fontSize, layout, padding, radius, rs, shadows, sizes, spacing } from "../../constants/theme";

const menuItems = [
  { label: "My Profile", description: "Update your profile, trust score and account details.", icon: "person-circle-outline", screen: "Profile" },
  { label: "My Orders", description: "View all purchased coupon orders.", icon: "bag-handle-outline", screen: "Orders" },
  { label: "Listed Coupons", description: "See your active and sold coupon listings.", icon: "pricetags-outline", screen: "ListedCoupons" },
  { label: "Payments", description: "Open wallet, transactions and earnings.", icon: "card-outline", screen: "Payments" },
  { label: "Notifications", description: "Read all platform alerts and updates.", icon: "notifications-outline", screen: "Notifications" },
  { label: "Withdraw", description: "Manage payout requests and history.", icon: "wallet-outline", screen: "Withdraw" },
  { label: "Rewards", description: "View coins, daily spin and reward level.", icon: "gift-outline", screen: "Rewards" },
  { label: "Coupon Wallet", description: "Convert coins into checkout wallet credit.", icon: "wallet-outline", screen: "RewardWallet" },
  { label: "Missions", description: "Track and claim Coupon Hunt missions.", icon: "rocket-outline", screen: "Missions" },
  { label: "Referrals", description: "Share your referral code and track rewards.", icon: "people-outline", screen: "Referrals" },
  { label: "Trust Score", description: "Review trust score and account safety status.", icon: "shield-checkmark-outline", screen: "TrustScore" },
  { label: "Disputes", description: "Track or create dispute related requests.", icon: "alert-circle-outline", screen: "Disputes" },
  { label: "Settings", description: "Adjust your account preferences.", icon: "settings-outline", screen: "Settings" },
  { label: "Blogs", description: "Read CouponX blogs, updates, savings tips and guides.", icon: "book-outline", screen: "AllBlogs" },
  { label: "Search Seller Profiles", description: "Find original seller accounts before you buy a coupon.", icon: "shield-checkmark-outline", screen: "SellerDirectory" },
  { label: "How It Works", description: "Learn how CouponX helps you save more in simple steps.", icon: "help-circle-outline", screen: "StaticPage", params: { pageId: "how-it-works" } },
  { label: "FAQ", description: "Find answers to the most common questions.", icon: "chatbubble-ellipses-outline", screen: "StaticPage", params: { pageId: "faq" } },
  { label: "Privacy Policy", description: "Learn how we collect, use and protect your personal data.", icon: "lock-closed-outline", screen: "StaticPage", params: { pageId: "privacy-policy" } },
  { label: "Terms & Conditions", description: "Read the terms and conditions for using CouponX.", icon: "document-text-outline", screen: "StaticPage", params: { pageId: "terms-of-service" } },
  { label: "Refund Policy", description: "Understand our refund and cancellation policy.", icon: "cash-outline", screen: "StaticPage", params: { pageId: "refund-policy" } },
  { label: "About Us", description: "Know more about CouponX, our mission and our team.", icon: "information-circle-outline", screen: "StaticPage", params: { pageId: "about-us" } },
  { label: "Contact Us", description: "Get in touch with our support team for any help.", icon: "mail-outline", screen: "ContactSupport" }
];

function SupportArtwork() {
  return (
    <View style={styles.heroArt}>
      <View style={styles.questionCircle}>
        <Text style={styles.questionMark}>?</Text>
      </View>
      <View style={[styles.bubble, { top: 12, right: 8 }]}>
        <Ionicons name="chatbubble-ellipses" size={sizes.iconXs} color={colors.primary} />
      </View>
      <View style={[styles.bubble, { bottom: 16, left: 6 }]}>
        <Ionicons name="help" size={sizes.iconXs} color={colors.primary} />
      </View>
      <View style={[styles.bubble, { bottom: 4, right: 28 }]}>
        <Ionicons name="chatbubble-ellipses" size={sizes.iconXs} color={colors.primary} />
      </View>
    </View>
  );
}

export default function SupportMenuScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { signOut } = useAuth();
  const [search, setSearch] = useState("");

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return menuItems;
    return menuItems.filter((item) => `${item.label} ${item.description}`.toLowerCase().includes(query));
  }, [search]);

  const openItem = (item) => {
    navigation.navigate(item.screen, item.params);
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
            paddingBottom: Math.max(insets.bottom, 0) + layout.screenGapBottom
          }
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.searchWrap}>
          <Ionicons name="search" size={sizes.iconSm} color={colors.muted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search menu"
            placeholderTextColor={colors.placeholder}
            style={styles.searchInput}
          />
        </View>

        <View style={styles.heroCard}>
          <View style={styles.heroTextWrap}>
            <Text style={styles.heroTitle}>{marketingContent.heroHeadline}</Text>
            <Text style={styles.heroSubtitle}>{marketingContent.supportCopy}</Text>
          </View>
          <SupportArtwork />
        </View>

        <View style={styles.listWrap}>
          {filteredItems.map((item) => (
            <Pressable key={item.label} style={styles.itemCard} onPress={() => openItem(item)}>
              <View style={styles.itemIconWrap}>
                <Ionicons name={item.icon} size={sizes.iconMd} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.itemTitle}>{item.label}</Text>
                <Text style={styles.itemDescription}>{item.description}</Text>
              </View>
              <Ionicons name="chevron-forward" size={sizes.iconMd} color={colors.text} />
            </Pressable>
          ))}

          <Pressable style={styles.itemCard} onPress={signOut}>
            <View style={[styles.itemIconWrap, { backgroundColor: colors.dangerSoft }]}>
              <Ionicons name="log-out-outline" size={sizes.iconMd} color={colors.danger} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.itemTitle, { color: colors.danger }]}>Logout</Text>
              <Text style={styles.itemDescription}>Sign out from your CouponX mobile account.</Text>
            </View>
            <Ionicons name="chevron-forward" size={sizes.iconMd} color={colors.danger} />
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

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
  heroCard: {
    borderRadius: radius.xl,
    backgroundColor: colors.surfaceSoft,
    borderWidth: 1,
    borderColor: colors.border,
    padding: layout.cardPadding,
    gap: spacing.sm,
    overflow: "hidden"
  },
  heroTextWrap: { minWidth: 0 },
  heroTitle: { color: colors.text, fontSize: fontSize.heading, lineHeight: rs(28), fontWeight: "900" },
  heroSubtitle: { marginTop: spacing.xs, color: colors.muted, fontSize: fontSize.base, lineHeight: rs(20) },
  heroArt: { width: rs(136), height: rs(104), alignItems: "center", justifyContent: "center", alignSelf: "center" },
  questionCircle: {
    width: rs(88),
    height: rs(88),
    borderRadius: rs(44),
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryTint,
    alignItems: "center",
    justifyContent: "center",
    ...shadows.soft
  },
  questionMark: { color: colors.primary, fontSize: rs(44), fontWeight: "900" },
  bubble: { position: "absolute", width: rs(28), height: rs(28), borderRadius: rs(14), backgroundColor: colors.primaryTint, alignItems: "center", justifyContent: "center" },
  listWrap: { gap: layout.cardGap },
  itemCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: layout.cardPaddingCompact,
    borderRadius: radius.xl,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.borderLight,
    ...shadows.soft
  },
  itemIconWrap: { width: rs(44), height: rs(44), borderRadius: radius.md, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" },
  itemTitle: { color: colors.text, fontSize: fontSize.lg, fontWeight: "800" },
  itemDescription: { marginTop: 2, color: colors.muted, fontSize: fontSize.sm, lineHeight: rs(18) }
});
