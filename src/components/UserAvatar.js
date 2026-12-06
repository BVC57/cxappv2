import { Image, StyleSheet, Text, View } from "react-native";
import { colors, rf, sizes } from "../constants/theme";

export default function UserAvatar({ uri, name, size = sizes.avatarMd }) {
  const initials = String(name || "U")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  if (uri) {
    return <Image source={{ uri }} style={{ width: size, height: size, borderRadius: size / 2 }} />;
  }

  return (
    <View style={[styles.avatarFallback, { width: size, height: size, borderRadius: size / 2 }]}>
      <Text style={[styles.avatarFallbackText, { fontSize: rf(Math.max(12, Math.round(size * 0.34))) }]}>{initials}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  avatarFallback: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primaryTint,
    borderWidth: 1,
    borderColor: colors.primaryBorder
  },
  avatarFallbackText: {
    color: colors.primaryDark,
    fontWeight: "800"
  }
});
