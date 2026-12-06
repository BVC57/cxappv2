import { useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";
import { Ionicons } from "@expo/vector-icons";
import Toast from "react-native-toast-message";
import { api, extractError } from "../../api/client";
import MainAppHeader from "../../components/MainAppHeader";
import { ThreeDotsLoader } from "../../components/UI";
import { useAuth } from "../../auth/AuthContext";
import { buttons, colors, fontSize, layout, radius, rs, sizes, spacing } from "../../constants/theme";
import { calculatePlatformFeeBreakdown, PLATFORM_FEE_PERCENT } from "../../utils/platformFee";

const buildCheckoutHtml = ({ keyId, orderId, amount, name, description, email }) => `
<!DOCTYPE html>
<html>
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
  </head>
  <body style="display:flex;align-items:center;justify-content:center;height:100vh;background:#f8fafc;font-family:sans-serif;">
    <button id="pay" style="background:#16a34a;color:white;border:none;border-radius:16px;padding:16px 24px;font-weight:700;font-size:16px;">Pay Now</button>
    <script>
      const start = () => {
        const options = {
          key: "${keyId}",
          order_id: "${orderId}",
          amount: "${amount}",
          name: "${name}",
          description: "${description}",
          prefill: { email: "${email}" },
          theme: { color: "#16a34a" },
          handler: function (response) {
            window.ReactNativeWebView.postMessage(JSON.stringify({ type: "success", payload: response }));
          },
          modal: {
            ondismiss: function () {
              window.ReactNativeWebView.postMessage(JSON.stringify({ type: "dismissed" }));
            }
          }
        };
        const razorpay = new Razorpay(options);
        razorpay.on("payment.failed", function (response) {
          window.ReactNativeWebView.postMessage(JSON.stringify({ type: "failed", payload: response.error }));
        });
        razorpay.open();
      };
      document.getElementById("pay").addEventListener("click", start);
      setTimeout(start, 300);
    </script>
  </body>
</html>
`;

const formatCurrency = (value = 0, currency = "INR") => {
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(Number(value || 0));
  } catch {
    return `${currency} ${Number(value || 0).toFixed(2)}`;
  }
};

const formatDate = (value) =>
  new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });

