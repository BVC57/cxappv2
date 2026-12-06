import { useEffect, useRef } from "react";
import { Animated, Image, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { buttons, colors, fontSize, layout, padding, radius, rs, shadows, sizes, spacing } from "../constants/theme";
import MainAppHeader from "./MainAppHeader";
import UserAvatar from "./UserAvatar";

const brandLogo = require("../../assets/icon-v2.png");

export { UserAvatar };

/**
 * Smooth three-dot blinking loader for buttons and inline states.
 */
export function ThreeDotsLoader({ color = colors.inverseText, size = 7, gap = 6, style }) {
  const dot1 = useRef(new Animated.Value(0.25)).current;
  const dot2 = useRef(new Animated.Value(0.25)).current;
  const dot3 = useRef(new Animated.Value(0.25)).current;

  useEffect(() => {
    const makePulse = (anim, delay) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(anim, { toValue: 1, duration: 240, useNativeDriver: true }),
          Animated.timing(anim, { toValue: 0.25, duration: 240, useNativeDriver: true }),
          Animated.delay(Math.max(0, 360 - delay))
        ])
      );

    const anim1 = makePulse(dot1, 0);
    const anim2 = makePulse(dot2, 160);
    const anim3 = makePulse(dot3, 320);

    anim1.start();
    anim2.start();
    anim3.start();

    return () => {
      anim1.stop();
      anim2.stop();
      anim3.stop();
    };
  }, [dot1, dot2, dot3]);

  return (
    <View style={[styles.dotsRow, { gap }, style]}>
      {[dot1, dot2, dot3].map((anim, index) => (
        <Animated.View
          key={index}
          style={{
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: color,
            opacity: anim,
            transform: [
              {
                scale: anim.interpolate({
                  inputRange: [0.25, 1],
                  outputRange: [0.82, 1.18]
                })
              }
            ]
          }}
        />
      ))}
    </View>
  );
}

/**
 * Shared screen wrapper with:
 * - Sticky top header (menu, notifications, profile)
 * - Proper safe-area insets + left/right/top/bottom gaps
 * - Centralized theme spacing
 */
export function Screen({
  title,
  subtitle,
  children,
  scroll = true,
  right = null,
  onRefresh,
  refreshing = false,
  showHeader = true,
  headerTitle,
  showBack,
  isTab = false,
  style,
  contentContainerStyle
}) {
  const insets = useSafeAreaInsets();
  const horizontalPadLeft = Math.max(insets.left, layout.screenPaddingX);
  const horizontalPadRight = Math.max(insets.right, layout.screenPaddingX);
  const topPad = showHeader ? layout.screenGapTop : Math.max(insets.top, spacing.xs) + layout.screenGapTop;
  const bottomPad = isTab ? layout.screenGapBottom : Math.max(insets.bottom, 0) + layout.screenGapBottom;

  const headerBlock =
    title || subtitle || right ? (
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          {title ? <Text style={styles.title}>{title}</Text> : null}
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
        {right}
      </View>
    ) : null;

  const refreshControl = onRefresh ? (
    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} tintColor={colors.primary} />
  ) : undefined;

  return (
    <View style={[styles.safe, style]}>
      {showHeader ? <MainAppHeader title={headerTitle} showBack={showBack} /> : null}
      {scroll ? (
        <ScrollView
          refreshControl={refreshControl}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingLeft: horizontalPadLeft,
              paddingRight: horizontalPadRight,
              paddingTop: topPad,
              paddingBottom: bottomPad
            },
            contentContainerStyle
          ]}
        >
          {headerBlock}
          {children}
        </ScrollView>
      ) : (
        <View
          style={[
            styles.fillContainer,
            {
              paddingLeft: horizontalPadLeft,
              paddingRight: horizontalPadRight,
              paddingTop: topPad,
              paddingBottom: bottomPad
            },
            contentContainerStyle
          ]}
        >
          {headerBlock}
          {children}
        </View>
      )}
    </View>
  );
}

