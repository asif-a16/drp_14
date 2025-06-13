import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  View
} from "react-native";
import BadgeCollection from "../../components/BadgeCollection";
import PointsChart from "../../components/PointsChart";
import { useTheme } from "../../contexts/ThemeContext";
import { calculateStreakFromPastPoints, getCurrentDayPoints, getPastPoints, PastPointsData, trackScreenDuration } from "../../lib/supabase";

export default function StreaksScreen() {
  const { colors } = useTheme();
  const [userStreak, setUserStreak] = useState<number>(0);
  const [maxStreak, setMaxStreak] = useState<number>(0);
  const [streakWarning, setStreakWarning] = useState<boolean>(false);
  const [pastPoints, setPastPoints] = useState<PastPointsData[]>([]);
  const [currentDayPoints, setCurrentDayPoints] = useState<number | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const screenStartTime = useRef<number | null>(null);

  const fetchStreakData = async () => {
    try {
      // Fetch all streak data and past points
      const [streakData, pointsData] = await Promise.all([
        calculateStreakFromPastPoints(),
        getPastPoints()
      ]);
      
      setUserStreak(streakData.currentStreak);
      setMaxStreak(streakData.maxStreak);
      setStreakWarning(streakData.streakWarning);
      setPastPoints(pointsData);

      // Try to get current day points separately to avoid blocking other data
      try {
        const currentPoints = await getCurrentDayPoints();
        setCurrentDayPoints(currentPoints);
      } catch (currentPointsError) {
        console.error("Error fetching current day points:", currentPointsError);
        setCurrentDayPoints(undefined); // Set to undefined if it fails
      }
      
    } catch (error) {
      console.error("Error fetching streak data:", error);
    } finally {
      setLoading(false);
    }
  };

  // Helper function to get streak message based on current day points
  const getStreakMessage = () => {
    if (currentDayPoints === undefined) return "Keep up the great work! Every day counts.";
    
    if (currentDayPoints > 0) {
      return `Great job! Your streak will increase to ${userStreak + 1} day${userStreak + 1 !== 1 ? 's' : ''} at the end of today.`;
    } else if (currentDayPoints < 0) {
      return userStreak > 0 
        ? `Your ${userStreak}-day streak will end today due to negative points. Log some healthy foods to save it!`
        : "Log some healthy foods to start building your streak!";
    } else {
      return userStreak > 0
        ? `Your ${userStreak}-day streak will end today if you don't log any food. Start tracking to keep it going!`
        : "Log some healthy foods to start your streak today!";
    }
  };

  // Helper function to get warning message
  const getWarningMessage = () => {
    if (currentDayPoints === undefined) return "Log some healthy food today to keep your streak going.";
    
    if (currentDayPoints < 0) {
      return `Your ${userStreak}-day streak will end today! Log some healthy food to get back to positive points.`;
    } else {
      return `Your ${userStreak}-day streak will end today if you don't log any food!`;
    }
  };

  // Track screen time using useFocusEffect only
  useFocusEffect(
    useCallback(() => {
      // Fetch data when screen is focused
      fetchStreakData();
      
      // Start tracking time
      screenStartTime.current = Date.now();
      console.log('Streaks screen focused, started tracking time');
      
      return () => {
        // Screen unfocused - end tracking
        if (screenStartTime.current !== null) {
          const duration = Math.round((Date.now() - screenStartTime.current) / 1000);
          console.log(`Streaks screen unfocused after ${duration} seconds`);
          
          // Only track if duration is reasonable
          if (duration > 0 && duration < 3600) { // 0 seconds to 1 hour
            trackScreenDuration('streaks', duration);
          }
          
          screenStartTime.current = null;
        }
      };
    }, [])
  );

  useEffect(() => {
    fetchStreakData();
  }, []);

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} showsVerticalScrollIndicator={false}>
      {/* Streak Warning */}
      {streakWarning && (
        <View style={[styles.warningCard, { backgroundColor: colors.warning + '20', borderColor: colors.warning }]}>
          <Text style={styles.warningEmoji}>⚠️</Text>
          <Text style={[styles.warningText, { color: colors.warning }]}>
            {getWarningMessage()}
          </Text>
        </View>
      )}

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
          {getStreakMessage()}
        </Text>
        {maxStreak > userStreak && (
          <Text style={[styles.maxStreakText, { color: colors.textSecondary }]}>
            Best streak: {maxStreak} days
          </Text>
        )}
      </View>

      {/* Points Chart */}
      <PointsChart data={pastPoints} currentDayPoints={currentDayPoints} />

      {/* Badge Collection */}
      <BadgeCollection 
        currentStreak={userStreak}
        maxStreak={maxStreak}
      />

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
  warningCard: {
    margin: 20,
    marginBottom: 10,
    borderRadius: 16,
    padding: 16,
    borderWidth: 2,
    alignItems: "center",
  },
  warningEmoji: {
    fontSize: 32,
    marginBottom: 8,
  },
  warningText: {
    fontSize: 16,
    fontWeight: "600",
    textAlign: "center",
    lineHeight: 22,
  },
  maxStreakText: {
    fontSize: 14,
    marginTop: 8,
    fontStyle: "italic",
  },
});
