import { useCallback, useEffect, useMemo, useState } from "react";
import { Image, Linking, Pressable, StyleSheet, Text, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import Toast from "react-native-toast-message";
import { api, extractError, resolveUploadUrl } from "../../api/client";
import { useAuth } from "../../auth/AuthContext";
import { Card, Field, PrimaryButton, Screen } from "../../components/UI";
import { buttons, colors, fontSize, layout, padding, radius, rs, sizes, spacing } from "../../constants/theme";
import { emitAppRefresh } from "../../utils/refreshEvents";
import { getScreenCache, setScreenCache } from "../../utils/screenCache";

const CACHE_KEY = "account_profile_snapshot";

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

const formatDateTime = (value, fallback = "Not available") => {
  if (!value) return fallback;
  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit"
  });
};

const formatLabel = (value, fallback = "Not set") => {
  if (!value) return fallback;
  return String(value)
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

function StatTile({ label, value, accent = colors.primary, bg = colors.primarySoft, icon }) {
  return (
    <View style={styles.statTile}>
      <View style={[styles.statIconWrap, { backgroundColor: bg }]}>
        <Ionicons name={icon} size={sizes.iconSm} color={accent} />
      </View>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue} numberOfLines={1}>{value}</Text>
    </View>
  );
}

function InfoRow({ label, value }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

function ActivityStatCard({ label, value, icon, accent, bg }) {
  return (
    <View style={styles.activityStatCard}>
      <View style={[styles.activityStatIconWrap, { backgroundColor: bg }]}>
        <Ionicons name={icon} size={sizes.iconSm} color={accent} />
      </View>
      <Text style={styles.activityStatLabel}>{label}</Text>
      <Text style={[styles.activityStatValue, { color: accent }]}>{value}</Text>
    </View>
  );
}

export default function ProfileScreen() {
  const { user: authUser, updateStoredUser } = useAuth();
  const cached = getScreenCache(CACHE_KEY, null);
  const [user, setUser] = useState(cached?.user || authUser || null);
  const [wallet, setWallet] = useState(cached?.wallet || { availableBalance: 0, pendingBalance: 0, currency: authUser?.currency || "INR" });
  const [refreshing, setRefreshing] = useState(false);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    name: (cached?.user || authUser)?.name || "",
    country: (cached?.user || authUser)?.country || "India",
    currency: (cached?.user || authUser)?.currency || "INR"
  });
  const [avatar, setAvatar] = useState(resolveUploadUrl((cached?.user || authUser)?.avatar));
  const [saving, setSaving] = useState(false);

  const loadProfile = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const [profileRes, walletRes] = await Promise.all([api.get("/users/profile"), api.get("/wallet")]);
      const nextUser = profileRes.data.user;
      const nextWallet = walletRes.data.wallet || { availableBalance: 0, pendingBalance: 0, currency: "INR" };
      setScreenCache(CACHE_KEY, { user: nextUser, wallet: nextWallet });
      setUser(nextUser);
      setWallet(nextWallet);
      setForm({
        name: nextUser?.name || "",
        country: nextUser?.country || "India",
        currency: nextUser?.currency || "INR"
      });
      setAvatar(resolveUploadUrl(nextUser?.avatar));
    } catch {
      // Keep existing/cached profile state
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadProfile(false);
  }, [loadProfile]);

  const initials = useMemo(
    () =>
      String(user?.name || "U")
        .split(" ")
        .map((part) => part[0])
        .join("")
        .slice(0, 2)
        .toUpperCase(),
    [user?.name]
  );

  const avatarUri = typeof avatar === "string" ? avatar : avatar?.uri;
  const lowTrust = Number(user?.trustScore || 0) < 40;
  const trustScore = Number(user?.trustScore || 0);
  const trustTone =
    trustScore >= 80
      ? { label: "Excellent", bg: colors.primarySoft, text: colors.successText, accent: colors.primary }
      : trustScore >= 40
        ? { label: "Moderate", bg: colors.warningSoft, text: colors.warningText, accent: colors.warning }
        : { label: "Needs Review", bg: colors.dangerSoft, text: colors.dangerText, accent: colors.dangerLight };

  const pickAvatar = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.8
    });
    if (!result.canceled) {
      setAvatar(result.assets[0]);
    }
  };

  const saveProfile = async () => {
    try {
      setSaving(true);
      const payload = new FormData();
      payload.append("name", form.name);
      payload.append("country", form.country);
      payload.append("currency", form.currency);
      if (avatar?.uri && typeof avatar !== "string") {
        payload.append("avatar", {
          uri: avatar.uri,
          name: avatar.fileName || "avatar.jpg",
          type: avatar.mimeType || "image/jpeg"
        });
      }
      const { data } = await api.put("/users/profile", payload, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      setUser(data.user);
      setScreenCache(CACHE_KEY, { user: data.user, wallet });
      setAvatar(resolveUploadUrl(data.user?.avatar));
      setForm({
        name: data.user?.name || "",
        country: data.user?.country || "India",
        currency: data.user?.currency || "INR"
      });
      setEditing(false);
      await updateStoredUser(data.user);
      emitAppRefresh("profile_updated");
      Toast.show({ type: "success", text1: "Profile updated" });
    } catch (error) {
      Toast.show({ type: "error", text1: extractError(error) });
    } finally {
      setSaving(false);
    }
  };

  const cancelEditing = () => {
    setForm({
      name: user?.name || "",
      country: user?.country || "India",
      currency: user?.currency || "INR"
    });
    setAvatar(resolveUploadUrl(user?.avatar));
    setEditing(false);
  };

  return (
    <Screen
      title="My Profile"
      subtitle="View your full account details and update profile data when needed."
      onRefresh={() => loadProfile(true)}
      refreshing={refreshing}
    >
      <View style={styles.heroCard}>
        <View style={styles.heroTopRow}>
          <Pressable onPress={editing ? pickAvatar : undefined} disabled={!editing} style={styles.avatarWrap}>
            {avatarUri ? (
              <Image source={{ uri: avatarUri }} style={styles.avatarImage} />
            ) : (
              <Text style={styles.avatarFallback}>{initials}</Text>
            )}
            {editing ? (
              <View style={styles.cameraBadge}>
                <Ionicons name="camera" size={sizes.iconXs} color={colors.inverseText} />
              </View>
            ) : null}
          </Pressable>

          <View style={styles.heroTextWrap}>
            <Text style={styles.heroName} numberOfLines={1}>{user?.name || "CouponX User"}</Text>
            <Text style={styles.heroEmail} numberOfLines={1}>{user?.email || ""}</Text>
            <View style={styles.heroChipRow}>
              <View style={[styles.heroChip, { backgroundColor: trustTone.bg }]}>
                <Text style={[styles.heroChipText, { color: trustTone.text }]}>Trust {trustScore} | {trustTone.label}</Text>
              </View>
              <View style={styles.heroChip}>
                <Text style={styles.heroChipTextMuted}>{formatLabel(user?.accountStatus, "Active")}</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.profileActionRow}>
          <PrimaryButton
            label={editing ? (saving ? "Saving..." : "Save Changes") : "Update Profile"}
            onPress={editing ? saveProfile : () => setEditing(true)}
            loading={saving}
            icon={<Ionicons name={editing ? "save-outline" : "create-outline"} size={sizes.iconSm} color={buttons.primaryText} />}
            style={styles.actionPrimary}
          />
          <Pressable style={styles.secondaryAction} onPress={editing ? cancelEditing : () => loadProfile(true)}>
            <Ionicons name={editing ? "close-outline" : "refresh-outline"} size={sizes.iconSm} color={colors.text} />
            <Text style={styles.secondaryActionText}>{editing ? "Cancel" : "Refresh"}</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.statGrid}>
        <StatTile label="Available Balance" value={formatCurrency(wallet?.availableBalance || 0, wallet?.currency || "INR")} icon="wallet-outline" />
        <StatTile label="Pending Balance" value={formatCurrency(wallet?.pendingBalance || 0, wallet?.currency || "INR")} icon="time-outline" accent={colors.warning} bg={colors.warningSoft} />
        <StatTile label="Total Sales" value={String(user?.totalSales || 0)} icon="trending-up-outline" accent={colors.info} bg={colors.infoSoft} />
        <StatTile label="Total Purchases" value={String(user?.totalPurchases || 0)} icon="bag-handle-outline" accent={colors.purple} bg={colors.purpleSoft} />
      </View>

      <Card style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Profile Details</Text>
        {editing ? (
          <>
            <Field label="Name" value={form.name} onChangeText={(value) => setForm((current) => ({ ...current, name: value }))} placeholder="Enter your name" />
            <Field label="Country" value={form.country} onChangeText={(value) => setForm((current) => ({ ...current, country: value }))} placeholder="India" />
            <Field label="Currency" value={form.currency} onChangeText={(value) => setForm((current) => ({ ...current, currency: value.toUpperCase() }))} placeholder="INR" />
            <Text style={styles.helperText}>Tap the profile image above to change your avatar while edit mode is active.</Text>
          </>
        ) : (
          <View style={styles.infoGroup}>
            <InfoRow label="Full Name" value={user?.name || "Not set"} />
            <InfoRow label="Email" value={user?.email || "Not set"} />
            <InfoRow label="Country" value={user?.country || "India"} />
            <InfoRow label="Currency" value={user?.currency || "INR"} />
            <InfoRow label="Role" value={formatLabel(user?.role, "User")} />
            <InfoRow label="Email Verified" value={user?.isEmailVerified ? "Verified" : "Not verified"} />
          </View>
        )}
      </Card>

      <Card style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Account Overview</Text>
        <View style={styles.infoGroup}>
          <InfoRow label="Account Status" value={formatLabel(user?.accountStatus, "Active")} />
          <InfoRow label="Trust Score" value={`${trustScore}`} />
          <InfoRow label="Joined On" value={formatDateTime(user?.createdAt)} />
          <InfoRow label="Last Login" value={formatDateTime(user?.lastLogin)} />
        </View>
      </Card>

      <Card style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Trust & Activity</Text>
        <View style={styles.activityStatGrid}>
          <ActivityStatCard label="Suspicious Uploads" value={String(user?.suspiciousUploadCount || 0)} icon="warning-outline" accent={colors.warning} bg={colors.warningSoft} />
          <ActivityStatCard label="Fake Coupons" value={String(user?.fakeCouponCount || 0)} icon="close-circle-outline" accent={colors.dangerLight} bg={colors.dangerSoft} />
          <ActivityStatCard label="Duplicate Coupons" value={String(user?.duplicateCouponCount || 0)} icon="copy-outline" accent={colors.info} bg={colors.infoSoft} />
          <ActivityStatCard label="Expired Coupons" value={String(user?.expiredCouponCount || 0)} icon="time-outline" accent={colors.purple} bg={colors.purpleSoft} />
          <ActivityStatCard label="Disputes" value={String(user?.disputeCount || 0)} icon="shield-outline" accent={colors.danger} bg={colors.dangerSoft} />
        </View>
      </Card>

      {lowTrust ? (
        <Card style={styles.alertCard}>
          <Text style={styles.alertTitle}>Trust score below 40</Text>
          <Text style={styles.alertText}>Your account is banned because your trust score is below 40. Contact admin or support if you need help fixing trust-related issues.</Text>
          <View style={styles.alertActionRow}>
            <PrimaryButton label="Email Admin" onPress={() => Linking.openURL("mailto:admin@couponx.com")} />
            <PrimaryButton label="Contact Support" onPress={() => Linking.openURL("mailto:support@couponx.com")} style={{ backgroundColor: "#be123c" }} />
          </View>
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    borderRadius: radius.xl,
    padding: layout.cardPadding,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.borderLight,
    gap: spacing.sm
  },
  heroTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm
  },
  avatarWrap: {
    width: sizes.avatarLg,
    height: sizes.avatarLg,
    borderRadius: sizes.avatarLg / 2,
    backgroundColor: colors.primaryTint,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    position: "relative"
  },
  avatarImage: {
    width: sizes.avatarLg,
    height: sizes.avatarLg
  },
  avatarFallback: {
    color: colors.successText,
    fontWeight: "900",
    fontSize: fontSize.heading
  },
  cameraBadge: {
    position: "absolute",
    right: 4,
    bottom: 4,
    width: rs(24),
    height: rs(24),
    borderRadius: rs(12),
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.inverseText
  },
  heroTextWrap: {
    flex: 1,
    minWidth: 0
  },
  heroName: {
    color: colors.text,
    fontSize: fontSize.title,
    fontWeight: "900"
  },
  heroEmail: {
    marginTop: 2,
    color: colors.muted,
    fontSize: fontSize.sm
  },
  heroChipRow: {
    marginTop: spacing.xs,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs
  },
  heroChip: {
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    paddingHorizontal: padding.chipX,
    paddingVertical: padding.chipY - 1
  },
  heroChipText: {
    fontSize: fontSize.xs,
    fontWeight: "800"
  },
  heroChipTextMuted: {
    color: colors.textSecondary,
    fontSize: fontSize.xs,
    fontWeight: "800"
  },
  profileActionRow: {
    flexDirection: "row",
    gap: spacing.xs
  },
  actionPrimary: {
    flex: 1
  },
  secondaryAction: {
    minHeight: buttons.height,
    paddingHorizontal: buttons.paddingX,
    borderRadius: buttons.radius,
    borderWidth: 1,
    borderColor: colors.borderNeutral,
    backgroundColor: colors.card,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs
  },
  secondaryActionText: {
    color: colors.text,
    fontSize: fontSize.base,
    fontWeight: "800"
  },
  statGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs
  },
  statTile: {
    width: "47%",
    flexGrow: 1,
    borderRadius: radius.lg,
    padding: layout.cardPaddingCompact,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.borderLight
  },
  statIconWrap: {
    width: rs(32),
    height: rs(32),
    borderRadius: radius.sm,
    alignItems: "center",
    justifyContent: "center"
  },
  statLabel: {
    marginTop: spacing.xs,
    color: colors.muted,
    fontSize: fontSize.xs,
    fontWeight: "700"
  },
  statValue: {
    marginTop: 3,
    color: colors.text,
    fontSize: fontSize.xl,
    fontWeight: "900"
  },
  activityStatGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs
  },
  activityStatCard: {
    width: "47%",
    flexGrow: 1,
    borderRadius: radius.lg,
    padding: layout.cardPaddingCompact,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderNeutral
  },
  activityStatIconWrap: {
    width: rs(32),
    height: rs(32),
    borderRadius: radius.sm,
    alignItems: "center",
    justifyContent: "center"
  },
  activityStatLabel: {
    marginTop: spacing.xs,
    color: colors.muted,
    fontSize: fontSize.xs,
    fontWeight: "700"
  },
  activityStatValue: {
    marginTop: 3,
    fontSize: fontSize.title,
    fontWeight: "900"
  },
  sectionCard: {
    gap: spacing.xs
  },
  sectionTitle: {
    color: colors.text,
    fontSize: fontSize.xl,
    fontWeight: "900"
  },
  infoGroup: {
    gap: 2
  },
  infoRow: {
    paddingVertical: spacing.xs + 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider
  },
  infoLabel: {
    color: colors.placeholder,
    fontSize: fontSize.xxs,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.8
  },
  infoValue: {
    marginTop: 3,
    color: colors.text,
    fontSize: fontSize.base,
    fontWeight: "700"
  },
  helperText: {
    marginTop: 2,
    color: colors.muted,
    fontSize: fontSize.xs,
    lineHeight: rs(16)
  },
  alertCard: {
    borderColor: "#fecdd3",
    gap: spacing.xs
  },
  alertTitle: {
    color: "#9f1239",
    fontSize: fontSize.xl,
    fontWeight: "900"
  },
  alertText: {
    color: colors.muted,
    fontSize: fontSize.base,
    lineHeight: rs(19)
  },
  alertActionRow: {
    gap: spacing.xs
  }
});
