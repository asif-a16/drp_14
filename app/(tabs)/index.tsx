import { useFocusEffect } from '@react-navigation/native';
import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AddIntakeModal from "../../components/AddIntakeModal";
import CustomPopup from "../../components/CustomPopup";
import { useTheme } from "../../contexts/ThemeContext";
import { getUserPoints, getUserStreak, trackLogFoodPressed, trackScreenDuration } from "../../lib/supabase";

export default function HomeScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [userTokens, setUserTokens] = useState<number>(0);
  const [userStreak, setUserStreak] = useState<number>(0);
  const [modalVisible, setModalVisible] = useState(false);
  const [timeUntilTokens, setTimeUntilTokens] = useState<string>('');
  const [popup, setPopup] = useState<{
    visible: boolean;
    message: string;
    type?: 'success' | 'error' | 'warning' | 'info';
  }>({
    visible: false,
    message: '',
  });
  const screenStartTime = useRef<number | null>(null);

  const calculateTimeUntilSaturday2AM = () => {
    const now = new Date();
    const nextSaturday = new Date(now);

    // Get current day of week (0 = Sunday, 6 = Saturday)
    const currentDay = now.getUTCDay();

    // Calculate days until next Saturday
    let daysUntilSaturday = (6 - currentDay) % 7;

    // If it's Saturday but past 2AM UTC, wait for next Saturday
    if (currentDay === 6 && now.getUTCHours() >= 2) {
      daysUntilSaturday = 7;
    }

    // If it's not Saturday and we need to wait, or it's Saturday before 2AM
    if (daysUntilSaturday === 0 && (currentDay !== 6 || now.getUTCHours() < 2)) {
      daysUntilSaturday = 7;
    }

    // Set to next Saturday at 2AM UTC
    nextSaturday.setUTCDate(now.getUTCDate() + daysUntilSaturday);
    nextSaturday.setUTCHours(2, 0, 0, 0);

    const timeDiff = nextSaturday.getTime() - now.getTime();
    const days = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));

    return `${days}`;
  };

  const fetchData = async () => {
    try {
      const points = await getUserPoints();
      const streakData = await getUserStreak(); // getUserStreak now returns { streak, maxStreak }
      setUserTokens(points);
      setUserStreak(streakData.streak); // use streak property
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
    }
  };

  // Track screen time using useFocusEffect for better accuracy
  useFocusEffect(
    useCallback(() => {
      // Screen focused - start tracking and fetch data
      screenStartTime.current = Date.now();
      console.log('Home screen focused, started tracking');

      // Fetch fresh data whenever the screen is focused
      fetchData();

      // Update countdown immediately and start interval
      setTimeUntilTokens(calculateTimeUntilSaturday2AM());
      const countdownInterval = setInterval(() => {
        setTimeUntilTokens(calculateTimeUntilSaturday2AM());
      }, 1000);

      return () => {
        // Screen unfocused - end tracking
        if (screenStartTime.current !== null) {
          const duration = Math.round((Date.now() - screenStartTime.current) / 1000);
          console.log(`Home screen unfocused after ${duration} seconds`);

          // Only track if duration is reasonable
          if (duration > 0 && duration < 3600) { // 0 seconds to 1 hour
            trackScreenDuration('homescreen', duration);
          }

          screenStartTime.current = null;
        }

        // Clear countdown interval
        clearInterval(countdownInterval);
      };
    }, [])
  );

  useEffect(() => {
    fetchData();
  }, []);

  const handleAddSuccess = () => {
    fetchData();
  };
  // Helper function to get tokens color with smooth transition
  const getTokensColor = () => {
    if (userTokens <= 0) return "#dc2626"; // Red for 0 and negative
    if (userTokens >= 20) return "#16a34a"; // Green for 20 and above

    // Smooth transition from red (0) to green (20)
    const ratio = userTokens / 20; // 0 to 1

    // RGB values for red (220, 38, 38) and green (22, 163, 74)
    const red = Math.round(220 - (220 - 22) * ratio);
    const green = Math.round(38 + (163 - 38) * ratio);
    const blue = Math.round(38 + (74 - 38) * ratio);

    return `rgb(${red}, ${green}, ${blue})`;
  };

  const hidePopup = () => {
    setPopup({ ...popup, visible: false });
  };

  return (
    <ScrollView 
      style={[styles.container, { backgroundColor: colors.background }]} 
      contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}
      showsVerticalScrollIndicator={false}
    >

      {/* Main Stats Card */}
      <View style={[
        styles.statsCard,
        {
          backgroundColor: colors.cardBackground,
          shadowColor: colors.primary,
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.1,
          shadowRadius: 12,
          elevation: 8,
        }
      ]}>
        <View style={styles.tokensContainer}>
          <Text style={[styles.tokensLabel, { color: colors.textSecondary }]}>Current Tokens</Text>
          <Text style={[styles.tokensValue, { color: getTokensColor() }]}>
            {userTokens.toLocaleString()}
          </Text>
        </View>

        <TouchableOpacity
          onPress={() => {
            trackLogFoodPressed(); // Track the button press
            setModalVisible(true);
          }}
          style={[styles.addButton, { backgroundColor: colors.primary }]}
        >
          <Text style={styles.addButtonIcon}>+</Text>
            <Text style={styles.addButtonText}>Spend Tokens</Text>
        </TouchableOpacity>
      </View>

      {/* Streaks Section - Moved to bottom */}
      <View style={styles.footer}>
        <Text style={[styles.welcomeText, { color: colors.text, marginBottom: 40 }]}>More tokens in {timeUntilTokens} day{timeUntilTokens !== '1' ? 's' : ''}.</Text>
        <TouchableOpacity
          style={[
            styles.streakBadge,
            {
              backgroundColor: colors.cardBackground,
              shadowColor: colors.primary,
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.1,
              shadowRadius: 4,
              elevation: 4,
            }
          ]}
          onPress={() => router.push('/streaks')}
        >
          <Text style={styles.streakEmoji}>🔥</Text>
          <Text style={styles.streakNumber}>{userStreak}</Text>
        </TouchableOpacity>
      </View>

      <AddIntakeModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        onSuccess={handleAddSuccess}
      />
      <CustomPopup
        visible={popup.visible}
        message={popup.message}
        type={popup.type}
        onClose={hidePopup}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  streakBadge: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  streakEmoji: {
    fontSize: 16,
    marginRight: 4,
  },
  streakNumber: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#ff6b35",
    marginRight: 2,
  },
  streakText: {
    fontSize: 12,
    color: "#ff6b35",
    fontWeight: "600",
  },
  header: {
    padding: 24,
    paddingTop: 40,
    alignItems: "center",
  },
  footer: {
    padding: 24,
    alignItems: "center",
  },
  welcomeText: {
    fontSize: 16,
    fontWeight: "normal",
    marginBottom: 4,
  },
  subtitleText: {
    fontSize: 16,
  },
  statsCard: {
    margin: 20,
    borderRadius: 24,
    padding: 24,
  }, tokensContainer: {
    alignItems: "center",
    marginBottom: 24,
  },
  tokensLabel: {
    fontSize: 16,
    marginBottom: 8,
  },
  tokensValue: {
    fontSize: 48,
    fontWeight: "bold",
    marginBottom: 4,
  },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    borderRadius: 16,
  },
  addButtonIcon: {
    fontSize: 24,
    fontWeight: "bold",
    color: "white",
    marginRight: 8,
  },
  addButtonText: {
    fontSize: 18,
    fontWeight: "600",
    color: "white",
  },
});