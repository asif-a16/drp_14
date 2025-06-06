import { useEffect, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  View
} from "react-native";
import { getUserStreak } from "../../lib/supabase";

export default function StreaksScreen() {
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
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Main Streak Card */}
      <View style={styles.mainCard}>
        <Text style={styles.streakEmoji}>🔥</Text>
        <Text style={styles.streakNumber}>{userStreak}</Text>
        <Text style={styles.streakLabel}>Day{userStreak !== 1 ? 's' : ''} Streak</Text>
        <Text style={styles.streakDescription}>
          Motivational text goes here.
        </Text>
      </View>

      {/* Streak Information */}
      <View style={styles.infoSection}>
        <Text style={styles.sectionTitle}>How Streaks Work</Text>
        <View style={styles.infoCard}>
          <Text style={styles.infoText}>
            • How do streaks work?
          </Text>
          <Text style={styles.infoText}>
            • We don't really know yet.
          </Text>
          <Text style={styles.infoText}>
            • Let's get some feedback!
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8f6ff",
  },
  mainCard: {
    backgroundColor: "white",
    margin: 20,
    borderRadius: 24,
    padding: 40,
    alignItems: "center",
    shadowColor: "#ff6b35",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },
  streakEmoji: {
    fontSize: 80,
    marginBottom: 16,
  },
  streakNumber: {
    fontSize: 72,
    fontWeight: "bold",
    color: "#ff6b35",
    marginBottom: 8,
  },
  streakLabel: {
    fontSize: 24,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 12,
  },
  streakDescription: {
    fontSize: 16,
    color: "#9ca3af",
    textAlign: "center",
    lineHeight: 22,
  },
  infoSection: {
    margin: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#374151",
    marginBottom: 16,
  },
  infoCard: {
    backgroundColor: "white",
    padding: 20,
    borderRadius: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  infoText: {
    fontSize: 16,
    color: "#374151",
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
