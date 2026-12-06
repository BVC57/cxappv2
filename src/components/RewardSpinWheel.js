import { Animated, Easing, Pressable, StyleSheet, Text, View } from "react-native";
import { useEffect, useMemo, useRef, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { ThreeDotsLoader } from "./UI";
import { buttons, colors, fontSize, layout, padding, radius, rs, SCREEN_WIDTH, shadows, sizes, spacing } from "../constants/theme";

const DEFAULT_COINS = [5, 10, 15, 20, 25];
const SEGMENT_COLORS = ["#0d9488", "#16a34a", "#f59e0b", "#f97316", "#e11d48", "#6366f1"];
const WHEEL_SIZE = Math.min(rs(244), Math.max(196, SCREEN_WIDTH - 84));
const FACE_SIZE = WHEEL_SIZE - rs(26);
const HALF_FACE = FACE_SIZE / 2;
const RIM_DOT_COUNT = 12;

function buildSegments(spinRewards, rewardCoins) {
  let values = [];
  if (Array.isArray(spinRewards) && spinRewards.length >= 2) {
    values = spinRewards
      .map((item) => ({
        coins: Number(item?.coins || 0),
        label: item?.label || `${Number(item?.coins || 0)} Coins`
      }))
      .slice(0, 8);
  } else {
    values = DEFAULT_COINS.map((coins) => ({ coins, label: `${coins} Coins` }));
  }

  const normalizedReward = Number(rewardCoins || 0);
  if (normalizedReward > 0 && !values.some((item) => item.coins === normalizedReward)) {
    values[values.length - 1] = { coins: normalizedReward, label: `${normalizedReward} Coins` };
  }

  return values.map((item, index) => ({
    ...item,
    color: SEGMENT_COLORS[index % SEGMENT_COLORS.length]
  }));
}

function findSegmentIndex(segments, reward) {
  const rewardValue = Number(reward?.coins || 0);
  if (reward?.label) {
    const labelIndex = segments.findIndex(
      (segment) => segment.label.toLowerCase() === String(reward.label).toLowerCase()
    );
    if (labelIndex >= 0) return labelIndex;
  }
  const exactIndex = segments.findIndex((segment) => segment.coins === rewardValue);
  return exactIndex >= 0 ? exactIndex : 0;
}

export default function RewardSpinWheel({ spinStatus, spinRewards, lastReward, onSpin, onRewardApplied }) {
  const spinValue = useRef(new Animated.Value(0)).current;
  const currentRotation = useRef(0);
  const [segments, setSegments] = useState(() => buildSegments(spinRewards, lastReward?.coins));
  const [requesting, setRequesting] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [flashReward, setFlashReward] = useState(null);
  const [wonReward, setWonReward] = useState(lastReward || null);
  const [spinError, setSpinError] = useState("");

  useEffect(() => {
    if (!spinning) {
      setSegments(buildSegments(spinRewards, lastReward?.coins));
    }
  }, [spinRewards, lastReward?.coins, spinning]);

  useEffect(() => {
    if (lastReward) {
      setWonReward(lastReward);
    }
  }, [lastReward]);

  const nextSpinLabel = useMemo(() => {
    if (!spinStatus?.nextSpinAt) return "Ready now";
    return new Date(spinStatus.nextSpinAt).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit"
    });
  }, [spinStatus]);

  const canSpin = Boolean(spinStatus?.canSpin ?? true) && !spinning && !requesting;
  const sliceAngle = 360 / Math.max(1, segments.length);

  const rotateInterpolate = spinValue.interpolate({
    inputRange: [0, 36000],
    outputRange: ["0deg", "36000deg"]
  });

  const handleSpin = async () => {
    if (!canSpin) return;

    setSpinError("");
    setFlashReward(null);

    try {
      setRequesting(true);
      const result = await onSpin();
      setRequesting(false);

      if (result?.error) {
        setSpinError(result.error);
        return;
      }

      const reward = result && "reward" in result ? result.reward : result;
      if (!reward) {
        return;
      }

      const nextSegments = buildSegments(spinRewards, reward?.coins);
      const targetIndex = findSegmentIndex(nextSegments, reward);
      const step = 360 / nextSegments.length;
      const desiredMod = (360 - targetIndex * step) % 360;
      const baseMod = ((currentRotation.current % 360) + 360) % 360;
      const delta = (desiredMod - baseMod + 360) % 360;
      const finalRotation = currentRotation.current + 360 * 6 + delta;

      setSegments(nextSegments);
      setWonReward(reward);
      setSpinning(true);

      Animated.timing(spinValue, {
        toValue: finalRotation,
        duration: 4200,
        easing: Easing.bezier(0.16, 0.88, 0.2, 1),
        useNativeDriver: true
      }).start(async ({ finished }) => {
        if (!finished) {
          setSpinning(false);
          return;
        }

        currentRotation.current = finalRotation % 360;
        spinValue.setValue(currentRotation.current);
        setFlashReward(reward);
        setSpinning(false);
        if (onRewardApplied) {
          try {
            await onRewardApplied(reward);
          } catch {
            // Keep wheel state intact
          }
        }
      });
    } catch (error) {
      setRequesting(false);
      setSpinning(false);
      setSpinError(error?.message || "Unable to complete spin right now.");
    }
  };

  return (
    <View style={styles.card}>
      <LinearGradient colors={["#ffffff", "#f2fdf6"]} style={styles.wheelStage}>
        <View style={styles.stageHeader}>
          <View style={styles.liveTag}>
            <Ionicons name="sparkles" size={sizes.iconXs} color={colors.primary} />
            <Text style={styles.liveTagText}>DAILY REWARD WHEEL</Text>
          </View>
          <View style={[styles.statusBadge, spinStatus?.canSpin ? styles.statusBadgeReady : styles.statusBadgeUsed]}>
            <Text style={[styles.statusBadgeText, spinStatus?.canSpin ? styles.statusBadgeTextReady : styles.statusBadgeTextUsed]}>
              {spinStatus?.canSpin ? "Ready" : "Used Today"}
            </Text>
          </View>
        </View>

        <View style={styles.wheelArea}>
          <View style={styles.pointerWrap}>
            <View style={styles.pointerPin} />
            <View style={styles.pointerTriangle} />
          </View>

          <LinearGradient colors={["#064e3b", "#0f766e", "#022c22"]} style={styles.outerBezel}>
            {Array.from({ length: RIM_DOT_COUNT }).map((_, index) => {
              const angle = (360 / RIM_DOT_COUNT) * index;
              return (
                <View
                  key={index}
                  style={[
                    styles.rimDotWrap,
                    { transform: [{ rotate: `${angle}deg` }, { translateY: -(WHEEL_SIZE / 2 - rs(7)) }] }
                  ]}
                >
                  <View style={[styles.rimDot, index % 2 === 0 ? styles.rimDotGold : styles.rimDotMint]} />
                </View>
              );
            })}

            <View style={styles.innerRing}>
              <Animated.View style={[styles.wheelFace, { transform: [{ rotate: rotateInterpolate }] }]}>
                {segments.map((segment, index) => {
                  const startDeg = index * sliceAngle - sliceAngle / 2;
                  return (
                    <View
                      key={`${segment.label}-slice-${index}`}
                      style={[styles.wedgeLayer, { transform: [{ rotate: `${startDeg}deg` }] }]}
                    >
                      <View style={styles.rightClip}>
                        <View style={[styles.wedgeRotate, { transform: [{ rotate: `${sliceAngle}deg` }] }]}>
                          <View style={[styles.leftFill, { backgroundColor: segment.color }]} />
                        </View>
                      </View>
                    </View>
                  );
                })}

                {segments.map((segment, index) => {
                  const dividerAngle = index * sliceAngle - sliceAngle / 2;
                  return (
                    <View
                      key={`${segment.label}-div-${index}`}
                      style={[styles.dividerWrap, { transform: [{ rotate: `${dividerAngle}deg` }] }]}
                    >
                      <View style={styles.dividerLine} />
                    </View>
                  );
                })}

                {segments.map((segment, index) => {
                  const centerAngle = index * sliceAngle;
                  return (
                    <View
                      key={`${segment.label}-lbl-${index}`}
                      style={[
                        styles.coinChipWrap,
                        { transform: [{ rotate: `${centerAngle}deg` }, { translateY: -Math.round(HALF_FACE * 0.62) }] }
                      ]}
                    >
                      <View style={styles.coinChip}>
                        <Text style={styles.coinChipText}>{segment.coins}</Text>
                        <Text style={styles.coinChipSub}>COINS</Text>
                      </View>
                    </View>
                  );
                })}

                <Pressable onPress={handleSpin} disabled={!canSpin} style={styles.centerCapWrap}>
                  <LinearGradient colors={["#fde047", "#f59e0b", "#d97706"]} style={styles.centerCap}>
                    {requesting ? (
                      <ThreeDotsLoader color={colors.inverseText} size={5} gap={4} />
                    ) : (
                      <>
                        <Ionicons name={spinning ? "sync" : "flash"} size={sizes.iconSm} color={colors.inverseText} />
                        <Text style={styles.centerCapLabel}>{spinning ? "LUCK" : "SPIN"}</Text>
                      </>
                    )}
                  </LinearGradient>
                </Pressable>
              </Animated.View>
            </View>
          </LinearGradient>
        </View>

        <View style={[styles.rewardBanner, flashReward ? styles.rewardBannerWin : null]}>
          <Ionicons
            name={flashReward ? "trophy" : spinning ? "sparkles" : "gift-outline"}
            size={sizes.iconSm}
            color={flashReward ? colors.primary : colors.warning}
          />
          <Text style={[styles.rewardBannerText, flashReward ? styles.rewardBannerTextWin : null]} numberOfLines={1}>
            {requesting
              ? "Preparing your spin..."
              : spinning
                ? "Spinning for your reward..."
                : flashReward
                  ? `You won ${flashReward.coins || 0} Coins!`
                  : wonReward?.rewardLabel
                    ? `Today's Reward: ${wonReward.rewardLabel}`
                    : "Tap Spin Now to win daily coins"}
          </Text>
        </View>
      </LinearGradient>

      <View style={styles.infoBlock}>
        <Text style={styles.title}>Daily Spin Wheel</Text>
        <Text style={styles.subtitle}>
          Spin once per day to win CouponX coins and convert them into wallet checkout credit.
        </Text>

        <View style={styles.badgeRow}>
          <View style={styles.badge}>
            <Ionicons name="gift-outline" size={sizes.iconXs} color={colors.primary} />
            <Text style={styles.badgeText}>Today: {lastReward?.rewardLabel || flashReward?.rewardLabel || "Not spun yet"}</Text>
          </View>
          <View style={styles.badge}>
            <Ionicons name="time-outline" size={sizes.iconXs} color={colors.primary} />
            <Text style={styles.badgeText}>Next: {nextSpinLabel}</Text>
          </View>
        </View>

        <View style={styles.segmentRow}>
          {segments.map((segment, index) => (
            <View key={`${segment.label}-pill-${index}`} style={styles.segmentBadge}>
              <View style={[styles.segmentDot, { backgroundColor: segment.color }]} />
              <Text style={styles.segmentBadgeText}>{segment.label}</Text>
            </View>
          ))}
        </View>

        {spinError ? (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle" size={sizes.iconSm} color={colors.dangerLight} />
            <Text style={styles.errorText}>{spinError}</Text>
          </View>
        ) : null}

        <Pressable
          style={[styles.buttonWrap, !canSpin && !requesting && styles.buttonDisabled]}
          onPress={handleSpin}
          disabled={!canSpin}
        >
          <LinearGradient
            colors={canSpin ? [colors.primaryLight, colors.primaryDark] : ["#cbd5e1", "#94a3b8"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.buttonGradient}
          >
            {requesting ? (
              <View style={styles.buttonLoadingRow}>
                <Text style={styles.buttonText}>Starting Spin</Text>
                <ThreeDotsLoader color={buttons.primaryText} size={6} gap={5} />
              </View>
            ) : (
              <>
                <Ionicons name={spinStatus?.canSpin ? "play-circle" : "checkmark-circle"} size={sizes.iconMd} color={buttons.primaryText} />
                <Text style={styles.buttonText}>
                  {spinning ? "Spinning..." : spinStatus?.canSpin ? "Spin Now" : "Already Used Today"}
                </Text>
              </>
            )}
          </LinearGradient>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    overflow: "hidden",
    ...shadows.card
  },
  wheelStage: {
    padding: layout.cardPadding,
    alignItems: "center",
    gap: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight
  },
  stageHeader: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  liveTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: padding.chipX,
    paddingVertical: padding.chipY - 1,
    borderRadius: radius.pill
  },
  liveTagText: {
    fontSize: fontSize.xxs,
    fontWeight: "900",
    color: colors.primaryDark,
    letterSpacing: 0.8
  },
  statusBadge: {
    paddingHorizontal: padding.chipX,
    paddingVertical: padding.chipY - 1,
    borderRadius: radius.pill
  },
  statusBadgeReady: {
    backgroundColor: colors.primarySoft
  },
  statusBadgeUsed: {
    backgroundColor: colors.surface
  },
  statusBadgeText: {
    fontSize: fontSize.xs,
    fontWeight: "800"
  },
  statusBadgeTextReady: {
    color: colors.primaryDark
  },
  statusBadgeTextUsed: {
    color: colors.muted
  },
  wheelArea: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: rs(12),
    paddingBottom: rs(4)
  },
  pointerWrap: {
    position: "absolute",
    top: 0,
    zIndex: 20,
    alignItems: "center"
  },
  pointerPin: {
    width: rs(14),
    height: rs(14),
    borderRadius: rs(7),
    backgroundColor: colors.text,
    borderWidth: 2.5,
    borderColor: colors.inverseText,
    marginBottom: -4,
    zIndex: 2
  },
  pointerTriangle: {
    width: 0,
    height: 0,
    borderLeftWidth: 11,
    borderRightWidth: 11,
    borderTopWidth: 18,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderTopColor: colors.text
  },
  outerBezel: {
    width: WHEEL_SIZE,
    height: WHEEL_SIZE,
    borderRadius: WHEEL_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
    ...shadows.card
  },
  rimDotWrap: {
    position: "absolute",
    top: "50%",
    left: "50%",
    width: rs(8),
    height: rs(8),
    marginLeft: -rs(4),
    marginTop: -rs(4),
    alignItems: "center",
    justifyContent: "center"
  },
  rimDot: {
    width: rs(7),
    height: rs(7),
    borderRadius: rs(4)
  },
  rimDotGold: {
    backgroundColor: "#fde047"
  },
  rimDotMint: {
    backgroundColor: "#a7f3d0"
  },
  innerRing: {
    width: FACE_SIZE + 6,
    height: FACE_SIZE + 6,
    borderRadius: (FACE_SIZE + 6) / 2,
    backgroundColor: colors.card,
    alignItems: "center",
    justifyContent: "center"
  },
  wheelFace: {
    width: FACE_SIZE,
    height: FACE_SIZE,
    borderRadius: HALF_FACE,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden"
  },
  wedgeLayer: {
    position: "absolute",
    width: FACE_SIZE,
    height: FACE_SIZE,
    top: 0,
    left: 0
  },
  rightClip: {
    position: "absolute",
    left: HALF_FACE,
    top: 0,
    width: HALF_FACE,
    height: FACE_SIZE,
    overflow: "hidden"
  },
  wedgeRotate: {
    position: "absolute",
    left: -HALF_FACE,
    top: 0,
    width: FACE_SIZE,
    height: FACE_SIZE
  },
  leftFill: {
    position: "absolute",
    left: 0,
    top: 0,
    width: HALF_FACE,
    height: FACE_SIZE
  },
  dividerWrap: {
    position: "absolute",
    width: 2,
    height: FACE_SIZE,
    top: 0,
    left: HALF_FACE - 1,
    alignItems: "center"
  },
  dividerLine: {
    width: 2,
    height: HALF_FACE,
    backgroundColor: "rgba(255,255,255,0.65)"
  },
  coinChipWrap: {
    position: "absolute",
    top: "50%",
    left: "50%",
    width: rs(56),
    height: rs(36),
    marginLeft: -rs(28),
    marginTop: -rs(18),
    alignItems: "center",
    justifyContent: "center"
  },
  coinChip: {
    backgroundColor: "rgba(255,255,255,0.92)",
    paddingHorizontal: rs(7),
    paddingVertical: rs(3),
    borderRadius: radius.sm,
    alignItems: "center",
    ...shadows.soft
  },
  coinChipText: {
    color: colors.text,
    fontSize: fontSize.base,
    fontWeight: "900",
    lineHeight: rs(16)
  },
  coinChipSub: {
    color: colors.primaryDark,
    fontSize: rs(7),
    fontWeight: "900",
    letterSpacing: 0.4
  },
  centerCapWrap: {
    width: rs(56),
    height: rs(56),
    borderRadius: rs(28),
    backgroundColor: colors.card,
    padding: 3,
    ...shadows.card
  },
  centerCap: {
    flex: 1,
    borderRadius: rs(25),
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#fef08a"
  },
  centerCapLabel: {
    color: colors.inverseText,
    fontSize: fontSize.xxs,
    fontWeight: "900",
    letterSpacing: 1
  },
  rewardBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.borderLight,
    borderRadius: radius.pill,
    paddingHorizontal: padding.card,
    paddingVertical: padding.chipY
  },
  rewardBannerWin: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primaryBorder
  },
  rewardBannerText: {
    color: colors.textSecondary,
    fontSize: fontSize.sm,
    fontWeight: "800"
  },
  rewardBannerTextWin: {
    color: colors.primaryDark
  },
  infoBlock: {
    padding: layout.cardPadding,
    gap: spacing.sm
  },
  title: {
    fontSize: fontSize.title,
    fontWeight: "900",
    color: colors.text
  },
  subtitle: {
    fontSize: fontSize.sm,
    lineHeight: rs(19),
    color: colors.muted
  },
  badgeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderWidth: 1,
    borderColor: colors.borderLight,
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    paddingHorizontal: padding.chipX,
    paddingVertical: padding.chipY
  },
  badgeText: {
    fontSize: fontSize.xs,
    fontWeight: "700",
    color: colors.text
  },
  segmentRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs
  },
  segmentBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    paddingHorizontal: padding.chipX,
    paddingVertical: padding.chipY - 1
  },
  segmentDot: {
    width: 8,
    height: 8,
    borderRadius: 4
  },
  segmentBadgeText: {
    fontSize: fontSize.xs,
    fontWeight: "800",
    color: colors.text
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: "#fecdd3",
    borderRadius: radius.md,
    padding: layout.cardPaddingCompact
  },
  errorText: {
    flex: 1,
    color: colors.dangerText,
    fontSize: fontSize.sm,
    fontWeight: "700"
  },
  buttonWrap: {
    borderRadius: buttons.radius,
    overflow: "hidden"
  },
  buttonDisabled: {
    opacity: 0.7
  },
  buttonGradient: {
    minHeight: buttons.heightLg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    paddingHorizontal: buttons.paddingX
  },
  buttonLoadingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm
  },
  buttonText: {
    color: buttons.primaryText,
    fontSize: buttons.fontSizeLg,
    fontWeight: "900"
  }
});
