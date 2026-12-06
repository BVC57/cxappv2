import { useCallback, useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useNavigation, useRoute } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { api, resolveUploadUrl } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { colors, fontSize, layout, radius, shadows, sizes, spacing } from "../constants/theme";
import { subscribeAppRefresh } from "../utils/refreshEvents";
import { getScreenCache, setScreenCache } from "../utils/screenCache";
import UserAvatar from "./UserAvatar";

const UNREAD_CACHE_KEY = "header_unread_notifications";
const formatUnreadCount = (count) => (count > 99 ? "99+" : String(count));
let lastHeaderFetchAt = 0;

export default function MainAppHeader({ title = "" }) {
  const navigation = useNavigation();
  const route = useRoute();
  const insets = useSafeAreaInsets();
  const { user, isAuthenticated } = useAuth();
  const [unreadCount, setUnreadCount] = useState(() => getScreenCache(UNREAD_CACHE_KEY, 0));

  const loadNotifications = useCallback(async (force = false) => {
    if (!isAuthenticated) return;
    const now = Date.now();
    if (!force && now - lastHeaderFetchAt < 5000) return;
    lastHeaderFetchAt = now;

    try {
      const { data } = await api.get("/users/notifications");
      const list = data.notifications || [];
      const count = list.filter((item) => !item.isRead).length;
      setScreenCache(UNREAD_CACHE_KEY, count);
      setUnreadCount(count);
    } catch {
      // Keep cached count on transient failure
    }
  }, [isAuthenticated]);

  useFocusEffect(
    useCallback(() => {
      loadNotifications(false);
    }, [loadNotifications])
  );

  useEffect(
    () =>
      subscribeAppRefresh((reason) => {
        if (reason === "auth_expired") {
          lastHeaderFetchAt = 0;
          return;
        }
        if (reason === "notification_read") {
          lastHeaderFetchAt = 0;
        }
        loadNotifications(false);
      }),
    [loadNotifications]
  );

  const unreadBadgeLabel = formatUnreadCount(unreadCount);
  const isMenuOpen = route?.name === "SupportMenu";
  const isNotifications = route?.name === "Notifications";
  const isProfile = route?.name === "Profile";

  const toggleMenu = () => {
    if (isMenuOpen) {
      navigation.goBack();
      return;
    }
    navigation.navigate("SupportMenu");
  };

  return (
    <View
      style={[
        styles.stickyWrapper,
        {
          paddingTop: Math.max(insets.top, spacing.xs) + spacing.xxs,
          paddingLeft: Math.max(insets.left, layout.screenPaddingX),
          paddingRight: Math.max(insets.right, layout.screenPaddingX)
        }
      ]}
    >
      <View style={styles.topbar}>
        <View style={styles.leftActions}>
          <Pressable
            style={[styles.circleButton, isMenuOpen && styles.circleButtonActive]}
            onPress={toggleMenu}
            hitSlop={6}
          >
            <Ionicons name={isMenuOpen ? "close" : "menu"} size={sizes.iconLg} color={isMenuOpen ? colors.primary : colors.text} />
          </Pressable>
        </View>

        <View style={styles.centerWrap} pointerEvents="none">
          {title ? (
            <Text style={styles.headerTitle} numberOfLines={1}>
              {title}
            </Text>
          ) : (
            <Text style={styles.brandText} numberOfLines={1}>
              Coupon<Text style={styles.brandAccent}>X</Text>
            </Text>
          )}
        </View>

        <View style={styles.topbarActions}>
          <Pressable
            style={[styles.circleButton, isNotifications && styles.circleButtonActive]}
            onPress={() => {
              if (!isNotifications) navigation.navigate("Notifications");
            }}
            hitSlop={6}
          >
            <Ionicons
              name={isNotifications ? "notifications" : "notifications-outline"}
              size={sizes.iconMd}
              color={isNotifications ? colors.primary : colors.text}
            />
            {unreadCount > 0 ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{unreadBadgeLabel}</Text>
              </View>
            ) : null}
          </Pressable>

          <Pressable
            style={[styles.avatarButton, isProfile && styles.avatarButtonActive]}
            onPress={() => {
              if (!isProfile) navigation.navigate("Profile");
            }}
            hitSlop={6}
          >
            <UserAvatar uri={resolveUploadUrl(user?.avatar)} name={user?.name} size={layout.headerAvatarSize} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stickyWrapper: {
    backgroundColor: colors.headerBg,
    borderBottomWidth: 1,
    borderBottomColor: colors.headerBorder,
    paddingBottom: spacing.xs,
    zIndex: 50,
    ...shadows.soft
  },
  topbar: {
    minHeight: layout.headerButtonSize,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    position: "relative"
  },
  leftActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    zIndex: 2
  },
  centerWrap: {
    position: "absolute",
    left: 96,
    right: 96,
    alignItems: "center",
    justifyContent: "center"
  },
  brandText: {
    fontSize: fontSize.xl,
    fontWeight: "900",
    color: colors.text,
    letterSpacing: -0.3
  },
  brandAccent: {
    color: colors.primary
  },
  headerTitle: {
    fontSize: fontSize.lg,
    fontWeight: "800",
    color: colors.text
  },
  circleButton: {
    width: layout.headerButtonSize,
    height: layout.headerButtonSize,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.borderLight
  },
  circleButtonActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primaryBorder
  },
  topbarActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    zIndex: 2
  },
  avatarButton: {
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: "transparent"
  },
  avatarButtonActive: {
    borderColor: colors.primary
  },
  badge: {
    position: "absolute",
    top: -2,
    right: -2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: colors.inverseText
  },
  badgeText: {
    color: colors.inverseText,
    fontSize: fontSize.xxs - 1,
    fontWeight: "800"
  }
});
