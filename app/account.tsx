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
import Account from "../components/Account";
import { IconSymbol } from "../components/ui/IconSymbol";
import { useTheme } from "../contexts/ThemeContext";
import { supabase } from "../lib/supabase";

export default function AccountScreen() {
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
            Account
          </Text>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          showsVerticalScrollIndicator={false}
          contentInsetAdjustmentBehavior="automatic"
        >
          <Account session={session} />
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
    marginHorizontal: 40, // Give space for the back button
  },
});
