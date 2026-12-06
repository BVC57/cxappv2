import { StyleSheet, Text, View } from "react-native";
import { Screen } from "../../components/UI";
import { colors, fontSize, rs, spacing } from "../../constants/theme";

export default function PrivacyPolicyScreen() {
  return (
    <Screen title="Privacy Policy" subtitle="Last updated: October 2023">
      <View style={styles.content}>
        <Text style={styles.paragraph}>
          Welcome to CouponX! Your privacy is very important to us. This Privacy Policy outlines how we collect, use, and protect your data when you use the CouponX mobile application.
        </Text>
        <Text style={styles.heading}>1. Data Collection</Text>
        <Text style={styles.paragraph}>
          We collect information that you provide directly to us, such as your name, email address, profile picture, and the coupon data you upload. We may also collect device information to ensure security and app stability.
        </Text>
        <Text style={styles.heading}>2. How We Use Your Data</Text>
        <Text style={styles.paragraph}>
          Your data is used to provide the coupon marketplace service, verify the authenticity of coupons via AI, process payments securely, and maintain a Trust Score for all users.
        </Text>
        <Text style={styles.heading}>3. Data Sharing</Text>
        <Text style={styles.paragraph}>
          We do not sell your personal data. We may share necessary transaction details with third-party payment processors to complete a purchase.
        </Text>
        <Text style={styles.heading}>4. Security</Text>
        <Text style={styles.paragraph}>
          We implement industry-standard security measures to protect your sensitive information. Your authentication tokens and passwords are encrypted securely.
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
