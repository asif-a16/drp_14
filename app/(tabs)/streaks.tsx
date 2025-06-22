import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useRef, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  View
} from "react-native";
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import BadgeCollection from "../../components/BadgeCollection";
import { useTheme } from "../../contexts/ThemeContext";
import { getUserStreak, trackScreenDuration } from "../../lib/supabase";

export default function StreaksScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [streakData, setStreakData] = useState<{ streak: number; maxStreak: number }>({ streak: 0, maxStreak: 0 });
  const [loading, setLoading] = useState(true);
  const screenStartTime = useRef<number | null>(null);
  const trackingInvalidated = useRef<boolean>(false);

  const fetchStreakData = async () => {
    try {
      const data = await getUserStreak();
      setStreakData(data);
    } catch (error) {
      console.error("Error fetching streak data:", error);
    } finally {
      setLoading(false);
    }
  };

  // Track screen time using useFocusEffect
  useFocusEffect(
    useCallback(() => {
      // Fetch data when screen is focused
      fetchStreakData();
      
      // Start tracking time
      screenStartTime.current = Date.now();
      trackingInvalidated.current = false;
      console.log('Streaks screen focused, started tracking time');
      
      return () => {
        // Screen unfocused - end tracking only if not invalidated
        if (screenStartTime.current !== null && !trackingInvalidated.current) {
          const duration = Math.round((Date.now() - screenStartTime.current) / 1000);
          console.log(`Streaks screen unfocused after ${duration} seconds`);
          
          // Only track if duration is reasonable
          if (duration > 0 && duration < 3600) { // 0 seconds to 1 hour
            trackScreenDuration('streaks', duration);
          }
        }
        
        screenStartTime.current = null;
        trackingInvalidated.current = false;
      };
    }, [])
  );

  return (
    <ScrollView 
      style={[styles.container, { backgroundColor: colors.background }]} 
      contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}
      showsVerticalScrollIndicator={false}
    >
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
        <Text style={[styles.streakNumber, { color: colors.primary }]}>{typeof streakData.streak === 'number' ? streakData.streak : '0'}</Text>
        <Text style={[styles.streakLabel, { color: colors.text }]}>
          Day{streakData.streak !== 1 ? 's' : ''} Streak
        </Text>
        <Text style={[styles.streakDescription, { color: colors.textSecondary }]}>
          Keep logging your meals to maintain your streak!
        </Text>
        {streakData.maxStreak > streakData.streak ? (
          <Text style={[styles.maxStreakText, { color: colors.textSecondary }]}>
            Best streak: {streakData.maxStreak} days
          </Text>
        ) : null}
      </View>

      {/* Badge Collection */}
      <BadgeCollection 
        cs={streakData.streak} 
        ms={streakData.maxStreak} 
      />

      {/* Streak Information */}
      <View style={[
        styles.infoSection, 
        { 
          backgroundColor: colors.cardBackground,
          shadowColor: colors.primary,
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.1,
          shadowRadius: 8,
          elevation: 3,
        }
      ]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>How Streaks Work</Text>
        <View style={styles.infoList}>
          <Text style={[styles.infoText, { color: colors.text }]}>
            • Log at least one meal per day to maintain your streak
          </Text>
          <Text style={[styles.infoText, { color: colors.text }]}>
            • Your streak resets if you miss a day
          </Text>
          <Text style={[styles.infoText, { color: colors.text }]}>
            • Higher streaks show your consistency in tracking nutrition
          </Text>
          <Text style={[styles.infoText, { color: colors.text }]}>
            • Unlock badges by reaching streak milestones
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
    marginBottom: 8,
  },
  streakLabel: {
    fontSize: 24,
    fontWeight: "600",
    marginBottom: 12,
  },
  streakDescription: {
    fontSize: 16,
    textAlign: "center",
    lineHeight: 22,
  },
  maxStreakText: {
    fontSize: 14,
    textAlign: "center",
    marginTop: 8,
    fontStyle: 'italic',
  },
  infoSection: {
    margin: 20,
    borderRadius: 16,
    padding: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 16,
  },
  infoList: {
    gap: 8,
  },
  infoText: {
    fontSize: 15,
    lineHeight: 22,
  },
});