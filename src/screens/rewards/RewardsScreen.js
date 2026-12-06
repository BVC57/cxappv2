import { useCallback, useEffect, useState } from "react";
import { Text, StyleSheet } from "react-native";
import Toast from "react-native-toast-message";
import { Screen, Card } from "../../components/UI";
import { apiGetWithFallback, apiPostWithFallback, extractError } from "../../api/client";
import { colors, fontSize } from "../../constants/theme";
import RewardSpinWheel from "../../components/RewardSpinWheel";
import { getScreenCache, setScreenCache } from "../../utils/screenCache";

const CACHE_KEY = "rewards_summary";

const formatMoney = (value = 0, currency = "INR") => {
  try {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency }).format(Number(value || 0));
  } catch {
    return `${currency} ${Number(value || 0).toFixed(2)}`;
  }
};

export default function RewardsScreen() {
  const [data, setData] = useState(() => getScreenCache(CACHE_KEY, { user: {}, spinStatus: {}, settings: {} }));
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const response = await apiGetWithFallback("/rewards/summary");
      setScreenCache(CACHE_KEY, response.data);
      setData(response.data);
    } catch (error) {
      if (isRefresh) Toast.show({ type: "error", text1: extractError(error) });
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load(false);
  }, [load]);

  const spin = async () => {
    try {
      const response = await apiPostWithFallback("/rewards/spin", {});
      if (response.data?.alreadySpun) {
        await load(false);
        Toast.show({ type: "info", text1: "You already used today's spin" });
        return { reward: null };
      }
      return { reward: response.data.reward || null };
    } catch (error) {
      const message = extractError(error);
      Toast.show({ type: "error", text1: message });
      return { reward: null, error: message };
    }
  };

  const handleSpinApplied = async (reward) => {
    Toast.show({ type: "success", text1: reward?.coins ? `You won ${reward.coins} coins` : reward?.label || "Spin completed" });
    await load(false);
  };

  return (
    <Screen title="Rewards" subtitle="CouponX coins, daily spin, and reward wallet overview." onRefresh={() => load(true)} refreshing={refreshing}>
      <Card>
        <Text style={styles.kicker}>CouponX Coins</Text>
        <Text style={styles.value}>{Number(data?.user?.coinsBalance || 0).toLocaleString("en-IN")}</Text>
        <Text style={styles.meta}>Lifetime earned {Number(data?.user?.lifetimeCoinsEarned || 0).toLocaleString("en-IN")}</Text>
      </Card>
      <Card>
        <Text style={styles.kicker}>Coupon Wallet</Text>
        <Text style={styles.value}>{formatMoney(data?.user?.rewardWalletBalance || 0, data?.user?.currency || "INR")}</Text>
        <Text style={styles.meta}>Used only for coupon checkout.</Text>
      </Card>
      <RewardSpinWheel
        spinStatus={data?.spinStatus}
        spinRewards={data?.settings?.spinRewards}
        lastReward={data?.spinStatus?.todaySpin}
        onSpin={spin}
        onRewardApplied={handleSpinApplied}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  kicker: { fontSize: fontSize.xs, fontWeight: "800", color: colors.primary, textTransform: "uppercase", letterSpacing: 1.1 },
  value: { fontSize: fontSize.display, fontWeight: "900", color: colors.text },
  meta: { fontSize: fontSize.base, color: colors.muted }
});
