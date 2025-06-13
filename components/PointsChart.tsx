import React from 'react';
import { Dimensions, StyleSheet, Text, View } from 'react-native';
import { LineChart } from 'react-native-chart-kit';
import { useTheme } from '../contexts/ThemeContext';
import { PastPointsData, getTodayDateString } from '../lib/supabase';

interface PointsChartProps {
  data: PastPointsData[];
  currentDayPoints?: number;
}

const { width } = Dimensions.get('window');

export default function PointsChart({ data, currentDayPoints }: PointsChartProps) {
  const { colors } = useTheme();

  // Show empty state only if we have no past data AND no current day points data at all
  if (data.length === 0 && currentDayPoints === undefined) {
    return (
      <View style={[styles.emptyContainer, { backgroundColor: colors.cardBackground }]}>
        <Text style={styles.emptyIcon}>📈</Text>
        <Text style={[styles.emptyTitle, { color: colors.text }]}>No Data Yet</Text>
        <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
          Points history will appear here as you track your progress
        </Text>
      </View>
    );
  }

  // Prepare chart data including current day if available (including negative values)
  const allData = [...data];
  if (currentDayPoints !== undefined) {
    const today = getTodayDateString();
    allData.push({
      id: 'current-day',
      user_id: 'current',
      date: today,
      points: currentDayPoints
    });
  }

  // If we still have no data after adding current day, show empty state
  if (allData.length === 0) {
    return (
      <View style={[styles.emptyContainer, { backgroundColor: colors.cardBackground }]}>
        <Text style={styles.emptyIcon}>📈</Text>
        <Text style={[styles.emptyTitle, { color: colors.text }]}>No Data Yet</Text>
        <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
          Points history will appear here as you track your progress
        </Text>
      </View>
    );
  }

  // Calculate min and max values to determine appropriate range
  const allPoints = allData.map(item => item.points);
  const minValue = Math.min(...allPoints);
  const maxValue = Math.max(...allPoints);
  
  // Round to nearest 25 for better axis display
  const roundedMin = Math.floor(minValue / 25) * 25;
  const roundedMax = Math.ceil(maxValue / 25) * 25;
  
  // Ensure we include 0 in the range
  const chartMin = Math.min(roundedMin, 0);
  const chartMax = Math.max(roundedMax, 0);

  const chartData = {
    labels: allData.map(item => {
      const date = new Date(item.date);
      return `${date.getMonth() + 1}/${date.getDate()}`;
    }),
    datasets: [
      {
        data: allData.map(item => item.points),
        color: (opacity = 1) => colors.primary + Math.round(opacity * 255).toString(16),
        strokeWidth: 4,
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
    style: {
      borderRadius: 16,
    },
    propsForDots: {
      r: '8',
      strokeWidth: '3',
      stroke: colors.primary,
      fill: colors.background,
    },
    propsForLabels: {
      fontSize: 12,
    },
    propsForBackgroundLines: {
      strokeWidth: 2,
      stroke: colors.textSecondary + '40',
    },
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.cardBackground }]}>
      <Text style={[styles.title, { color: colors.text }]}>Points History</Text>
      <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
        Track your progress over time
      </Text>
      
      <LineChart
        data={chartData}
        width={width - 80}
        height={220}
        chartConfig={chartConfig}
        bezier
        style={styles.chart}
        withInnerLines={true}
        withOuterLines={true}
        withHorizontalLines={true}
        withVerticalLines={false}
        segments={Math.max(4, Math.ceil((chartMax - chartMin) / 25))}
        yAxisLabel=""
        yAxisSuffix=""
      />
      
      <View style={styles.statsContainer}>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.primary }]}>
            {Math.max(...allData.map(item => item.points))}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Highest</Text>
        </View>
        
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.primary }]}>
            {Math.min(...allData.map(item => item.points))}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Lowest</Text>
        </View>
        
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.primary }]}>
            {Math.round(allData.reduce((sum, item) => sum + item.points, 0) / allData.length)}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Average</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 16,
    marginHorizontal: 16,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    marginBottom: 20,
  },
  chart: {
    marginVertical: 8,
    borderRadius: 16,
    alignSelf: 'center',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  emptyContainer: {
    marginVertical: 16,
    marginHorizontal: 16,
    borderRadius: 16,
    padding: 40,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
});
