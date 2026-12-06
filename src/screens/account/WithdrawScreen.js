import { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Toast from "react-native-toast-message";
import { api, extractError } from "../../api/client";
import { EmptyState, PrimaryButton, Screen } from "../../components/UI";
import { buttons, colors, fontSize, layout, padding, radius, rs, sizes, spacing } from "../../constants/theme";
import { emitAppRefresh, subscribeAppRefresh } from "../../utils/refreshEvents";
import { getScreenCache, setScreenCache } from "../../utils/screenCache";

const CACHE_KEY = "account_withdraw_snapshot";

const bankOptions = [
  "State Bank of India",
  "HDFC Bank",
  "ICICI Bank",
  "Axis Bank",
  "Punjab National Bank",
  "Kotak Mahindra Bank",
  "Bank of Baroda",
  "Canara Bank",
  "Union Bank of India",
  "Other Bank"
];

const quickAmounts = [500, 1000, 2000, 5000, 10000];

const withdrawalToneMap = {
  pending: { label: "Pending", icon: "time", bg: colors.warningSoft, text: colors.warningText, accent: colors.warning },
  approved: { label: "Approved", icon: "checkmark-circle", bg: colors.primarySoft, text: colors.successText, accent: colors.primary },
  rejected: { label: "Rejected", icon: "close-circle", bg: colors.dangerSoft, text: colors.dangerText, accent: colors.dangerLight },
  processed: { label: "Processed", icon: "checkmark-done-circle", bg: colors.infoSoft, text: colors.infoText, accent: colors.info }
};

const initialForm = {
  method: "upi",
  amount: "",
  upiId: "",
  bankName: "",
  accountHolderName: "",
  accountNumber: "",
  ifscCode: ""
};

const formatCurrency = (value = 0, currency = "INR") => {
  try {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 }).format(Number(value || 0));
  } catch {
    return `${currency} ${Number(value || 0).toLocaleString("en-IN")}`;
  }
};

const formatDate = (value) =>
  new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });

const formatStatus = (value, fallback = "Pending") => {
  if (!value) return fallback;
  return String(value).replace(/[_-]+/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());
};

function SummaryCard({ label, value, icon, accent }) {
  return (
    <View style={styles.summaryCard}>
      <View style={[styles.summaryIconWrap, { backgroundColor: `${accent}18` }]}>
        <Ionicons name={icon} size={sizes.iconSm} color={accent} />
      </View>
      <Text style={styles.summaryLabel} numberOfLines={1}>{label}</Text>
      <Text style={styles.summaryValue} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
    </View>
  );
}

function InputField({ label, value, onChangeText, placeholder, keyboardType = "default", autoCapitalize = "none", editable = true }) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        editable={editable}
        placeholderTextColor={colors.placeholder}
        style={[styles.input, !editable && styles.inputDisabled]}
      />
    </View>
  );
}

