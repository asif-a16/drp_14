import { IconSymbol } from "@/components/ui/IconSymbol";
import { ColorPalette, ColorPalettes, useTheme } from "@/contexts/ThemeContext";
import { trackScreenDuration } from "@/lib/supabase";
import { useFocusEffect } from "@react-navigation/native";
import { Stack, router } from "expo-router";
import React, { useCallback, useRef } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const PALETTES: {
  name: string;
  key: ColorPalette;
  icon: string;
  description: string;
}[] = [
  { name: "Light", key: "light", icon: "☀️", description: "Clean and bright" },
  { name: "Dark", key: "dark", icon: "🌙", description: "Easy on the eyes" },
  {
    name: "Purple",
    key: "purple",
    icon: "💜",
    description: "Royal and elegant",
  },
  { name: "Ocean", key: "ocean", icon: "🌊", description: "Cool and calm" },
];

export default function SettingsScreen() {
  const { palette, colors, setPalette } = useTheme();
  const screenStartTime = useRef<number | null>(null);

  const insets = useSafeAreaInsets();

  useFocusEffect(
    useCallback(() => {
      const startTime = Date.now();
      screenStartTime.current = startTime;

      return () => {
        const endTime = Date.now();
        const duration = endTime - startTime;
        trackScreenDuration("settings", duration);
      };
    }, [])
  );

  const handlePaletteSelect = (selectedPalette: ColorPalette) => {
    setPalette(selectedPalette);
  };

  const handleBack = () => {
    router.back();
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Stack.Screen options={{ headerShown: false }} />
      <View
        style={[
          styles.container,
          { backgroundColor: colors.background, top: insets.top, paddingBottom: insets.bottom + 20},
        ]}
      >
        {/* Custom Header with Back Button */}
        <View
          style={[
            styles.headerContainer,
            {
              backgroundColor: colors.background,
              borderBottomColor: colors.textSecondary + "20",
            },
          ]}
        >
          <TouchableOpacity
            onPress={handleBack}
            style={styles.backButton}
            accessibilityLabel="Go back"
          >
            <IconSymbol size={28} name="arrow.left" color={colors.primary} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            Settings
          </Text>
        </View>

        <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
          {/* Theme Section */}
          <View
            style={[
              styles.section,
              {
                backgroundColor: colors.cardBackground,
                shadowColor: colors.primary,
              },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              <Text>🎨</Text> Theme Palette
            </Text>
            <Text
              style={[
                styles.sectionDescription,
                { color: colors.textSecondary },
              ]}
            >
              Choose a color scheme that suits your style
            </Text>

            <View style={styles.paletteGrid}>
              {PALETTES.map((paletteOption) => (
                <TouchableOpacity
                  key={paletteOption.key}
                  onPress={() => handlePaletteSelect(paletteOption.key)}
                  style={[
                    styles.paletteCard,
                    {
                      backgroundColor:
                        ColorPalettes[paletteOption.key].cardBackground,
                      shadowColor: ColorPalettes[paletteOption.key].primary,
                      shadowOffset: { width: 0, height: 2 },
                      shadowOpacity: 0.1,
                      shadowRadius: 6,
                      elevation: 4,
                    },
                    palette === paletteOption.key && styles.selectedCard,
                    palette === paletteOption.key && {
                      borderColor: colors.primary,
                    },
                  ]}
                >
                  <Text style={styles.paletteIcon}>{paletteOption.icon}</Text>
                  <Text
                    style={[
                      styles.paletteName,
                      { color: ColorPalettes[paletteOption.key].text },
                    ]}
                  >
                    {paletteOption.name}
                  </Text>
                  <Text
                    style={[
                      styles.paletteDescription,
                      { color: ColorPalettes[paletteOption.key].textSecondary },
                    ]}
                  >
                    {paletteOption.description}
                  </Text>
                  {palette === paletteOption.key && (
                    <View
                      style={[
                        styles.selectedBadge,
                        { backgroundColor: colors.primary },
                      ]}
                    >
                      <Text style={styles.selectedBadgeText}>✓</Text>
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Current Palette Preview */}
          <View
            style={[
              styles.section,
              {
                backgroundColor: colors.cardBackground,
                shadowColor: colors.primary,
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.1,
                shadowRadius: 12,
                elevation: 8,
              },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              <Text>🖼️</Text> Preview
            </Text>
            <View style={styles.previewContainer}>
              <View style={styles.colorRow}>
                <View
                  style={[
                    styles.colorSwatch,
                    { backgroundColor: colors.primary },
                  ]}
                />
                <Text style={[styles.colorLabel, { color: colors.text }]}>
                  Primary
                </Text>
              </View>
              <View style={styles.colorRow}>
                <View
                  style={[styles.colorSwatch, { backgroundColor: colors.text }]}
                />
                <Text style={[styles.colorLabel, { color: colors.text }]}>
                  Text
                </Text>
              </View>
              <View style={styles.colorRow}>
                <View
                  style={[
                    styles.colorSwatch,
                    { backgroundColor: colors.cardBackground },
                  ]}
                />
                <Text style={[styles.colorLabel, { color: colors.text }]}>
                  Cards
                </Text>
              </View>
            </View>
          </View>
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingTop: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.1)",
  },
  backButton: {
    padding: 12,
    position: "absolute",
    left: 8,
    zIndex: 1,
  },
  headerTitle: {
    flex: 1,
    fontSize: 20,
    fontWeight: "600",
    textAlign: "center",
    marginHorizontal: 40, // Give space for the back button
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
  },
  section: {
    margin: 20,
    borderRadius: 24,
    padding: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 8,
  },
  sectionDescription: {
    fontSize: 14,
    marginBottom: 20,
  },
  paletteGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 16,
  },
  paletteCard: {
    flex: 1,
    minWidth: 140,
    padding: 20,
    borderRadius: 16,
    alignItems: "center",
    borderWidth: 2,
    borderColor: "transparent",
    position: "relative",
  },
  selectedCard: {
    borderWidth: 3,
  },
  paletteIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  paletteName: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  paletteDescription: {
    fontSize: 12,
    textAlign: "center",
  },
  selectedBadge: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  selectedBadgeText: {
    color: "white",
    fontSize: 14,
    fontWeight: "bold",
  },
  previewContainer: {
    gap: 12,
  },
  colorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  colorSwatch: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  colorLabel: {
    fontSize: 16,
    fontWeight: "500",
  },
});
