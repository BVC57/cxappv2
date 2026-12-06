import { useCallback, useEffect, useState } from "react";
import { Text, StyleSheet, View } from "react-native";
import Toast from "react-native-toast-message";
import { Screen, Card, Field, PrimaryButton } from "../../components/UI";
import { apiGetWithFallback, apiPostWithFallback, extractError } from "../../api/client";
import { colors, fontSize, layout, radius, spacing } from "../../constants/theme";
import { getScreenCache, setScreenCache } from "../../utils/screenCache";

const CACHE_KEY = "rewards_summary";

const formatMoney = (value = 0, currency = "INR") => {
  try {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency }).format(Number(value || 0));
  } catch {
    return `${currency} ${Number(value || 0).toFixed(2)}`;
  }
};

export default function RewardWalletScreen() {
  const cached = getScreenCache(CACHE_KEY, { user: {}, settings: {} });
  const [data, setData] = useState(cached);
  const [coins, setCoins] = useState(String(cached?.settings?.minConversionCoins || 500));
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const response = await apiGetWithFallback("/rewards/summary");
      setScreenCache(CACHE_KEY, response.data);
      setData(response.data);
      setCoins(String(response.data.settings?.minConversionCoins || 500));
    } catch (error) {
      if (isRefresh) Toast.show({ type: "error", text1: extractError(error) });
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load(false);
  }, [load]);

  const rateCoins = Number(data?.settings?.coinConversionRateCoins || 100);
  const rawRateAmount = Number(data?.settings?.coinConversionRateAmount ?? 5);
  const rateAmount = rateCoins === 100 && rawRateAmount === 50 ? 5 : rawRateAmount;
  const minCoins = Number(data?.settings?.minConversionCoins || 500);
  const currency = data?.user?.currency || "INR";
  const numericCoins = Number(coins || 0);
  const estimatedCredit = Number(((numericCoins / rateCoins) * rateAmount).toFixed(2));

  const convert = async () => {
    if (!Number.isFinite(numericCoins) || numericCoins < minCoins) {
      Toast.show({ type: "error", text1: `Minimum ${minCoins} coins required to convert` });
      return;
    }
    if (numericCoins > Number(data?.user?.coinsBalance || 0)) {
      Toast.show({ type: "error", text1: "Insufficient coins balance" });
      return;
    }

    try {
      setSubmitting(true);
      await apiPostWithFallback("/rewards/convert-to-wallet", { coins: numericCoins });
      Toast.show({ type: "success", text1: "Coins converted to wallet" });
      await load(false);
    } catch (error) {
      Toast.show({ type: "error", text1: extractError(error) });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen title="Coupon Wallet" subtitle="Convert coins into checkout credit." onRefresh={() => load(true)} refreshing={refreshing}>
      <Card>
        <Text style={styles.value}>{formatMoney(data?.user?.rewardWalletBalance || 0, currency)}</Text>
        <Text style={styles.meta}>Coins available: {data?.user?.coinsBalance || 0}</Text>
      </Card>
      <Card>
        <View style={styles.ratePill}>
          <Text style={styles.rateText}>
            {rateCoins} coins = {formatMoney(rateAmount, currency)}
          </Text>
          <Text style={styles.meta}>Minimum {minCoins} coins required for convert</Text>
        </View>
        <Field label="Coins to convert (min 500)" value={coins} onChangeText={(val) => setCoins(val.replace(/\D/g, ""))} keyboardType="numeric" />
        <Text style={styles.previewText}>
          You will receive: {formatMoney(Number.isFinite(estimatedCredit) ? estimatedCredit : 0, currency)}
        </Text>
        <PrimaryButton label={submitting ? "Converting" : "Convert Coins"} onPress={convert} loading={submitting} />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  value: { fontSize: fontSize.display, fontWeight: "900", color: colors.text },
  meta: { fontSize: fontSize.sm, color: colors.muted },
  ratePill: {
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.border,
    padding: layout.cardPaddingCompact,
    gap: 2
  },
  rateText: { fontSize: fontSize.lg, fontWeight: "900", color: colors.primaryDark },
  previewText: { fontSize: fontSize.sm, fontWeight: "800", color: colors.primaryDark, marginBottom: spacing.xs }
});
