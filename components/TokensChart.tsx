import React, { useState } from "react";
import {
    Dimensions,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { LineChart } from "react-native-chart-kit";
import { useTheme } from "../contexts/ThemeContext";
import { PastPointsData, getTodayDateString } from "../lib/supabase";

interface TokensChartProps {
  data: PastPointsData[];
  currentDayTokens?: number;
}

type TimePeriod = "7D" | "30D" | "6M" | "1Y" | "ALL";

const TIME_PERIODS: { key: TimePeriod; label: string; days?: number }[] = [
  { key: "7D", label: "7D", days: 7 },
  { key: "30D", label: "30D", days: 30 },
  { key: "6M", label: "6M", days: 180 },
  { key: "1Y", label: "1Y", days: 365 },
  { key: "ALL", label: "All" },
];

const { width } = Dimensions.get("window");

export default function TokensChart({
  data,
  currentDayTokens,
}: TokensChartProps) {
  const { colors } = useTheme();
  const [selectedPeriod, setSelectedPeriod] = useState<TimePeriod>("7D");
  // Show empty state only if we have no past data AND no current day tokens data at all
  if (data.length === 0 && currentDayTokens === undefined) {
    return (
      <View
        style={[
          styles.emptyContainer,
          { backgroundColor: colors.cardBackground },
        ]}
      >
        <Text style={styles.emptyIcon}>📈</Text>
        <Text style={[styles.emptyTitle, { color: colors.text }]}>
          No Data Yet
        </Text>
        <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
          Tokens history will appear here as you track your progress
        </Text>
      </View>
    );
  }

  // Prepare chart data including current day if available (including negative values)
  const allData = [...data];
  if (currentDayTokens !== undefined) {
    const today = getTodayDateString();
    allData.push({
      id: "current-day",
      user_id: "current",
      date: today,
      points: currentDayTokens,
    });
  }

  // Generate full date range for selected period with padding
  const getFullPeriodData = () => {
    const periodConfig = TIME_PERIODS.find((p) => p.key === selectedPeriod);

    // For 'ALL', just return the existing data without padding
    if (selectedPeriod === "ALL") {
      return allData.sort(
        (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
      );
    }

    if (!periodConfig?.days) {
      return allData;
    }

    // Generate array of all dates in the period
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - periodConfig.days + 1); // +1 to include today

    const fullDateRange: PastPointsData[] = [];
    const currentDate = new Date(startDate);

    while (currentDate <= endDate) {
      const dateString = currentDate.toISOString().split("T")[0];

      // Check if we have data for this date
      const existingData = allData.find((item) => item.date === dateString);

      if (existingData) {
        fullDateRange.push(existingData);
      } else {
        // Pad with zero tokens for missing dates
        fullDateRange.push({
          id: `padding-${dateString}`,
          user_id: "padding",
          date: dateString,
          points: 0,
        });
      }

      currentDate.setDate(currentDate.getDate() + 1);
    }

    return fullDateRange;
  };

  const filteredData = getFullPeriodData();
  // Calculate min and max values to determine appropriate range
  const allTokens = filteredData.map((item) => item.points);
  const minValue = Math.min(...allTokens);
  const maxValue = Math.max(...allTokens);

  // Round to nearest 25 for better axis display
  const roundedMin = Math.floor(minValue / 25) * 25;
  const roundedMax = Math.ceil(maxValue / 25) * 25;

  // Ensure we include 0 in the range
  const chartMin = Math.min(roundedMin, 0);
  const chartMax = Math.max(roundedMax, 0);

  // Generate labels based on the time period
  const getChartLabels = () => {
    if (selectedPeriod === "7D") {
      // Show day names for 7 days
      return filteredData.map((item) => {
        const date = new Date(item.date);
        return date
          .toLocaleDateString("en-US", { weekday: "short" })
          .substring(0, 3);
      });
    } else if (selectedPeriod === "30D") {
      // Show dates every 5 days for 30 days
      return filteredData.map((item, index) => {
        if (index % 5 === 0 || index === filteredData.length - 1) {
          const date = new Date(item.date);
          return `${date.getMonth() + 1}/${date.getDate()}`;
        }
        return "";
      });
    } else if (selectedPeriod === "6M") {
      // Show month labels for 6 months
      return filteredData.map((item, index) => {
        if (index % 15 === 0 || index === filteredData.length - 1) {
          const date = new Date(item.date);
          return `${date.getMonth() + 1}/${date.getDate()}`;
        }
        return "";
      });
    } else if (selectedPeriod === "1Y") {
      // Show month labels for 1 year
      return filteredData.map((item, index) => {
        if (index % 30 === 0 || index === filteredData.length - 1) {
          const date = new Date(item.date);
          return `${date.getMonth() + 1}/${date.getDate()}`;
        }
        return "";
      });
    } else {
      // Default: show month/day
      return filteredData.map((item) => {
        const date = new Date(item.date);
        return `${date.getMonth() + 1}/${date.getDate()}`;
      });
    }
  };

  const chartData = {
    labels: getChartLabels(),
    datasets: [
      {
        data: filteredData.map((item) => item.points),
        color: (opacity = 1) =>
          colors.primary + Math.round(opacity * 255).toString(16),
        strokeWidth: 4,
      },
    ],
  };

  const chartConfig = {
    backgroundColor: colors.cardBackground,
    backgroundGradientFrom: colors.cardBackground,
    backgroundGradientTo: colors.cardBackground,
    decimalPlaces: 0,
    color: (opacity = 1) =>
      colors.primary + Math.round(opacity * 255).toString(16),
    labelColor: (opacity = 1) =>
      colors.text + Math.round(opacity * 255).toString(16),
    style: {
      borderRadius: 16,
    },
    propsForDots: {
      r: "6",
      strokeWidth: "2",
      stroke: colors.primary,
      fill: colors.background,
    },
    propsForLabels: {
      fontSize: 10,
    },
    propsForBackgroundLines: {
      strokeWidth: 1,
      stroke: colors.textSecondary + "40",
    },
    fillShadowGradient: colors.primary,
    fillShadowGradientOpacity: 0.1,
  };

  return (
    <View
      style={[styles.container, { backgroundColor: colors.cardBackground }]}
    >
      <Text style={[styles.title, { color: colors.text }]}>Tokens History</Text>
      <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
        Track your progress over time
      </Text>

      {/* Time Period Buttons */}
      <View style={styles.periodContainer}>
        {TIME_PERIODS.map((period) => (
          <TouchableOpacity
            key={period.key}
            style={[
              styles.periodButton,
              {
                backgroundColor:
                  selectedPeriod === period.key
                    ? colors.primary
                    : colors.background,
                borderColor: colors.primary,
              },
            ]}
            onPress={() => setSelectedPeriod(period.key)}
          >
            <Text
              style={[
                styles.periodButtonText,
                {
                  color:
                    selectedPeriod === period.key ? "white" : colors.primary,
                },
              ]}
            >
              {period.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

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
        withDots={selectedPeriod === "7D"}
        fromZero={filteredData.every(item => item.points > 0)}
      />

      <View style={styles.statsContainer}>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.primary }]}>
            {Math.max(
              ...filteredData
                .filter((item) => item.user_id !== "padding")
                .map((item) => item.points)
            )}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
            Highest
          </Text>
        </View>

        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.primary }]}>
            {Math.min(
              ...filteredData
                .filter((item) => item.user_id !== "padding")
                .map((item) => item.points)
            )}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
            Lowest
          </Text>
        </View>

        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.primary }]}>
            {(() => {
              const realData = filteredData.filter(
                (item) => item.user_id !== "padding"
              );
              return realData.length > 0
                ? Math.round(
                    realData.reduce((sum, item) => sum + item.points, 0) /
                      realData.length
                  )
                : 0;
            })()}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
            Average
          </Text>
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
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    marginBottom: 20,
  },
  periodContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 20,
    gap: 8,
  },
  periodButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 2,
    alignItems: "center",
  },
  periodButtonText: {
    fontSize: 14,
    fontWeight: "600",
  },
  chart: {
    marginVertical: 8,
    borderRadius: 16,
    alignSelf: "center",
  },
  statsContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#e5e7eb",
  },
  statItem: {
    alignItems: "center",
  },
  statValue: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: "500",
  },
  emptyContainer: {
    marginVertical: 16,
    marginHorizontal: 16,
    borderRadius: 16,
    padding: 40,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  emptyStateInline: {
    borderRadius: 12,
    padding: 32,
    alignItems: "center",
    marginTop: 8,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
  },
});
