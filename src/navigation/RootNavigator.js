import { View } from "react-native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../auth/AuthContext";
import { colors, fontSize, layout, spacing } from "../constants/theme";
import AuthRequestScreen from "../screens/auth/AuthRequestScreen";
import VerifyOtpScreen from "../screens/auth/VerifyOtpScreen";
import BannedAccountScreen from "../screens/auth/BannedAccountScreen";
import HomeScreen from "../screens/main/HomeScreen";
import MarketplaceScreen from "../screens/main/MarketplaceScreen";
import SellScreen from "../screens/main/SellScreen";
import HistoryScreen from "../screens/main/HistoryScreen";
import CouponDetailScreen from "../screens/detail/CouponDetailScreen";
import BlogDetailScreen from "../screens/detail/BlogDetailScreen";
import AllBlogsScreen from "../screens/detail/AllBlogsScreen.js";
import PaymentCheckoutScreen from "../screens/detail/PaymentCheckoutScreen";
import ProfileScreen from "../screens/account/ProfileScreen";
import OrdersScreen from "../screens/account/OrdersScreen";
import ListedCouponsScreen from "../screens/account/ListedCouponsScreen";
import PaymentsScreen from "../screens/account/PaymentsScreen";
import NotificationsScreen from "../screens/account/NotificationsScreen";
import WithdrawScreen from "../screens/account/WithdrawScreen";
import SettingsScreen from "../screens/account/SettingsScreen";
import TrustScoreScreen from "../screens/account/TrustScoreScreen";
import DisputesScreen from "../screens/account/DisputesScreen";
import CreateDisputeScreen from "../screens/account/CreateDisputeScreen";
import ContactSupportScreen from "../screens/support/ContactSupportScreen.js";
import RewardsScreen from "../screens/rewards/RewardsScreen";
import RewardWalletScreen from "../screens/rewards/RewardWalletScreen";
import MissionsScreen from "../screens/rewards/MissionsScreen";
import ReferralScreen from "../screens/rewards/ReferralScreen";
import SupportMenuScreen from "../screens/support/SupportMenuScreen";
import StaticPageScreen from "../screens/support/StaticPageScreen.js";
import SellerDirectoryScreen from "../screens/seller/SellerDirectoryScreen.js";
import SellerProfileScreen from "../screens/seller/SellerProfileScreen.js";
import { staticPages } from "../data/staticPages.js";

const Stack = createNativeStackNavigator();
const Tabs = createBottomTabNavigator();

function UserTabs() {
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, spacing.xs);

  return (
    <Tabs.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.tabInactive,
        tabBarLabelStyle: {
          fontSize: fontSize.xs,
          fontWeight: "700"
        },
        tabBarStyle: {
          height: layout.tabBarHeight + insets.bottom,
          paddingBottom: bottomInset,
          paddingTop: spacing.xxs,
          backgroundColor: colors.tabBarBg,
          borderTopWidth: 1,
          borderTopColor: colors.tabBarBorder
        },
        tabBarIcon: ({ color, size }) => {
          const icons = {
            HomeTab: "home-outline",
            MarketplaceTab: "pricetags-outline",
            SellTab: "add-circle-outline",
            SellerProfilesTab: "shield-checkmark-outline",
            HistoryTab: "time-outline"
          };
          return <Ionicons name={icons[route.name]} size={Math.min(size, 22)} color={color} />;
        }
      })}
    >
      <Tabs.Screen name="HomeTab" component={HomeScreen} options={{ title: "Home" }} />
      <Tabs.Screen name="MarketplaceTab" component={MarketplaceScreen} options={{ title: "Buy Coupon" }} />
      <Tabs.Screen name="SellTab" component={SellScreen} options={{ title: "Sell" }} />
      <Tabs.Screen name="SellerProfilesTab" component={SellerDirectoryScreen} options={{ title: "Profiles" }} />
      <Tabs.Screen name="HistoryTab" component={HistoryScreen} options={{ title: "History" }} />
    </Tabs.Navigator>
  );
}

export default function RootNavigator() {
  const { isAuthenticated, initializing, user } = useAuth();

  if (initializing) {
    return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  }

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.bg }
      }}
    >
      {!isAuthenticated ? (
        <>
          <Stack.Screen name="AuthRequest" component={AuthRequestScreen} />
          <Stack.Screen name="VerifyOtp" component={VerifyOtpScreen} />
        </>
      ) : user?.accountStatus === "banned" ? (
        <Stack.Screen name="BannedAccount" component={BannedAccountScreen} options={{ gestureEnabled: false }} />
      ) : (
        <>
          <Stack.Screen name="Tabs" component={UserTabs} />
          <Stack.Screen name="CouponDetail" component={CouponDetailScreen} />
          <Stack.Screen name="BlogDetail" component={BlogDetailScreen} />
          <Stack.Screen name="AllBlogs" component={AllBlogsScreen} />
          <Stack.Screen name="SupportMenu" component={SupportMenuScreen} />
          <Stack.Screen name="SellerDirectory" component={SellerDirectoryScreen} />
          <Stack.Screen name="SellerProfile" component={SellerProfileScreen} />
          <Stack.Screen name="PaymentCheckout" component={PaymentCheckoutScreen} />
          <Stack.Screen name="Profile" component={ProfileScreen} />
          <Stack.Screen name="Rewards" component={RewardsScreen} />
          <Stack.Screen name="RewardWallet" component={RewardWalletScreen} />
          <Stack.Screen name="Missions" component={MissionsScreen} />
          <Stack.Screen name="Referrals" component={ReferralScreen} />
          <Stack.Screen name="Orders" component={OrdersScreen} />
          <Stack.Screen name="ListedCoupons" component={ListedCouponsScreen} />
          <Stack.Screen name="Payments" component={PaymentsScreen} />
          <Stack.Screen name="Notifications" component={NotificationsScreen} />
          <Stack.Screen name="Withdraw" component={WithdrawScreen} />
          <Stack.Screen name="Settings" component={SettingsScreen} />
          <Stack.Screen name="TrustScore" component={TrustScoreScreen} />
          <Stack.Screen name="Disputes" component={DisputesScreen} />
          <Stack.Screen name="CreateDispute" component={CreateDisputeScreen} />
          <Stack.Screen name="ContactSupport" component={ContactSupportScreen} />
          <Stack.Screen
            name="StaticPage"
            component={StaticPageScreen}
            options={({ route }) => ({
              title: staticPages[route.params?.pageId]?.title || "Information"
            })}
          />
        </>
      )}
    </Stack.Navigator>
  );
}
