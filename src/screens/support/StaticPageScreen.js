import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { staticPages } from "../../data/staticPages.js";
import { Card, Screen } from "../../components/UI";
import { marketingContent } from "../../constants/marketingContent";
import { colors, fontSize, layout, radius, rs, sizes, spacing } from "../../constants/theme";

export default function StaticPageScreen({ route }) {
  const page = staticPages[route.params.pageId] || {
    title: "Information",
    subtitle: "Content is not available for this page.",
    heroLabel: "Info",
    heroAccent: colors.primary,
    heroSurface: colors.primarySoft,
    overview: "Content is not available for this page.",
    highlights: [],
    sections: [],
    faq: []
  };

  return (
    <Screen title={page.title} subtitle={page.subtitle || "Website informational content adapted for mobile."}>
      <View style={[styles.heroCard, { backgroundColor: page.heroSurface || colors.primarySoft }]}>
        <View style={[styles.heroIconWrap, { backgroundColor: colors.card }]}>
          <Ionicons name="document-text-outline" size={sizes.iconMd} color={page.heroAccent || colors.primary} />
        </View>
        <Text style={[styles.heroLabel, { color: page.heroAccent || colors.primary }]}>{page.heroLabel || "Information"}</Text>
        <Text style={styles.heroTagline}>{marketingContent.heroHeadline}</Text>
        <Text style={styles.heroOverview}>{page.overview}</Text>
      </View>

      {page.highlights?.length ? (
        <View style={styles.highlightGrid}>
          {page.highlights.map((item) => (
            <View key={item} style={styles.highlightCard}>
              <Ionicons name="checkmark-circle" size={sizes.iconSm} color={colors.primary} />
              <Text style={styles.highlightText}>{item}</Text>
            </View>
          ))}
        </View>
      ) : null}

      {page.sections?.map((section) => (
        <Card key={section.heading} style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>{section.heading}</Text>
          {section.body ? <Text style={styles.sectionBody}>{section.body}</Text> : null}
          {section.bullets?.length ? (
            <View style={styles.bulletGroup}>
              {section.bullets.map((bullet) => (
                <View key={bullet} style={styles.bulletRow}>
                  <View style={styles.bulletDot} />
                  <Text style={styles.bulletText}>{bullet}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </Card>
      ))}

      {page.faq?.length ? (
        <Card style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Frequently Asked Questions</Text>
          <View style={styles.faqGroup}>
            {page.faq.map(([question, answer]) => (
              <View key={question} style={styles.faqItem}>
                <Text style={styles.faqQuestion}>{question}</Text>
                <Text style={styles.faqAnswer}>{answer}</Text>
              </View>
            ))}
          </View>
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroCard: { borderRadius: radius.xl, padding: layout.cardPadding },
  heroIconWrap: { width: rs(46), height: rs(46), borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  heroLabel: { marginTop: spacing.xs, fontSize: fontSize.xs, fontWeight: "900", textTransform: "uppercase", letterSpacing: 1 },
  heroOverview: { marginTop: spacing.xs, color: colors.text, fontSize: fontSize.base, lineHeight: rs(21), fontWeight: "600" },
  heroTagline: { marginTop: spacing.xs, color: colors.text, fontSize: fontSize.xl, lineHeight: rs(24), fontWeight: "900" },
  highlightGrid: { gap: spacing.xs },
  highlightCard: { borderRadius: radius.lg, borderWidth: 1, borderColor: colors.borderLight, backgroundColor: colors.card, padding: layout.cardPaddingCompact, flexDirection: "row", alignItems: "flex-start", gap: spacing.xs },
  highlightText: { flex: 1, color: colors.textSecondary, fontSize: fontSize.sm, lineHeight: rs(19), fontWeight: "700" },
  sectionCard: { gap: spacing.xs },
  sectionTitle: { color: colors.text, fontSize: fontSize.xl, fontWeight: "900" },
  sectionBody: { color: colors.muted, fontSize: fontSize.sm, lineHeight: rs(20), fontWeight: "600" },
  bulletGroup: { gap: spacing.xs },
  bulletRow: { flexDirection: "row", alignItems: "flex-start", gap: spacing.xs },
  bulletDot: { width: 7, height: 7, borderRadius: radius.pill, marginTop: 6, backgroundColor: colors.primary },
  bulletText: { flex: 1, color: colors.textSecondary, fontSize: fontSize.sm, lineHeight: rs(19), fontWeight: "600" },
  faqGroup: { gap: spacing.xs },
  faqItem: { borderRadius: radius.md, backgroundColor: colors.surface, padding: layout.cardPaddingCompact },
  faqQuestion: { color: colors.text, fontSize: fontSize.base, lineHeight: rs(19), fontWeight: "800" },
  faqAnswer: { marginTop: 4, color: colors.muted, fontSize: fontSize.sm, lineHeight: rs(19), fontWeight: "600" }
});
