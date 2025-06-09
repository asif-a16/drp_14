import { useEffect, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  View
} from "react-native";
import { useTheme } from "../../contexts/ThemeContext";
import { getUserStreak } from "../../lib/supabase";

export default function StreaksScreen() {
  const { colors } = useTheme();
  const [userStreak, setUserStreak] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  const fetchStreakData = async () => {
    try {
      const streak = await getUserStreak();
      setUserStreak(streak);
    } catch (error) {
      console.error("Error fetching streak data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStreakData();
  }, []);

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} showsVerticalScrollIndicator={false}>
      {/* Main Streak Card */}
      <View style={[
        styles.mainCard, 
        { 
          backgroundColor: colors.cardBackground, 
          shadowColor: colors.primary,
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.2,
          shadowRadius: 12,
          elevation: 8,
        }
      ]}>
        <Text style={styles.streakEmoji}>🔥</Text>
        <Text style={[styles.streakNumber, { color: colors.warning }]}>{userStreak}</Text>
        <Text style={[styles.streakLabel, { color: colors.text }]}>Day{userStreak !== 1 ? 's' : ''} Streak</Text>
        <Text style={[styles.streakDescription, { color: colors.textSecondary }]}>
          Keep up the great work! Every day counts.
        </Text>
      </View>

      {/* Streak Information */}
      <View style={styles.infoSection}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>How Streaks Work</Text>
        <View style={[
          styles.infoCard, 
          { 
            backgroundColor: colors.cardBackground, 
            shadowColor: colors.primary,
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.1,
            shadowRadius: 8,
            elevation: 3,
          }
        ]}>
          <Text style={[styles.infoText, { color: colors.text }]}>
            • Track your daily nutrition goals consistently
          </Text>
          <Text style={[styles.infoText, { color: colors.text }]}>
            • Log healthy foods to maintain your streak
          </Text>
          <Text style={[styles.infoText, { color: colors.text }]}>
            • Build healthy habits one day at a time
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    // backgroundColor will be set dynamically
  },
  mainCard: {
    margin: 20,
    borderRadius: 24,
    padding: 40,
    alignItems: "center",
  },
  streakEmoji: {
    fontSize: 80,
    marginBottom: 16,
  },
  streakNumber: {
    fontSize: 72,
    fontWeight: "bold",
    // color will be set dynamically
    marginBottom: 8,
  },
  streakLabel: {
    fontSize: 24,
    fontWeight: "600",
    // color will be set dynamically
    marginBottom: 12,
  },
  streakDescription: {
    fontSize: 16,
    // color will be set dynamically
    textAlign: "center",
    lineHeight: 22,
  },
  infoSection: {
    margin: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    // color will be set dynamically
    marginBottom: 16,
  },
  infoCard: {
    padding: 20,
    borderRadius: 16,
  },
  infoText: {
    fontSize: 16,
    // color will be set dynamically
    lineHeight: 24,
    marginBottom: 8,
  },
  motivationSection: {
    margin: 20,
  },
  motivationCard: {
    backgroundColor: "#fef3c7",
    padding: 20,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: "#fbbf24",
  },
  motivationText: {
    fontSize: 16,
    color: "#92400e",
    textAlign: "center",
    lineHeight: 22,
    fontWeight: "500",
  },
});
