import { Stack, router } from "expo-router";
import { useEffect, useState } from "react";
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { IconSymbol } from "../components/ui/IconSymbol";
import { useTheme } from "../contexts/ThemeContext";
import { supabase } from "../lib/supabase";

export default function InfoScreen() {
  const { colors } = useTheme();
  const [session, setSession] = useState<any>(null);

  const insets = useSafeAreaInsets();

  // Get current session and handle auth changes
  useEffect(() => {
    let authListener: any;

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        router.replace("/");
      } else {
        setSession(session);
      }
    });

    authListener = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        router.replace("/");
      } else {
        setSession(session);
      }
    });

    return () => {
      if (authListener?.data?.subscription) {
        authListener.data.subscription.unsubscribe();
      }
    };
  }, []);

  const handleBack = () => {
    router.back();
  };

  if (!session) return null;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <Stack.Screen options={{ headerShown: false }} />
      <View
        style={[
          styles.container,
          {
            backgroundColor: colors.background,
            top: insets.top,
            paddingBottom: insets.bottom + 20,
          },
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
            How it Works
          </Text>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          showsVerticalScrollIndicator={false}
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={styles.scrollContent}
        >
          <View style={styles.pageContainer}>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>
                How it works? ✨
              </Text>
              <Text style={styles.description}>
                You receive 5 Undiet tokens each week. Save them for future use or
                go into "overdraft" - there are no restrictions! Use tokens only
                for foods high in carbs and sugar. Everything else is unrestricted!
              </Text>
            </View>

            <View style={[styles.tokenCard, { borderColor: colors.textSecondary + "20" }]}>
              <Text style={[styles.tokenTitle, { color: colors.primary }]}>
                1 Token
              </Text>
              <Text style={styles.tokenItem}>
                • Side dish of rice, potatoes or noodles
              </Text>
              <Text style={styles.tokenItem}>
                • Slice of bread
              </Text>
              <Text style={styles.tokenItem}>
                • Small sweet treat
              </Text>
              <Text style={styles.tokenItem}>
                • 1/2 pint of beer 🍺
              </Text>
            </View>

            <View style={[styles.tokenCard, { borderColor: colors.textSecondary + "20" }]}>
              <Text style={[styles.tokenTitle, { color: colors.primary }]}>
                2 Tokens
              </Text>
              <Text style={styles.tokenItem}>
                • Main course (pizza, pasta or egg fried rice) 🍕
              </Text>
              <Text style={styles.tokenItem}>
                • Sandwich
              </Text>
              <Text style={styles.tokenItem}>
                • Sweet pastry (danish)
              </Text>
            </View>

            <View style={[styles.tokenCard, { borderColor: colors.textSecondary + "20" }]}>
              <Text style={[styles.tokenTitle, { color: colors.primary }]}>
                3 Tokens
              </Text>
              <Text style={styles.tokenItem}>
                • Full meal without dessert (burger and chips, curry with rice
                and naan) 🍔
              </Text>
              <Text style={styles.tokenItem}>
                • Dessert (slice of cake) 🍰
              </Text>
            </View>

            <View style={[styles.tokenCard, { borderColor: colors.textSecondary + "20" }]}>
              <Text style={[styles.tokenTitle, { color: colors.primary }]}>
                4 Tokens
              </Text>
              <Text style={styles.tokenItem}>
                • Holiday mode: enjoy without restrictions for one full day!
                Use this for actual holidays only 🏖️
              </Text>
            </View>

            <View style={styles.section}>
              <Text style={styles.limitationsTitle}>
                Keep in Mind 💡
              </Text>
              <Text style={styles.limitations}>
                Foods that are moderately high in sugar (like fruits and alcohol)
                aren't part of the token system, but we recommend enjoying them in
                moderation for the best results.
              </Text>
            </View>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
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
    paddingTop: 8,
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
    marginHorizontal: 40,
  },
  scrollContent: {
    padding: 20,
  },
  pageContainer: {
    paddingHorizontal: 4,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: "700",
    marginBottom: 12,
    color: "#000000",
  },
  description: {
    fontSize: 16,
    lineHeight: 24,
    color: "#000000",
  },
  tokenCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,
    backgroundColor: "#FFFFFF",
  },
  tokenTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 12,
  },
  tokenItem: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 6,
    color: "#000000",
  },
  limitationsTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 8,
    color: "#000000",
  },
  limitations: {
    fontSize: 14,
    lineHeight: 20,
    fontStyle: "italic",
    color: "#000000",
  },
});
