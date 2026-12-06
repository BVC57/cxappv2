import { useCallback, useEffect, useState } from "react";
import { Text } from "react-native";
import { api } from "../../api/client";
import { Card, EmptyState, Screen } from "../../components/UI";
import { colors, fontSize } from "../../constants/theme";
import { getScreenCache, setScreenCache } from "../../utils/screenCache";

const CACHE_KEY = "account_disputes";

export default function DisputesScreen() {
  const [items, setItems] = useState(() => getScreenCache(CACHE_KEY, []));
  const [hasLoaded, setHasLoaded] = useState(() => getScreenCache(CACHE_KEY) !== null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const { data } = await api.get("/disputes/my");
      const next = data.disputes || [];
      setScreenCache(CACHE_KEY, next);
      setItems(next);
    } catch {
      // Keep cached items
    } finally {
      setHasLoaded(true);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load(false);
  }, [load]);

  return (
    <Screen title="Disputes" subtitle="Track open and resolved dispute records." onRefresh={() => load(true)} refreshing={refreshing}>
      {!items.length && hasLoaded ? (
        <EmptyState title="No disputes yet" description="Dispute records created from your purchases will appear here." />
      ) : null}
      {items.map((item) => (
        <Card key={item._id}>
          <Text style={{ fontWeight: "800", fontSize: fontSize.lg, color: colors.text }}>{item.reason}</Text>
          <Text style={{ color: colors.muted, fontSize: fontSize.base }}>{item.comment}</Text>
          <Text style={{ color: colors.muted, fontSize: fontSize.sm }}>Status: {item.status}</Text>
        </Card>
      ))}
    </Screen>
  );
}
