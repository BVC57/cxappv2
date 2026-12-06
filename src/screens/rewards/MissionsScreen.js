import { useCallback, useEffect, useState } from "react";
import { Text, StyleSheet } from "react-native";
import Toast from "react-native-toast-message";
import { Screen, Card, PrimaryButton, EmptyState } from "../../components/UI";
import { apiGetWithFallback, apiPostWithFallback, extractError } from "../../api/client";
import { colors, fontSize } from "../../constants/theme";
import { getScreenCache, setScreenCache } from "../../utils/screenCache";

const CACHE_KEY = "rewards_missions";

export default function MissionsScreen() {
  const [missions, setMissions] = useState(() => getScreenCache(CACHE_KEY, []));
  const [hasLoaded, setHasLoaded] = useState(() => getScreenCache(CACHE_KEY) !== null);
  const [refreshing, setRefreshing] = useState(false);
  const [claimingId, setClaimingId] = useState("");

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const response = await apiGetWithFallback("/missions/my");
      const next = response.data.missions || [];
      setScreenCache(CACHE_KEY, next);
      setMissions(next);
    } catch (error) {
      if (isRefresh) Toast.show({ type: "error", text1: extractError(error) });
    } finally {
      setHasLoaded(true);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load(false);
  }, [load]);

  const claim = async (missionId) => {
    try {
      setClaimingId(missionId);
      await apiPostWithFallback(`/missions/claim/${missionId}`);
      Toast.show({ type: "success", text1: "Mission reward claimed" });
      await load(false);
    } catch (error) {
      Toast.show({ type: "error", text1: extractError(error) });
    } finally {
      setClaimingId("");
    }
  };

  return (
    <Screen title="Missions" subtitle="Complete Coupon Hunt tasks and claim coins." onRefresh={() => load(true)} refreshing={refreshing}>
      {!missions.length && hasLoaded ? (
        <EmptyState title="No missions available" description="New Coupon Hunt missions will appear here." />
      ) : null}
      {missions.map((item) => {
        const mission = item.missionId || item;
        const completed = item.status === "completed";
        const claimed = item.status === "reward_claimed";
        const isClaiming = claimingId === mission._id;
        return (
          <Card key={item._id}>
            <Text style={styles.title}>{mission.title}</Text>
            <Text style={styles.meta}>{mission.description}</Text>
            <Text style={styles.progress}>
              {completed ? (claimed ? "Completed" : "Ready to claim!") : `${Math.max(0, (item.targetCount || 1) - (item.progress || 0))} remaining to claim`}
            </Text>
            <PrimaryButton
              label={claimed ? "Claimed" : isClaiming ? "Claiming" : "Claim Reward"}
              onPress={() => claim(mission._id)}
              loading={isClaiming}
              disabled={!completed || claimed}
            />
          </Card>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: fontSize.lg, fontWeight: "800", color: colors.text },
  meta: { fontSize: fontSize.base, color: colors.muted },
  progress: { fontSize: fontSize.base, fontWeight: "700", color: colors.primary }
});