export function Card({ children, style }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Field({
  label,
  value,
  onChangeText,
  placeholder,
  multiline = false,
  secureTextEntry = false,
  editable = true,
  keyboardType = "default"
}) {
  return (
    <View style={{ marginBottom: spacing.sm }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        multiline={multiline}
        secureTextEntry={secureTextEntry}
        editable={editable}
        keyboardType={keyboardType}
        style={[styles.input, multiline && styles.textArea, !editable && { opacity: 0.7 }]}
        placeholderTextColor={colors.placeholder}
      />
    </View>
  );
}

export function PrimaryButton({ label, onPress, disabled = false, loading = false, icon = null, style, textStyle }) {
  const isDisabled = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={[
        styles.primaryButton,
        disabled && !loading && styles.disabledButton,
        loading && styles.loadingButton,
        style
      ]}
    >
      {loading ? (
        <View style={styles.buttonLoadingWrap}>
          {label ? <Text style={[styles.primaryButtonText, textStyle]}>{label}</Text> : null}
          <ThreeDotsLoader color={colors.inverseText} size={7} gap={5} />
        </View>
      ) : (
        <>
          {icon}
          <Text style={[styles.primaryButtonText, textStyle]}>{label}</Text>
        </>
      )}
    </Pressable>
  );
}

export function SecondaryButton({ label, onPress, style, textStyle }) {
  return (
    <Pressable onPress={onPress} style={[styles.secondaryButton, style]}>
      <Text style={[styles.secondaryButtonText, textStyle]}>{label}</Text>
    </Pressable>
  );
}

export function LoadingView({ label = "Loading..." }) {
  return (
    <View style={styles.centered}>
      <Image source={brandLogo} style={styles.loadingLogo} resizeMode="contain" />
      <ThreeDotsLoader color={colors.primary} size={8} gap={7} />
      <Text style={styles.subtitle}>{label}</Text>
    </View>
  );
}

export function BrandLoadingScreen({ label = "Loading CouponX..." }) {
  return (
    <View style={styles.brandLoadingScreen}>
      <View style={styles.brandLoadingCard}>
        <Image source={brandLogo} style={styles.brandLoadingLogo} resizeMode="contain" />
        <ThreeDotsLoader color={colors.primary} size={9} gap={8} />
        <Text style={styles.brandLoadingText}>{label}</Text>
      </View>
    </View>
  );
}

export function EmptyState({ title, description }) {
  return (
    <Card style={styles.emptyCard}>
      <Ionicons name="alert-circle-outline" size={sizes.iconXl} color={colors.primary} />
      <Text style={[styles.title, { fontSize: fontSize.xl, marginTop: spacing.xs, textAlign: "center" }]}>{title}</Text>
      <Text style={[styles.subtitle, { textAlign: "center" }]}>{description}</Text>
    </Card>
  );
}

export function CouponTile({ coupon, onPress }) {
  return (
    <Pressable onPress={onPress} style={styles.couponTile}>
      <Text style={styles.couponBrand}>{coupon.platformName}</Text>
      <Text style={styles.couponTitle}>{coupon.title}</Text>
      <Text style={styles.couponMeta}>Price: {coupon.currency || "INR"} {coupon.sellingPrice}</Text>
      <Text style={styles.couponMeta}>Expires: {new Date(coupon.expiryDate).toLocaleDateString("en-IN")}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg
  },
  scrollContent: {
    flexGrow: 1,
    gap: layout.cardGap
  },
  fillContainer: {
    flex: 1,
    gap: layout.cardGap
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
    marginBottom: spacing.xxs
  },
  title: {
    fontSize: fontSize.heading,
    fontWeight: "900",
    color: colors.text
  },
  subtitle: {
    fontSize: fontSize.base,
    lineHeight: rs(20),
    color: colors.muted,
    marginTop: spacing.xxs
  },
  card: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    padding: layout.cardPadding,
    gap: spacing.xs,
    ...shadows.soft
  },
  label: {
    fontSize: fontSize.xs,
    fontWeight: "700",
    color: colors.muted,
    marginBottom: spacing.xs,
    textTransform: "uppercase"
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceSoft,
    borderRadius: radius.md,
    minHeight: layout.inputHeight,
    paddingHorizontal: padding.inputX,
    paddingVertical: padding.inputY,
    fontSize: fontSize.base,
    color: colors.text
  },
  textArea: {
    minHeight: rs(96),
    textAlignVertical: "top"
  },
  primaryButton: {
    backgroundColor: buttons.primaryBg,
    borderRadius: buttons.radius,
    minHeight: buttons.height,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: spacing.xs,
    paddingHorizontal: buttons.paddingX
  },
  disabledButton: {
    opacity: buttons.disabledOpacity
  },
  loadingButton: {
    opacity: 0.9
  },
  buttonLoadingWrap: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm
  },
  dotsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center"
  },
  primaryButtonText: {
    color: buttons.primaryText,
    fontWeight: "800",
    fontSize: buttons.fontSize
  },
  secondaryButton: {
    backgroundColor: buttons.secondaryBg,
    borderColor: buttons.secondaryBorder,
    borderWidth: 1,
    borderRadius: buttons.radius,
    minHeight: buttons.heightSm,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: buttons.paddingX
  },
  secondaryButtonText: {
    color: buttons.secondaryText,
    fontWeight: "700",
    fontSize: buttons.fontSize
  },
  centered: {
    flex: 1,
    minHeight: rs(220),
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm
  },
  loadingLogo: {
    width: rs(80),
    height: rs(80),
    borderRadius: radius.xl
  },
  brandLoadingScreen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.bg,
    padding: spacing.lg
  },
  brandLoadingCard: {
    width: "100%",
    maxWidth: rs(260),
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
    backgroundColor: colors.card,
    borderRadius: radius.xxl,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border
  },
  brandLoadingLogo: {
    width: rs(110),
    height: rs(110),
    borderRadius: radius.xl
  },
  brandLoadingText: {
    fontSize: fontSize.lg,
    fontWeight: "700",
    color: colors.muted,
    textAlign: "center"
  },
  emptyCard: {
    alignItems: "center",
    paddingVertical: spacing.xl
  },
  couponTile: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: layout.cardPadding,
    gap: spacing.xs
  },
  couponBrand: {
    color: colors.primaryDark,
    fontWeight: "700",
    fontSize: fontSize.md
  },
  couponTitle: {
    color: colors.text,
    fontWeight: "800",
    fontSize: fontSize.lg
  },
  couponMeta: {
    color: colors.muted,
    fontSize: fontSize.md
  }
});
