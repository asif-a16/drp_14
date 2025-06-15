import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ScrollView,
  StyleSheet
} from "react-native";
import PointsChart from "../../components/PointsChart";
import { useTheme } from "../../contexts/ThemeContext";
import { getCurrentDayPoints, getPastPoints, PastPointsData, trackScreenDuration } from "../../lib/supabase";

export default function StreaksScreen() {
  const { colors } = useTheme();
  const [pastPoints, setPastPoints] = useState<PastPointsData[]>([]);
  const [currentDayPoints, setCurrentDayPoints] = useState<number | undefined>(undefined);
  const screenStartTime = useRef<number | null>(null);

  const fetchStreakData = async () => {
    try {
      // Fetch streak and max streak directly from user_stats
      const pointsData = await getPastPoints();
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
      {/* Points Chart */}
      <PointsChart data={pastPoints} currentDayPoints={currentDayPoints} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});