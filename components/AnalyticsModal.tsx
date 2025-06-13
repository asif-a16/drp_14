import React, { useEffect, useState } from 'react';
import {
    Dimensions,
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { LineChart } from 'react-native-chart-kit';
import { useTheme } from '../contexts/ThemeContext';
import { getTodayDateString, getUserAnalytics, UserData } from '../lib/supabase';

interface AnalyticsModalProps {
  visible: boolean;
  onClose: () => void;
}

const { width } = Dimensions.get('window');

export default function AnalyticsModal({ visible, onClose }: AnalyticsModalProps) {
  const { colors } = useTheme();
  const [analyticsData, setAnalyticsData] = useState<UserData[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      // Get last 30 days of data - fix the date range logic
      const endDate = getTodayDateString(); // Today
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 30);
      const formattedStartDate = startDate.toISOString().split('T')[0];
      
      console.log(`Fetching analytics from ${formattedStartDate} to ${endDate}`);
      const data = await getUserAnalytics(formattedStartDate, endDate);
      console.log(`Retrieved ${data.length} days of analytics data`);
      setAnalyticsData(data);
    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (visible) {
      fetchAnalytics();
    }
  }, [visible]);

  const getTotalScreenTime = () => {
    return analyticsData.reduce((total, day) => 
      total + (day.duration_homescreen || 0) + (day.duration_streaks || 0) + (day.duration_settings || 0), 0
    );
  };

  const getTotalFoodLogs = () => {
    return analyticsData.reduce((total, day) => total + (day.number_of_times_log_food_pressed || 0), 0);
  };

  const getAverageScreenTime = () => {
    const total = getTotalScreenTime();
    return analyticsData.length > 0 ? Math.round(total / analyticsData.length) : 0;
  };

  const chartData = {
    labels: analyticsData.slice(-7).map(item => {
      const date = new Date(item.date);
      return `${date.getMonth() + 1}/${date.getDate()}`;
    }),
    datasets: [
      {
        data: analyticsData.slice(-7).map(item => {
          const total = (item.duration_homescreen || 0) + (item.duration_streaks || 0) + (item.duration_settings || 0);
          return Math.max(total, 0); // Ensure no negative values for chart
        }),
        color: (opacity = 1) => colors.primary + Math.round(opacity * 255).toString(16),
        strokeWidth: 3,
      },
    ],
  };

  const chartConfig = {
    backgroundColor: colors.cardBackground,
    backgroundGradientFrom: colors.cardBackground,
    backgroundGradientTo: colors.cardBackground,
    decimalPlaces: 0,
    color: (opacity = 1) => colors.primary + Math.round(opacity * 255).toString(16),
    labelColor: (opacity = 1) => colors.text + Math.round(opacity * 255).toString(16),
    style: { borderRadius: 16 },
    propsForDots: {
      r: '6',
      strokeWidth: '2',
      stroke: colors.primary,
    },
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={[styles.modal, { backgroundColor: colors.cardBackground }]}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.text }]}>📊 Usage Analytics</Text>
            <TouchableOpacity
              style={[styles.closeButton, { backgroundColor: colors.primaryLight }]}
              onPress={onClose}
            >
              <Text style={[styles.closeButtonText, { color: colors.primary }]}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Summary Stats */}
            <View style={[styles.statsContainer, { backgroundColor: colors.background }]}>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: colors.primary }]}>
                  {Math.round(getTotalScreenTime() / 60)}m
                </Text>
                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Total Time</Text>
              </View>
              
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: colors.primary }]}>
                  {Math.round(getAverageScreenTime() / 60)}m
                </Text>
                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Daily Avg</Text>
              </View>
              
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: colors.primary }]}>
                  {getTotalFoodLogs()}
                </Text>
                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Food Logs</Text>
              </View>
            </View>

            {/* Screen Time Chart */}
            {analyticsData.length > 0 && (
              <View style={styles.chartContainer}>
                <Text style={[styles.chartTitle, { color: colors.text }]}>Daily Screen Time (Last 7 Days)</Text>
                <LineChart
                  data={chartData}
                  width={width - 80}
                  height={200}
                  chartConfig={chartConfig}
                  bezier
                  style={styles.chart}
                />
              </View>
            )}

            {/* Screen Breakdown */}
            <View style={[styles.breakdownContainer, { backgroundColor: colors.background }]}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Screen Time Breakdown</Text>
              
              <View style={styles.breakdownItem}>
                <Text style={[styles.breakdownLabel, { color: colors.text }]}>🏠 Home Screen</Text>
                <Text style={[styles.breakdownValue, { color: colors.primary }]}>
                  {Math.round(analyticsData.reduce((sum, day) => sum + (day.duration_homescreen || 0), 0) / 60)}m
                </Text>
              </View>
              
              <View style={styles.breakdownItem}>
                <Text style={[styles.breakdownLabel, { color: colors.text }]}>🔥 Streaks</Text>
                <Text style={[styles.breakdownValue, { color: colors.primary }]}>
                  {Math.round(analyticsData.reduce((sum, day) => sum + (day.duration_streaks || 0), 0) / 60)}m
                </Text>
              </View>
              
              <View style={styles.breakdownItem}>
                <Text style={[styles.breakdownLabel, { color: colors.text }]}>⚙️ Settings</Text>
                <Text style={[styles.breakdownValue, { color: colors.primary }]}>
                  {Math.round(analyticsData.reduce((sum, day) => sum + (day.duration_settings || 0), 0) / 60)}m
                </Text>
              </View>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modal: {
    width: width * 0.95,
    maxHeight: '90%',
    borderRadius: 24,
    padding: 0,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
    paddingBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 20,
    borderRadius: 16,
    marginBottom: 20,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  chartContainer: {
    marginBottom: 20,
  },
  chartTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
    textAlign: 'center',
  },
  chart: {
    borderRadius: 16,
    alignSelf: 'center',
  },
  breakdownContainer: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
  },
  breakdownItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  breakdownLabel: {
    fontSize: 16,
    fontWeight: '500',
  },
  breakdownValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
});
