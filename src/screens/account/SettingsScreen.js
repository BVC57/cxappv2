import { useEffect, useState } from "react";
import { Switch, Text, View } from "react-native";
import Toast from "react-native-toast-message";
import { api, extractError } from "../../api/client";
import { useAuth } from "../../auth/AuthContext";
import { Card, Field, PrimaryButton, Screen } from "../../components/UI";
import { colors, fontSize, spacing } from "../../constants/theme";
import { getScreenCache, setScreenCache } from "../../utils/screenCache";

const CACHE_KEY = "account_settings_form";

export default function SettingsScreen() {
  const { user } = useAuth();
  const cached = getScreenCache(CACHE_KEY, null);
  const [form, setForm] = useState(
    cached?.form || {
      name: user?.name || "",
      country: user?.country || "India",
      currency: user?.currency || "INR",
      notificationPreferences: {
        orderUpdates: user?.notificationPreferences?.orderUpdates ?? true,
        paymentAlerts: user?.notificationPreferences?.paymentAlerts ?? true,
        listingUpdates: user?.notificationPreferences?.listingUpdates ?? true,
        marketingEmails: user?.notificationPreferences?.marketingEmails ?? false
      }
    }
  );
  const [userEmail, setUserEmail] = useState(cached?.email || user?.email || "");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .get("/users/profile")
      .then(({ data }) => {
        const nextEmail = data.user.email || "";
        const nextForm = {
          name: data.user.name || "",
          country: data.user.country || "India",
          currency: data.user.currency || "INR",
          notificationPreferences: {
            orderUpdates: data.user.notificationPreferences?.orderUpdates ?? true,
            paymentAlerts: data.user.notificationPreferences?.paymentAlerts ?? true,
            listingUpdates: data.user.notificationPreferences?.listingUpdates ?? true,
            marketingEmails: data.user.notificationPreferences?.marketingEmails ?? false
          }
        };
        setScreenCache(CACHE_KEY, { email: nextEmail, form: nextForm });
        setUserEmail(nextEmail);
        setForm(nextForm);
      })
      .catch(() => {});
  }, []);

  const save = async () => {
    try {
      setSaving(true);
      await api.put("/users/profile", form);
      setScreenCache(CACHE_KEY, { email: userEmail, form });
      Toast.show({ type: "success", text1: "Settings updated" });
    } catch (error) {
      Toast.show({ type: "error", text1: extractError(error) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen title="Settings" subtitle="Update account defaults and notification preferences.">
      <Card>
        <Field label="Name" value={form.name} onChangeText={(value) => setForm((current) => ({ ...current, name: value }))} placeholder="Name" />
        <Field label="Email" value={userEmail} editable={false} />
        <Field label="Country" value={form.country} onChangeText={(value) => setForm((current) => ({ ...current, country: value }))} placeholder="India" />
        <Field label="Currency" value={form.currency} onChangeText={(value) => setForm((current) => ({ ...current, currency: value }))} placeholder="INR" />
      </Card>

      <Card>
        {Object.entries(form.notificationPreferences).map(([key, value]) => (
          <View key={key} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: spacing.xs }}>
            <Text style={{ color: colors.text, fontSize: fontSize.base, fontWeight: "700", flex: 1 }}>{key}</Text>
            <Switch
              value={value}
              onValueChange={() =>
                setForm((current) => ({
                  ...current,
                  notificationPreferences: {
                    ...current.notificationPreferences,
                    [key]: !current.notificationPreferences[key]
                  }
                }))
              }
            />
          </View>
        ))}
        <PrimaryButton label={saving ? "Saving" : "Save Settings"} onPress={save} loading={saving} />
      </Card>
    </Screen>
  );
}