export default function PaymentCheckoutScreen({ route, navigation }) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [processing, setProcessing] = useState(false);
  const [showGateway, setShowGateway] = useState(false);
  const { order, transaction, razorpayKey, coupon } = route.params;

  const orderAmount = Number(order?.amount || 0) / 100;
  const couponAmount = Number(coupon?.couponAmount || 0);
  const saveAmount = Math.max(0, couponAmount - orderAmount);
  const feeBreakdown =
    transaction?.platformFee != null && transaction?.sellerAmount != null
      ? {
          platformFee: Number(transaction.platformFee || 0),
          sellerAmount: Number(transaction.sellerAmount || 0),
          buyerPays: orderAmount
        }
      : calculatePlatformFeeBreakdown(orderAmount);

  const html = useMemo(
    () =>
      buildCheckoutHtml({
        keyId: razorpayKey,
        orderId: order.id,
        amount: order.amount,
        name: "CouponX",
        description: coupon.title,
        email: user?.email || ""
      }),
    [coupon.title, order.amount, order.id, razorpayKey, user?.email]
  );

  const onMessage = async (event) => {
    const message = JSON.parse(event.nativeEvent.data);
    if (message.type !== "success") {
      if (message.type === "dismissed") {
        setShowGateway(false);
      } else {
        Toast.show({ type: "error", text1: "Payment failed or cancelled" });
        setShowGateway(false);
      }
      return;
    }

    try {
      setProcessing(true);
      await api.post("/payments/verify-authorized", {
        transactionId: transaction._id,
        razorpayOrderId: message.payload.razorpay_order_id,
        razorpayPaymentId: message.payload.razorpay_payment_id,
        razorpaySignature: message.payload.razorpay_signature
      });
      await api.post(`/payments/reveal-coupon/${transaction._id}`);
      Toast.show({ type: "success", text1: "Payment completed. Check My Orders and confirm whether the coupon worked." });
      navigation.replace("Orders");
    } catch (error) {
      Toast.show({ type: "error", text1: extractError(error) });
      setShowGateway(false);
      navigation.goBack();
    } finally {
      setProcessing(false);
    }
  };

  return (
    <View style={styles.page}>
      <MainAppHeader title="Checkout" />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingLeft: Math.max(insets.left, layout.screenPaddingX),
            paddingRight: Math.max(insets.right, layout.screenPaddingX),
            paddingTop: layout.screenGapTop,
            paddingBottom: Math.max(insets.bottom, 0) + layout.screenGapBottom
          }
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.summaryCard}>
          <Text style={styles.sectionEyebrow}>Selected Coupon</Text>
          <Text style={styles.couponTitle}>{coupon?.title}</Text>
          <Text style={styles.couponMeta}>{coupon?.platformName} | Valid till {formatDate(coupon?.expiryDate)}</Text>

          <View style={styles.priceRow}>
            <View style={styles.priceBlock}>
              <Text style={styles.priceLabel}>Offer Price</Text>
              <Text style={styles.priceValue}>{formatCurrency(orderAmount, coupon?.currency || "INR")}</Text>
            </View>
            <View style={styles.priceBlock}>
              <Text style={styles.priceLabel}>Coupon Value</Text>
              <Text style={styles.priceMuted}>{formatCurrency(couponAmount || orderAmount, coupon?.currency || "INR")}</Text>
            </View>
            <View style={styles.priceBlock}>
              <Text style={styles.priceLabel}>You Save</Text>
              <Text style={styles.priceGreen}>{formatCurrency(saveAmount, coupon?.currency || "INR")}</Text>
            </View>
            <View style={styles.priceBlock}>
              <Text style={styles.priceLabel}>Platform Fee ({PLATFORM_FEE_PERCENT}%)</Text>
              <Text style={styles.priceGreen}>{formatCurrency(feeBreakdown.platformFee, coupon?.currency || "INR")}</Text>
            </View>
            <View style={styles.priceBlock}>
              <Text style={styles.priceLabel}>Seller Receives</Text>
              <Text style={styles.priceValue}>{formatCurrency(feeBreakdown.sellerAmount, coupon?.currency || "INR")}</Text>
            </View>
          </View>
        </View>

        <View style={styles.detailsCard}>
          <Text style={styles.cardTitle}>Payment Details</Text>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Coupon</Text>
            <Text style={styles.detailValue}>{coupon?.platformName}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Country</Text>
            <Text style={styles.detailValue}>{coupon?.country || "India"}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Payment Method</Text>
            <Text style={styles.detailValue}>Razorpay Secure Checkout</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Code Delivery</Text>
            <Text style={styles.detailValue}>Instant after payment</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Platform Fee</Text>
            <Text style={styles.detailValue}>{formatCurrency(feeBreakdown.platformFee, coupon?.currency || "INR")}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Seller Receives</Text>
            <Text style={styles.detailValue}>{formatCurrency(feeBreakdown.sellerAmount, coupon?.currency || "INR")}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Pricing Note</Text>
            <Text style={styles.detailValue}>
              Total payable stays {formatCurrency(feeBreakdown.buyerPays, coupon?.currency || "INR")}. The platform fee is included inside the sale amount.
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total Payable</Text>
            <Text style={styles.totalValue}>{formatCurrency(orderAmount, coupon?.currency || "INR")}</Text>
          </View>
        </View>

        <View style={styles.noticeCard}>
          <View style={styles.noticeIconWrap}>
            <Ionicons name="shield-checkmark-outline" size={sizes.iconMd} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.noticeTitle}>Safe payment</Text>
            <Text style={styles.noticeText}>After successful payment, your coupon code will be revealed in your orders.</Text>
          </View>
        </View>

        <Pressable style={styles.payButton} onPress={() => setShowGateway(true)} disabled={processing}>
          {processing ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
              <Text style={styles.payButtonText}>Verifying Payment</Text>
              <ThreeDotsLoader color={buttons.primaryText} size={7} gap={5} />
            </View>
          ) : (
            <>
              <Ionicons name="lock-closed-outline" size={sizes.iconSm} color={buttons.primaryText} />
              <Text style={styles.payButtonText}>Pay {formatCurrency(orderAmount, coupon?.currency || "INR")}</Text>
            </>
          )}
        </Pressable>
      </ScrollView>

      <Modal visible={showGateway} animationType="slide" onRequestClose={() => setShowGateway(false)}>
        <View style={styles.modalPage}>
          <View
            style={[
              styles.modalHeader,
              {
                paddingTop: Math.max(insets.top, spacing.sm) + spacing.xs,
                paddingLeft: Math.max(insets.left, layout.screenPaddingX),
                paddingRight: Math.max(insets.right, layout.screenPaddingX)
              }
            ]}
          >
            <Pressable style={styles.backButton} onPress={() => setShowGateway(false)}>
              <Ionicons name="close" size={sizes.iconMd} color={colors.text} />
            </Pressable>
            <Text style={styles.headerTitle}>Complete Payment</Text>
            <View style={{ width: rs(38) }} />
          </View>
          <View style={[styles.webviewWrap, { marginBottom: Math.max(insets.bottom, spacing.sm) }]}>
            <WebView source={{ html }} onMessage={onMessage} />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bgAlt },
  scrollContent: { gap: layout.cardGap },
  backButton: { width: rs(38), height: rs(38), borderRadius: radius.pill, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.borderLight, alignItems: "center", justifyContent: "center" },
  headerTitle: { color: colors.text, fontSize: fontSize.xl, fontWeight: "900" },
  summaryCard: { padding: layout.cardPadding, borderRadius: radius.xl, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.borderLight },
  sectionEyebrow: { color: colors.primary, fontSize: fontSize.xs, fontWeight: "900", textTransform: "uppercase", letterSpacing: 1.1 },
  couponTitle: { marginTop: spacing.xs, color: colors.text, fontSize: fontSize.heading, lineHeight: rs(28), fontWeight: "900" },
  couponMeta: { marginTop: 4, color: colors.muted, fontSize: fontSize.sm, lineHeight: rs(18) },
  priceRow: { marginTop: spacing.sm, gap: spacing.xs },
  priceBlock: { padding: layout.cardPaddingCompact, borderRadius: radius.md, backgroundColor: colors.surfaceSoft },
  priceLabel: { color: colors.muted, fontSize: fontSize.xs, fontWeight: "700" },
  priceValue: { marginTop: 3, color: colors.text, fontSize: fontSize.title, fontWeight: "900" },
  priceMuted: { marginTop: 3, color: colors.placeholder, fontSize: fontSize.xl, fontWeight: "800" },
  priceGreen: { marginTop: 3, color: colors.primary, fontSize: fontSize.title, fontWeight: "900" },
  detailsCard: { padding: layout.cardPadding, borderRadius: radius.xl, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.borderLight },
  cardTitle: { color: colors.text, fontSize: fontSize.lg, fontWeight: "900" },
  detailRow: { marginTop: spacing.sm, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  detailLabel: { color: colors.muted, fontSize: fontSize.sm, fontWeight: "600" },
  detailValue: { color: colors.text, fontSize: fontSize.sm, fontWeight: "800", textAlign: "right", flex: 1 },
  divider: { marginTop: spacing.sm, height: 1, backgroundColor: colors.borderLight },
  totalRow: { marginTop: spacing.sm, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  totalLabel: { color: colors.text, fontSize: fontSize.lg, fontWeight: "900" },
  totalValue: { color: colors.primary, fontSize: fontSize.heading, fontWeight: "900" },
  noticeCard: { padding: layout.cardPaddingCompact, borderRadius: radius.lg, backgroundColor: colors.surfaceSoft, borderWidth: 1, borderColor: colors.border, flexDirection: "row", alignItems: "flex-start", gap: spacing.sm },
  noticeIconWrap: { width: rs(40), height: rs(40), borderRadius: radius.md, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" },
  noticeTitle: { color: colors.text, fontSize: fontSize.base, fontWeight: "900" },
  noticeText: { marginTop: 3, color: colors.muted, fontSize: fontSize.sm, lineHeight: rs(18) },
  payButton: { minHeight: buttons.heightLg, borderRadius: buttons.radius, backgroundColor: buttons.primaryBg, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.xs },
  payButtonText: { color: buttons.primaryText, fontSize: buttons.fontSizeLg, fontWeight: "900" },
  modalPage: { flex: 1, backgroundColor: colors.bgAlt },
  modalHeader: { paddingBottom: spacing.sm, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  webviewWrap: { flex: 1, marginHorizontal: layout.screenPaddingX, borderRadius: radius.xl, overflow: "hidden", backgroundColor: colors.card }
});
