import { StyleSheet, Text, View } from "react-native";
import { Screen } from "../../components/UI";
import { colors, fontSize, rs, spacing } from "../../constants/theme";

export default function TermsScreen() {
  return (
    <Screen title="Terms & Conditions" subtitle="Last updated: October 2023">
      <View style={styles.content}>
        <Text style={styles.paragraph}>
          By accessing and using CouponX, you agree to comply with and be bound by the following Terms and Conditions.
        </Text>
        <Text style={styles.heading}>1. Account Usage</Text>
        <Text style={styles.paragraph}>
          You must be at least 18 years old to use CouponX. You are responsible for maintaining the confidentiality of your account credentials.
        </Text>
        <Text style={styles.heading}>2. Selling Coupons</Text>
        <Text style={styles.paragraph}>
          All coupons listed must be authentic and valid. Uploading forged, expired, or duplicate coupons is strictly prohibited and will result in Trust Score penalties. If your Trust Score falls below 40, your account is banned.
        </Text>
        <Text style={styles.heading}>3. Buying Coupons</Text>
        <Text style={styles.paragraph}>
          Once a coupon code is revealed, the purchase is final and non-refundable, unless the coupon is proven invalid through our dispute resolution process.
        </Text>
        <Text style={styles.heading}>4. Dispute Resolution</Text>
        <Text style={styles.paragraph}>
          If you encounter a fraudulent coupon, you must open a dispute within 24 hours of purchase. Our moderation team will investigate and make a final ruling.
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.sm, marginTop: spacing.xs },
  heading: { fontSize: fontSize.lg, fontWeight: "700", color: colors.text, marginTop: spacing.xs },
  paragraph: { fontSize: fontSize.base, lineHeight: rs(21), color: colors.textSecondary }
});
