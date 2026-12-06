import { useCallback, useEffect, useState } from "react";
import { Pressable, Text } from "react-native";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import Toast from "react-native-toast-message";
import { api, extractError } from "../../api/client";
import { Card, EmptyState, Screen } from "../../components/UI";
import { colors, fontSize } from "../../constants/theme";
import { emitAppRefresh, subscribeAppRefresh } from "../../utils/refreshEvents";
import { getScreenCache, setScreenCache } from "../../utils/screenCache";

const CACHE_KEY = "account_notifications";

const resolveNotificationTarget = (item) => {
  const link = item?.link || "";

  if (link === "/orders") return { screen: "Orders" };
  if (link === "/withdraw") return { screen: "Withdraw" };
  if (link === "/payments") return { screen: "Payments" };
  if (link === "/listed-coupons") return { screen: "ListedCoupons" };
  if (link.startsWith("/coupons/")) {
    const couponId = link.split("/").pop();
    if (couponId) {
      return { screen: "CouponDetail", params: { couponId } };
    }
  }

  return null;
};

export default function NotificationsScreen() {
  const navigation = useNavigation();
  const [items, setItems] = useState(() => getScreenCache(CACHE_KEY, []));
  const [hasLoaded, setHasLoaded] = useState(() => getScreenCache(CACHE_KEY) !== null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const { data } = await api.get("/users/notifications");
      const next = data.notifications || [];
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

  const openItem = async (item) => {
    try {
      if (!item.isRead) {
        await api.put(`/users/notifications/${item._id}/read`);
        emitAppRefresh("notification_read");
      }

      const target = resolveNotificationTarget(item);
      await load(false);

      if (target) {
        navigation.navigate(target.screen, target.params);
      }
    } catch (error) {
      Toast.show({ type: "error", text1: extractError(error) });
    }
  };

  return (
    <Screen title="Notifications" subtitle="Tap any notification to mark it as read." onRefresh={() => load(true)} refreshing={refreshing}>
      {!items.length && hasLoaded ? (
        <EmptyState title="No notifications" description="User notifications from the backend will appear here." />
      ) : null}
      {items.map((item) => (
        <Pressable key={item._id} onPress={() => openItem(item)}>
          <Card style={{ backgroundColor: item.isRead ? colors.card : colors.primarySoft }}>
            <Text style={{ fontWeight: "800", fontSize: fontSize.lg, color: colors.text }}>{item.title}</Text>
            <Text style={{ color: colors.muted, fontSize: fontSize.base }}>{item.message}</Text>
          </Card>
        </Pressable>
      ))}
    </Screen>
  );
}
