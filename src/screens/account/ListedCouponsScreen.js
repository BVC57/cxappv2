import { useCallback, useEffect, useState } from "react";
import { Alert, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import Toast from "react-native-toast-message";
import { api, extractError } from "../../api/client";
import { Card, EmptyState, SecondaryButton, Screen } from "../../components/UI";
import { colors, fontSize, layout, padding, radius, rs, sizes, spacing } from "../../constants/theme";
import { emitAppRefresh, subscribeAppRefresh } from "../../utils/refreshEvents";
import { getScreenCache, setScreenCache } from "../../utils/screenCache";

const CACHE_KEY = "account_listed_coupons";

const formatCurrency = (value = 0, currency = "INR") => {
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 0
    }).format(Number(value || 0));
  } catch {
    return `${currency} ${Number(value || 0).toLocaleString("en-IN")}`;
  }
};

const formatDateTime = (value) =>
  new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit"
  });

const formatLabel = (value, fallback = "Unknown") => {
  if (!value) return fallback;
  return String(value)
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

const resolveStatusTone = (status) => {
  const normalized = String(status || "").toLowerCase();

  if (normalized === "sold") {
    return { bg: colors.dangerSoft, text: colors.dangerText, label: "Sold" };
  }
  if (normalized === "removed") {
    return { bg: colors.dangerSoft, text: "#be123c", label: "Removed" };
  }
  if (normalized === "available") {
    return { bg: colors.primarySoft, text: colors.successText, label: "Available" };
  }
  return { bg: colors.surface, text: colors.textSecondary, label: formatLabel(status) };
};

export default function ListedCouponsScreen() {
  const [items, setItems] = useState(() => getScreenCache(CACHE_KEY, []));
  const [hasLoaded, setHasLoaded] = useState(() => getScreenCache(CACHE_KEY) !== null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const { data } = await api.get("/coupons/my/listed");
      const next = data.coupons || [];
      setScreenCache(CACHE_KEY, next);
      setItems(next);
    } catch {
      // Keep cached items
    } finally {
      setHasLoaded(true);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load(false);
    }, [load])
  );

  useEffect(
    () =>
      subscribeAppRefresh((reason) => {
        if (reason !== "auth_expired") {
          load(false);
        }
      }),
    [load]
  );

  return (
    <Screen title="Listed Coupons" subtitle="Manage your uploaded coupon listings." onRefresh={() => load(true)} refreshing={refreshing}>
      {!items.length && hasLoaded ? (
        <EmptyState title="No listed coupons yet" description="Coupons you submit from mobile or web will appear here." />
      ) : null}

      {items.map((coupon) => {
        const statusTone = resolveStatusTone(coupon.status);

        return (
          <Card key={coupon._id} style={styles.card}>
            <View style={styles.topRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>{coupon.title}</Text>
                <Text style={styles.platform}>{coupon.platformName}</Text>
              </View>
              <View style={styles.priceBadge}>
                <Text style={styles.priceLabel}>Sell Price</Text>
                <Text style={styles.priceValue}>{formatCurrency(coupon.sellingPrice, coupon.currency)}</Text>
              </View>
            </View>

            <View style={styles.metaRow}>
              <View style={[styles.statusChip, { backgroundColor: statusTone.bg }]}>
                <Text style={[styles.statusChipText, { color: statusTone.text }]}>{statusTone.label}</Text>
              </View>
              <View style={styles.amountChip}>
                <Text style={styles.amountChipText}>Coupon Value {formatCurrency(coupon.couponAmount, coupon.currency)}</Text>
              </View>
            </View>

            <View style={styles.infoPanel}>
              <View style={styles.infoRow}>
                <Ionicons name="calendar-outline" size={sizes.iconXs} color={colors.muted} />
                <Text style={styles.infoText}>Listed on {formatDateTime(coupon.createdAt)}</Text>
              </View>
              <View style={styles.infoRow}>
                <Ionicons name="time-outline" size={sizes.iconXs} color={colors.muted} />
                <Text style={styles.infoText}>Expires on {new Date(coupon.expiryDate).toLocaleDateString("en-IN")}</Text>
              </View>
            </View>

            <SecondaryButton
              label="Delete Coupon"
              onPress={() =>
                Alert.alert("Delete coupon", "Do you want to delete this coupon?", [
                  { text: "Cancel", style: "cancel" },
                  {
                    text: "Delete",
                    style: "destructive",
                    onPress: async () => {
                      try {
                        await api.delete(`/coupons/${coupon._id}`);
                        setItems((current) => {
                          const next = (current || []).filter((item) => item._id !== coupon._id);
                          setScreenCache(CACHE_KEY, next);
                          return next;
                        });
                        Toast.show({ type: "success", text1: "Coupon deleted" });
                        emitAppRefresh("coupon_deleted");
                        await load(false);
                      } catch (error) {
                        Toast.show({ type: "error", text1: extractError(error) });
                      }
                    }
                  }
                ])
              }
            />
          </Card>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.sm },
  topRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: spacing.sm },
  title: { color: colors.text, fontSize: fontSize.lg, fontWeight: "900" },
  platform: { marginTop: 2, color: colors.muted, fontSize: fontSize.sm, fontWeight: "600" },
  priceBadge: { borderRadius: radius.md, backgroundColor: colors.primarySoft, paddingHorizontal: padding.chipX, paddingVertical: padding.chipY, alignItems: "flex-end" },
  priceLabel: { color: colors.primaryDark, fontSize: fontSize.xxs, fontWeight: "800", textTransform: "uppercase" },
  priceValue: { marginTop: 2, color: colors.primary, fontSize: fontSize.base, fontWeight: "900" },
  metaRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
  statusChip: { borderRadius: radius.pill, backgroundColor: colors.surface, paddingHorizontal: padding.chipX, paddingVertical: padding.chipY - 1 },
  statusChipText: { fontSize: fontSize.xs, fontWeight: "800" },
  amountChip: { borderRadius: radius.pill, backgroundColor: colors.infoSoft, paddingHorizontal: padding.chipX, paddingVertical: padding.chipY - 1 },
  amountChipText: { color: colors.infoText, fontSize: fontSize.xs, fontWeight: "800" },
  infoPanel: { borderRadius: radius.md, backgroundColor: colors.surface, padding: layout.cardPaddingCompact, gap: spacing.xs },
  infoRow: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  infoText: { flex: 1, color: colors.muted, fontSize: fontSize.xs, lineHeight: rs(17), fontWeight: "600" }
});