function InfoRow({ icon, label, value }) {
  return (
    <View style={styles.infoRow}>
      <View style={styles.infoIconWrap}>
        <Ionicons name={icon} size={sizes.iconSm} color={colors.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </View>
  );
}

export default function WithdrawScreen() {
  const cached = getScreenCache(CACHE_KEY, null);
  const [wallet, setWallet] = useState(cached?.wallet || { availableBalance: 0, pendingBalance: 0, totalEarned: 0, currency: "INR" });
  const [history, setHistory] = useState(cached?.history || []);
  const [refreshing, setRefreshing] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);

  const [verifyingUpi, setVerifyingUpi] = useState(false);
  const [upiVerified, setUpiVerified] = useState(false);
  const [upiName, setUpiName] = useState("");
  const [upiBank, setUpiBank] = useState("");
  const [upiMobile, setUpiMobile] = useState("");
  const [upiError, setUpiError] = useState("");

  const availableBalance = Number(wallet?.availableBalance || 0);
  const pendingBalance = Number(wallet?.pendingBalance || 0);
  const totalEarned = Number(wallet?.totalEarned || 0);
  const withdrawalAmount = Number(form.amount || 0);

  const requestedTotal = useMemo(
    () => history.reduce((sum, item) => sum + Number(item.amount || 0), 0),
    [history]
  );

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const [walletRes, historyRes] = await Promise.all([api.get("/wallet"), api.get("/wallet/history")]);
      const nextWallet = walletRes.data.wallet || { availableBalance: 0, pendingBalance: 0, totalEarned: 0, currency: "INR" };
      const nextHistory = historyRes.data.withdrawals || [];
      setScreenCache(CACHE_KEY, { wallet: nextWallet, history: nextHistory });
      setWallet(nextWallet);
      setHistory(nextHistory);
    } catch {
      // Keep cached/default state
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load(false);
  }, [load]);

  useEffect(
    () =>
      subscribeAppRefresh((reason) => {
        if (reason !== "auth_expired") {
          load(false);
        }
      }),
    [load]
  );

  const verifyUpi = async (silent = false) => {
    const upiId = form.upiId;
    if (!upiId) {
      if (!silent) Toast.show({ type: "error", text1: "Please enter a UPI ID first" });
      return;
    }

    setVerifyingUpi(true);
    setUpiVerified(false);
    setUpiName("");
    setUpiBank("");
    setUpiMobile("");
    setUpiError("");

    try {
      const response = await api.post("/wallet/verify-upi", { upiId });
      setUpiVerified(true);
      setUpiName(response.data.name || "Verified User");
      setUpiBank(response.data.bank || "");
      setUpiMobile(response.data.mobile || "");
      if (!silent) Toast.show({ type: "success", text1: "UPI ID Verified successfully" });
    } catch (error) {
      const errText = error.response?.data?.message || "Invalid UPI ID";
      setUpiError(errText);
      if (!silent) Toast.show({ type: "error", text1: errText });
      setUpiVerified(false);
    } finally {
      setVerifyingUpi(false);
    }
  };

  useEffect(() => {
    const upiId = form.upiId;
    if (upiId && upiId.includes("@") && upiId.split("@")[1].length >= 3) {
      const timeout = setTimeout(() => {
        if (!upiVerified && !verifyingUpi) {
          verifyUpi(true);
        }
      }, 800);
      return () => clearTimeout(timeout);
    }
  }, [form.upiId]);

  const updateForm = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
    if (key === "upiId") {
      setUpiVerified(false);
      setUpiName("");
      setUpiError("");
    }
  };

  const setMethod = (method) => {
    setForm((current) => ({
      ...current,
      method,
      upiId: method === "upi" ? current.upiId : "",
      bankName: method === "bank" ? current.bankName : "",
      accountHolderName: method === "bank" ? current.accountHolderName : "",
      accountNumber: method === "bank" ? current.accountNumber : "",
      ifscCode: method === "bank" ? current.ifscCode : ""
    }));
  };

  const submit = async () => {
    try {
      if (withdrawalAmount < 100) {
        Toast.show({ type: "error", text1: "Minimum withdrawal amount is INR 100" });
        return;
      }

      if (withdrawalAmount > availableBalance) {
        Toast.show({ type: "error", text1: "Amount cannot be more than your available balance" });
        return;
      }

      if (form.method === "upi" && !form.upiId.trim()) {
        Toast.show({ type: "error", text1: "Enter your UPI ID" });
        return;
      }

      if (form.method === "bank") {
        if (!form.bankName.trim() || !form.accountHolderName.trim() || !form.accountNumber.trim() || !form.ifscCode.trim()) {
          Toast.show({ type: "error", text1: "Enter complete bank account details" });
          return;
        }
      }

      setSaving(true);
      await api.post("/wallet/withdraw", {
        method: form.method,
        amount: withdrawalAmount,
        upiId: form.method === "upi" ? form.upiId.trim() : "",
        bankName: form.method === "bank" ? form.bankName.trim() : "",
        accountHolderName: form.method === "bank" ? form.accountHolderName.trim() : "",
        accountNumber: form.method === "bank" ? form.accountNumber.trim() : "",
        ifscCode: form.method === "bank" ? form.ifscCode.trim().toUpperCase() : ""
      });
      Toast.show({ type: "success", text1: "Withdrawal request submitted" });
      setForm(initialForm);
      emitAppRefresh("withdraw_created");
      load(false);
    } catch (error) {
      Toast.show({ type: "error", text1: extractError(error) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen title="Withdraw" subtitle="Request payouts from your available seller balance." onRefresh={() => load(true)} refreshing={refreshing}>
      <View style={styles.heroCard}>
        <View style={styles.heroHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroEyebrow}>Available Balance</Text>
            <Text style={styles.heroAmount}>{formatCurrency(availableBalance, wallet.currency)}</Text>
            <Text style={styles.heroCaption}>Minimum withdrawal amount: {formatCurrency(100, wallet.currency)}</Text>
          </View>
          <View style={styles.heroIconWrap}>
            <Ionicons name="wallet" size={sizes.iconLg} color={colors.inverseText} />
          </View>
        </View>

        <View style={styles.notesCard}>
          <Text style={styles.notesTitle}>Important Notes</Text>
          {[
            "Withdrawals are processed after admin review.",
            "Submit only one correct payout method.",
            "Check your UPI or bank details before sending.",
            "No withdrawal charge is shown at request time."
          ].map((note) => (
            <View key={note} style={styles.noteRow}>
              <Ionicons name="checkmark-circle" size={sizes.iconXs} color="#facc15" />
              <Text style={styles.noteText}>{note}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.summaryGrid}>
        <SummaryCard label="Pending" value={formatCurrency(pendingBalance, wallet.currency)} icon="time-outline" accent={colors.warning} />
        <SummaryCard label="Earned" value={formatCurrency(totalEarned, wallet.currency)} icon="trending-up-outline" accent={colors.info} />
        <SummaryCard label="Requested" value={formatCurrency(requestedTotal, wallet.currency)} icon="cash-outline" accent={colors.primary} />
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>1. Select Withdrawal Method</Text>
        <View style={styles.methodGrid}>
          {[
            { key: "upi", title: "UPI", description: "Instant transfer to your UPI ID", badge: "Instant", icon: "qr-code-outline" },
            { key: "bank", title: "Bank Account", description: "Transfer to your bank account", badge: "1-2 Business Days", icon: "business-outline" }
          ].map((item) => {
            const active = form.method === item.key;
            return (
              <Pressable key={item.key} onPress={() => setMethod(item.key)} style={[styles.methodCard, active && styles.methodCardActive]}>
                <View style={[styles.methodRadio, active && styles.methodRadioActive]}>
                  {active ? <View style={styles.methodRadioDot} /> : null}
                </View>
                <View style={styles.methodIconWrap}>
                  <Ionicons name={item.icon} size={sizes.iconLg} color={colors.primary} />
                </View>
                <Text style={styles.methodTitle}>{item.title}</Text>
                <Text style={styles.methodDescription}>{item.description}</Text>
                <View style={styles.methodBadge}>
                  <Text style={styles.methodBadgeText}>{item.badge}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>2. Enter {form.method === "upi" ? "UPI" : "Bank"} Details</Text>

        {form.method === "upi" ? (
          <View style={styles.fieldWrap}>
            <Text style={styles.fieldLabel}>UPI ID</Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.xs }}>
              <TextInput
                value={form.upiId}
                onChangeText={(value) => updateForm("upiId", value)}
                placeholder="Enter your UPI ID (e.g. name@paytm)"
                placeholderTextColor={colors.placeholder}
                style={[styles.input, { flex: 1, borderColor: upiError ? colors.dangerLight : colors.borderNeutral }]}
                autoCapitalize="none"
              />
              <Pressable
                onPress={() => verifyUpi(false)}
                disabled={!form.upiId || verifyingUpi || upiVerified}
                style={[
                  styles.verifyBtn,
                  upiVerified ? styles.verifyBtnSuccess : verifyingUpi ? styles.verifyBtnDisabled : styles.verifyBtnActive
                ]}
              >
                <Text style={[
                  styles.verifyBtnText,
                  upiVerified ? styles.verifyBtnTextSuccess : verifyingUpi ? styles.verifyBtnTextDisabled : styles.verifyBtnTextActive
                ]}>
                  {upiVerified ? "Verified" : verifyingUpi ? "Verifying..." : "Verify"}
                </Text>
              </Pressable>
            </View>
            {upiError ? (
              <Text style={{ color: colors.dangerLight, fontSize: fontSize.sm, marginTop: spacing.xxs, fontWeight: "600" }}>{upiError}</Text>
            ) : null}
            {upiVerified && upiName ? (
              <View style={styles.upiVerifiedBox}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: spacing.xs }}>
                  <Ionicons name="checkmark-circle" size={sizes.iconMd} color="#10b981" />
                  <Text style={styles.upiVerifiedTitle}>NPCI Verified Account</Text>
                </View>
                <View style={{ gap: spacing.xs }}>
                  <View style={styles.upiDetailBox}>
                    <Text style={styles.upiDetailLabel}>Account Holder</Text>
                    <Text style={styles.upiDetailValue}>{upiName}</Text>
                  </View>
                  <View style={{ flexDirection: "row", gap: spacing.xs }}>
                    <View style={[styles.upiDetailBox, { flex: 1 }]}>
                      <Text style={styles.upiDetailLabel}>Linked Bank</Text>
                      <Text style={[styles.upiDetailValue, { color: "#047857" }]}>{upiBank || "NPCI Bank"}</Text>
                    </View>
                    <View style={[styles.upiDetailBox, { flex: 1 }]}>
                      <Text style={styles.upiDetailLabel}>Linked Mobile</Text>
                      <Text style={styles.upiDetailValue}>{upiMobile || "+91 98*** **571"}</Text>
                    </View>
                  </View>
                </View>
              </View>
            ) : null}
            {!upiVerified && !upiError ? (
              <Text style={styles.upiHint}>Money will be sent to this UPI ID after approval. Please verify it first.</Text>
            ) : null}
          </View>
        ) : (
          <>
            <Text style={styles.fieldLabel}>Bank Name</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.bankChipsRow}>
              {bankOptions.map((option) => {
                const active = form.bankName === option;
                return (
                  <Pressable key={option} onPress={() => updateForm("bankName", option)} style={[styles.bankChip, active && styles.bankChipActive]}>
                    <Text style={[styles.bankChipText, active && styles.bankChipTextActive]}>{option}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <InputField label="Account Holder Name" value={form.accountHolderName} onChangeText={(value) => updateForm("accountHolderName", value)} placeholder="Enter account holder name" autoCapitalize="words" />
            <InputField label="Account Number" value={form.accountNumber} onChangeText={(value) => updateForm("accountNumber", value.replace(/\D/g, ""))} placeholder="Enter account number" keyboardType="number-pad" />
            <InputField label="IFSC Code" value={form.ifscCode} onChangeText={(value) => updateForm("ifscCode", value.toUpperCase())} placeholder="Enter IFSC code" autoCapitalize="characters" />
          </>
        )}

        <View style={styles.fieldWrap}>
          <Text style={styles.fieldLabel}>Withdraw Amount</Text>
          <View style={styles.amountInputWrap}>
            <View style={styles.currencyBadge}>
              <Text style={styles.currencyBadgeText}>INR</Text>
            </View>
            <TextInput
              value={form.amount}
              onChangeText={(value) => updateForm("amount", value.replace(/[^0-9.]/g, ""))}
              keyboardType="numeric"
              placeholder="Enter amount"
              placeholderTextColor={colors.placeholder}
              style={styles.amountInput}
            />
            <Pressable onPress={() => updateForm("amount", String(availableBalance || ""))} style={styles.maxButton}>
              <Text style={styles.maxButtonText}>Max</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.quickAmountRow}>
          {quickAmounts.map((value) => {
            const disabled = value > availableBalance;
            const selected = String(value) === String(form.amount);
            return (
              <Pressable
                key={value}
                disabled={disabled}
                onPress={() => updateForm("amount", String(value))}
                style={[styles.quickAmountChip, selected && styles.quickAmountChipActive, disabled && styles.quickAmountChipDisabled]}
              >
                <Text style={[styles.quickAmountText, selected && styles.quickAmountTextActive, disabled && styles.quickAmountTextDisabled]}>
                  {formatCurrency(value, wallet.currency)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.breakdownCard}>
          <View style={styles.breakdownBlock}>
            <Text style={styles.breakdownLabel}>You Will Receive</Text>
            <Text style={styles.breakdownAmount}>{formatCurrency(withdrawalAmount, wallet.currency)}</Text>
          </View>
          <View style={styles.breakdownBlock}>
            <Text style={styles.breakdownLabel}>Processing Fee</Text>
            <Text style={styles.breakdownValue}>{formatCurrency(0, wallet.currency)}</Text>
          </View>
          <View style={styles.breakdownBlock}>
            <Text style={styles.breakdownLabel}>Total Deduction</Text>
            <Text style={styles.breakdownValue}>{formatCurrency(withdrawalAmount, wallet.currency)}</Text>
          </View>
        </View>

        <View style={styles.securityBanner}>
          <Ionicons name="shield-checkmark" size={sizes.iconSm} color={colors.primary} />
          <Text style={styles.securityText}>Your payout request stays protected with admin review before release.</Text>
        </View>

        <PrimaryButton
          label={saving ? "Submitting" : (form.method === "upi" && !upiVerified) ? "Verify UPI ID First" : "Withdraw Now"}
          onPress={submit}
          loading={saving}
          disabled={form.method === "upi" && !upiVerified}
          icon={<Ionicons name="arrow-forward" size={sizes.iconSm} color={buttons.primaryText} />}
          style={styles.submitButton}
        />
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Withdrawal Information</Text>
        <View style={styles.infoList}>
          <InfoRow icon="cash-outline" label="Minimum Amount" value={formatCurrency(100, wallet.currency)} />
          <InfoRow icon="time-outline" label="Processing Time" value={form.method === "upi" ? "Instant after approval" : "1-2 business days"} />
          <InfoRow icon="calendar-outline" label="Available Days" value="All days" />
          <InfoRow icon="card-outline" label="Withdrawal Limit" value="Available balance" />
          <InfoRow icon="business-outline" label="Selected Method" value={form.method === "upi" ? "UPI" : "Bank Account"} />
        </View>
      </View>

      <View style={styles.sectionCard}>
        <View style={styles.historyHeader}>
          <Text style={styles.sectionTitle}>Withdrawal History</Text>
          <View style={styles.historyCountPill}>
            <Text style={styles.historyCountText}>{history.length} total</Text>
          </View>
        </View>

        {history.length ? (
          history.map((item) => {
            const tone = withdrawalToneMap[item.status] || withdrawalToneMap.pending;
            return (
              <View key={item._id} style={styles.historyCard}>
                <View style={styles.historyTopRow}>
                  <View style={styles.historyTitleWrap}>
                    <View style={[styles.historyIconWrap, { backgroundColor: tone.bg }]}>
                      <Ionicons name={tone.icon} size={sizes.iconMd} color={tone.accent} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.historyAmount}>{formatCurrency(item.amount, item.currency || wallet.currency)}</Text>
                      <Text style={styles.historyMeta}>{item.method === "bank" || item.bankDetails ? "Bank Transfer" : "UPI Withdrawal"}</Text>
                    </View>
                  </View>
                  <View style={[styles.statusChip, { backgroundColor: tone.bg }]}>
                    <Text style={[styles.statusChipText, { color: tone.text }]}>{tone.label}</Text>
                  </View>
                </View>

                <View style={styles.historyDetails}>
                  <View style={styles.historyDetailRow}>
                    <View style={styles.historyDetail}>
                      <Text style={styles.historyDetailLabel}>Payout To</Text>
                      <Text style={styles.historyDetailValue} numberOfLines={1}>
                        {item.upiId || item.bankDetails || item.bankName || "-"}
                      </Text>
                    </View>
                    <View style={[styles.historyDetail, styles.historyDetailRight]}>
                      <Text style={styles.historyDetailLabel}>Requested On</Text>
                      <Text style={styles.historyDetailValue}>{formatDate(item.createdAt)}</Text>
                    </View>
                  </View>
                  <View style={styles.historyDivider} />
                  <View style={styles.historyDetailRow}>
                    <View style={styles.historyDetail}>
                      <Text style={styles.historyDetailLabel}>Method</Text>
                      <Text style={styles.historyDetailValue}>{item.method === "bank" || item.bankDetails ? "Bank Account" : "UPI"}</Text>
                    </View>
                    <View style={[styles.historyDetail, styles.historyDetailRight]}>
                      <Text style={styles.historyDetailLabel}>Status</Text>
                      <Text style={styles.historyDetailValue}>{formatStatus(item.status)}</Text>
                    </View>
                  </View>
                </View>
              </View>
            );
          })
        ) : (
          <EmptyState title="No withdrawal requests yet" description="Withdrawal requests created by this account will appear here." />
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroCard: { borderRadius: radius.xl, padding: layout.cardPadding, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, gap: spacing.sm },
  heroHeader: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  heroEyebrow: { color: colors.muted, fontSize: fontSize.xs, fontWeight: "800", textTransform: "uppercase", letterSpacing: 1 },
  heroAmount: { marginTop: 4, color: colors.primary, fontSize: fontSize.hero, fontWeight: "900" },
  heroCaption: { marginTop: 4, color: colors.muted, fontSize: fontSize.sm, lineHeight: rs(18) },
  heroIconWrap: { width: rs(50), height: rs(50), borderRadius: radius.lg, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
  notesCard: { borderRadius: radius.lg, backgroundColor: "#fffbeb", padding: layout.cardPaddingCompact },
  notesTitle: { color: "#854d0e", fontSize: fontSize.base, fontWeight: "900" },
  noteRow: { marginTop: spacing.xs, flexDirection: "row", alignItems: "flex-start", gap: spacing.xs },
  noteText: { flex: 1, color: "#57534e", fontSize: fontSize.xs, lineHeight: rs(17), fontWeight: "600" },
  summaryGrid: { flexDirection: "row", gap: spacing.xs },
  summaryCard: { flex: 1, minWidth: 0, borderRadius: radius.lg, padding: layout.cardPaddingCompact, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.borderLight },
  summaryIconWrap: { width: rs(32), height: rs(32), borderRadius: radius.sm, alignItems: "center", justifyContent: "center" },
  summaryLabel: { marginTop: spacing.xs, color: colors.muted, fontSize: fontSize.xs, fontWeight: "700" },
  summaryValue: { marginTop: 2, color: colors.text, fontSize: fontSize.base, fontWeight: "900" },
  sectionCard: { borderRadius: radius.xl, padding: layout.cardPadding, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.borderLight },
  sectionTitle: { color: colors.text, fontSize: fontSize.xl, fontWeight: "900" },
  methodGrid: { marginTop: spacing.sm, gap: spacing.sm },
  methodCard: { borderRadius: radius.lg, borderWidth: 1, borderColor: colors.borderNeutral, backgroundColor: colors.card, padding: layout.cardPaddingCompact },
  methodCardActive: { borderColor: colors.primary, backgroundColor: colors.surfaceSoft },
  methodRadio: { width: rs(18), height: rs(18), borderRadius: radius.pill, borderWidth: 2, borderColor: "#cbd5e1", alignItems: "center", justifyContent: "center" },
  methodRadioActive: { borderColor: colors.primary, backgroundColor: colors.primary },
  methodRadioDot: { width: rs(7), height: rs(7), borderRadius: radius.pill, backgroundColor: colors.inverseText },
  methodIconWrap: { marginTop: spacing.xs, width: rs(44), height: rs(44), borderRadius: radius.md, backgroundColor: colors.card, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border },
  methodTitle: { marginTop: spacing.xs, color: colors.text, fontSize: fontSize.lg, fontWeight: "900" },
  methodDescription: { marginTop: 3, color: colors.muted, fontSize: fontSize.sm, lineHeight: rs(18) },
  methodBadge: { alignSelf: "flex-start", marginTop: spacing.xs, borderRadius: radius.pill, backgroundColor: colors.primaryTint, paddingHorizontal: padding.chipX, paddingVertical: padding.chipY - 1 },
  methodBadgeText: { color: colors.primaryDark, fontSize: fontSize.xs, fontWeight: "800" },
  fieldWrap: { marginTop: spacing.sm },
  fieldLabel: { marginBottom: spacing.xs, color: colors.textSecondary, fontSize: fontSize.xs, fontWeight: "800", textTransform: "uppercase", letterSpacing: 0.7 },
  input: { borderWidth: 1, borderColor: colors.borderNeutral, backgroundColor: colors.surface, borderRadius: radius.md, minHeight: layout.inputHeight, paddingHorizontal: padding.inputX, color: colors.text, fontSize: fontSize.base, fontWeight: "600" },
  inputDisabled: { opacity: 0.7 },
  upiVerifiedBox: { backgroundColor: "#ecfdf5", borderWidth: 1, borderColor: "#a7f3d0", padding: layout.cardPaddingCompact, borderRadius: radius.md, marginTop: spacing.xs },
  upiVerifiedTitle: { color: "#047857", fontSize: fontSize.xs, fontWeight: "900", textTransform: "uppercase" },
  upiDetailBox: { backgroundColor: colors.card, padding: spacing.xs, borderRadius: radius.sm, borderWidth: 1, borderColor: "#d1fae5" },
  upiDetailLabel: { color: colors.placeholder, fontSize: fontSize.xxs, fontWeight: "800", textTransform: "uppercase" },
  upiDetailValue: { color: colors.text, fontSize: fontSize.sm, fontWeight: "900", marginTop: 2 },
  upiHint: { color: colors.muted, fontSize: fontSize.xs, marginTop: spacing.xxs, fontWeight: "500" },
  bankChipsRow: { paddingVertical: 4, gap: spacing.xs },
  bankChip: { borderRadius: radius.pill, borderWidth: 1, borderColor: colors.borderLight, backgroundColor: colors.card, paddingHorizontal: padding.chipX, paddingVertical: padding.chipY },
  bankChipActive: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  bankChipText: { color: colors.textSecondary, fontSize: fontSize.xs, fontWeight: "700" },
  bankChipTextActive: { color: colors.primaryDark },
  amountInputWrap: { minHeight: layout.inputHeight, borderRadius: radius.md, borderWidth: 1, borderColor: colors.borderNeutral, backgroundColor: colors.surface, flexDirection: "row", alignItems: "center", paddingHorizontal: spacing.xs },
  currencyBadge: { borderRadius: radius.sm, backgroundColor: colors.card, paddingHorizontal: padding.chipX, paddingVertical: padding.chipY, borderWidth: 1, borderColor: colors.borderNeutral },
  currencyBadgeText: { color: colors.textSecondary, fontSize: fontSize.xs, fontWeight: "900" },
  amountInput: { flex: 1, color: colors.text, fontSize: fontSize.base, fontWeight: "700", paddingHorizontal: spacing.sm, minHeight: layout.inputHeight },
  maxButton: { borderRadius: radius.sm, backgroundColor: colors.card, paddingHorizontal: padding.chipX, paddingVertical: padding.chipY, borderWidth: 1, borderColor: colors.border },
  maxButtonText: { color: colors.primaryDark, fontSize: fontSize.xs, fontWeight: "900" },
  quickAmountRow: { marginTop: spacing.sm, flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
  quickAmountChip: { borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.primarySoft, paddingHorizontal: padding.chipX, paddingVertical: padding.chipY },
  quickAmountChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  quickAmountChipDisabled: { backgroundColor: colors.surface, borderColor: colors.borderNeutral },
  quickAmountText: { color: colors.primaryDark, fontSize: fontSize.xs, fontWeight: "900" },
  quickAmountTextActive: { color: colors.inverseText },
  quickAmountTextDisabled: { color: colors.placeholder },
  breakdownCard: { marginTop: spacing.sm, borderRadius: radius.lg, backgroundColor: colors.surface, padding: layout.cardPaddingCompact, gap: spacing.xs },
  breakdownBlock: { gap: 3 },
  breakdownLabel: { color: colors.muted, fontSize: fontSize.xs, fontWeight: "800", textTransform: "uppercase", letterSpacing: 0.7 },
  breakdownAmount: { color: colors.primary, fontSize: fontSize.heading, fontWeight: "900" },
  breakdownValue: { color: colors.text, fontSize: fontSize.base, fontWeight: "800" },
  securityBanner: { marginTop: spacing.sm, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceSoft, flexDirection: "row", alignItems: "flex-start", gap: spacing.xs, padding: layout.cardPaddingCompact },
  securityText: { flex: 1, color: colors.textSecondary, fontSize: fontSize.xs, lineHeight: rs(17), fontWeight: "700" },
  submitButton: { marginTop: spacing.sm, minHeight: buttons.heightLg },
  infoList: { marginTop: spacing.xs },
  infoRow: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm, paddingVertical: spacing.xs },
  infoIconWrap: { width: rs(34), height: rs(34), borderRadius: radius.sm, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" },
  infoLabel: { color: colors.textSecondary, fontSize: fontSize.sm, fontWeight: "800" },
  infoValue: { marginTop: 2, color: colors.muted, fontSize: fontSize.xs, lineHeight: rs(17), fontWeight: "600" },
  historyHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  historyCountPill: { borderRadius: radius.pill, backgroundColor: colors.primarySoft, paddingHorizontal: padding.chipX, paddingVertical: padding.chipY - 1 },
  historyCountText: { color: colors.primaryDark, fontSize: fontSize.xs, fontWeight: "900" },
  historyCard: { marginTop: spacing.sm, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.borderLight, backgroundColor: colors.card, padding: layout.cardPaddingCompact },
  historyTopRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: spacing.sm },
  historyTitleWrap: { flex: 1, flexDirection: "row", alignItems: "center", gap: spacing.xs },
  historyIconWrap: { width: rs(36), height: rs(36), borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  historyAmount: { color: colors.text, fontSize: fontSize.lg, fontWeight: "900" },
  historyMeta: { marginTop: 2, color: colors.muted, fontSize: fontSize.xs, fontWeight: "600" },
  statusChip: { borderRadius: radius.pill, paddingHorizontal: padding.chipX, paddingVertical: padding.chipY - 1 },
  statusChipText: { fontSize: fontSize.xs, fontWeight: "800" },
  historyDetails: { marginTop: spacing.xs, borderRadius: radius.md, backgroundColor: colors.surfaceSoft, padding: layout.cardPaddingCompact },
  historyDetailRow: { flexDirection: "row", gap: spacing.sm },
  historyDetail: { flex: 1 },
  historyDetailRight: { alignItems: "flex-end" },
  historyDetailLabel: { color: colors.placeholder, fontSize: fontSize.xxs, fontWeight: "800", textTransform: "uppercase", letterSpacing: 0.7 },
  historyDetailValue: { marginTop: 3, color: colors.text, fontSize: fontSize.sm, fontWeight: "800" },
  historyDivider: { height: 1, backgroundColor: colors.borderLight, marginVertical: spacing.xs },
  verifyBtn: { borderRadius: radius.md, paddingHorizontal: padding.inputX, height: layout.inputHeight, justifyContent: "center", alignItems: "center" },
  verifyBtnActive: { backgroundColor: colors.primary },
  verifyBtnDisabled: { backgroundColor: colors.surface },
  verifyBtnSuccess: { backgroundColor: "#ecfdf5" },
  verifyBtnText: { fontSize: fontSize.sm, fontWeight: "800" },
  verifyBtnTextActive: { color: colors.inverseText },
  verifyBtnTextDisabled: { color: colors.placeholder },
  verifyBtnTextSuccess: { color: "#10b981" }
});
