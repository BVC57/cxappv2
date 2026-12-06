import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { api, resolveUploadUrl } from "../../api/client";
import { Screen, UserAvatar } from "../../components/UI";
import { colors, fontSize, layout, padding, radius, rs, sizes, spacing } from "../../constants/theme";
import { getScreenCache, setScreenCache } from "../../utils/screenCache";

export default function SellerDirectoryScreen({ navigation, route }) {
  const isTab = route?.name === "SellerProfilesTab";
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const cacheKey = `seller_directory_${debouncedSearch}`;
  const [sellers, setSellers] = useState(() => getScreenCache(cacheKey, []));

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let active = true;
    const cached = getScreenCache(`seller_directory_${debouncedSearch}`);
    if (cached) {
      setSellers(cached);
    }

    api
      .get("/users/public/sellers", {
        params: {
          search: debouncedSearch || undefined
        }
      })
      .then(({ data }) => {
        if (active) {
          const next = data.sellers || [];
          setScreenCache(`seller_directory_${debouncedSearch}`, next);
          setSellers(next);
        }
      })
      .catch(() => {
        if (active && !cached) {
          setSellers([]);
        }
      });

    return () => {
      active = false;
    };
  }, [debouncedSearch]);

  return (
    <Screen title="Seller Profiles" subtitle="Search original sellers before you buy." scroll={false} isTab={isTab}>
      <View style={styles.searchWrap}>
        <Ionicons name="search" size={sizes.iconMd} color={colors.muted} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search by seller name or email"
          placeholderTextColor={colors.placeholder}
          style={styles.searchInput}
        />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.listWrap}>
          {sellers.length ? (
            sellers.map((seller) => (
              <Pressable key={seller._id} style={styles.card} onPress={() => navigation.navigate("SellerProfile", { sellerId: seller._id })}>
                <UserAvatar uri={resolveUploadUrl(seller.avatar)} name={seller.name} size={sizes.avatarMd} />
                <View style={styles.cardBody}>
                  <View style={styles.cardTitleRow}>
                    <Text style={styles.cardTitle}>{seller.name}</Text>
                    {seller.isVerifiedSeller ? (
                      <View style={styles.verifiedPill}>
                        <Ionicons name="shield-checkmark" size={sizes.iconXs} color={colors.primary} />
                        <Text style={styles.verifiedText}>Verified</Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={styles.cardMeta}>{seller.emailHint || "Email protected"}</Text>
                  <View style={styles.statRow}>
                    <Text style={styles.statPill}>Trust {seller.trustScore}</Text>
                    <Text style={styles.statPill}>{seller.activeCouponsCount} active</Text>
                    <Text style={styles.statPill}>{seller.soldCouponsCount} sold</Text>
                  </View>
                </View>
              </Pressable>
            ))
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>No seller profiles found</Text>
              <Text style={styles.emptyBody}>Try another seller name or email.</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: spacing.lg,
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
  listWrap: {
    gap: layout.cardGap
  },
  card: {
    borderRadius: radius.xl,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: layout.cardPadding,
    flexDirection: "row",
    gap: spacing.sm
  },
  cardBody: {
    flex: 1,
    minWidth: 0
  },
  cardTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    flexWrap: "wrap"
  },
  cardTitle: {
    color: colors.text,
    fontSize: fontSize.lg,
    fontWeight: "900"
  },
  verifiedPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: padding.chipX,
    paddingVertical: 3,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft
  },
  verifiedText: {
    color: colors.primary,
    fontSize: fontSize.xs,
    fontWeight: "800"
  },
  cardMeta: {
    marginTop: 4,
    color: colors.muted,
    fontSize: fontSize.sm
  },
  statRow: {
    marginTop: spacing.xs,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs
  },
  statPill: {
    color: colors.textSecondary,
    fontSize: fontSize.xs,
    fontWeight: "700",
    backgroundColor: colors.surface,
    paddingHorizontal: padding.chipX,
    paddingVertical: padding.chipY - 1,
    borderRadius: radius.pill
  },
  emptyState: {
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderLight,
    backgroundColor: colors.card,
    padding: layout.cardPadding,
    alignItems: "center"
  },
  emptyTitle: {
    color: colors.text,
    fontSize: fontSize.xl,
    fontWeight: "900"
  },
  emptyBody: {
    marginTop: spacing.xs,
    color: colors.muted,
    fontSize: fontSize.base
  }
});
