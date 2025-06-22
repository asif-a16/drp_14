import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import CustomPopup from "../../components/CustomPopup";
import ItemDetailsModal from "../../components/ItemDetailsModal";
import { useTheme } from "../../contexts/ThemeContext";
import { getIntakesInDateRange, getUserPoints, IntakeItem, trackScreenDuration } from "../../lib/supabase";

interface WeekSection {
  title: string;
  data: IntakeItem[];
  startDate: Date;
  endDate: Date;
}

export default function RecentScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [data, setData] = useState<IntakeItem[]>([]);
  const [userTokens, setUserTokens] = useState<number>(0);
  const [detailsModalVisible, setDetailsModalVisible] = useState(false);
  const [selectedItem, setSelectedItem] = useState<IntakeItem | null>(null);
  const [weekSections, setWeekSections] = useState<WeekSection[]>([]);
  const [popup, setPopup] = useState<{
    visible: boolean;
    message: string;
    type?: 'success' | 'error' | 'warning' | 'info';
  }>({
    visible: false,
    message: '',
  });
  const screenStartTime = useRef<number | null>(null);

  // Helper function to get the start of a week (Saturday 2AM UTC)
  const getWeekStart = (date: Date): Date => {
    const d = new Date(date);
    d.setUTCHours(2, 0, 0, 0); // Set to 2AM UTC
    
    // Get the day of week (0 = Sunday, 6 = Saturday)
    const dayOfWeek = d.getUTCDay();
    
    // Calculate days to subtract to get to Saturday
    // If it's Saturday and after 2AM, this week starts today
    // If it's Saturday before 2AM, this week started last Saturday
    let daysToSubtract;
    if (dayOfWeek === 6) { // Saturday
      // If current time is before 2AM UTC, go to previous Saturday
      const currentHour = new Date(date).getUTCHours();
      const currentMinute = new Date(date).getUTCMinutes();
      if (currentHour < 2 || (currentHour === 2 && currentMinute === 0)) {
        daysToSubtract = 7;
      } else {
        daysToSubtract = 0;
      }
    } else {
      // For other days, calculate days back to Saturday
      daysToSubtract = dayOfWeek === 0 ? 1 : dayOfWeek + 1;
    }
    
    d.setUTCDate(d.getUTCDate() - daysToSubtract);
    return d;
  };

  // Helper function to organize data into week sections
  const organizeIntoWeeks = (items: IntakeItem[]): WeekSection[] => {
    const now = new Date();
    const weeks: WeekSection[] = [];
    
    // Generate the last 6 weeks
    for (let i = 0; i < 6; i++) {
      const weekStart = getWeekStart(now);
      weekStart.setUTCDate(weekStart.getUTCDate() - (i * 7));
      
      const weekEnd = new Date(weekStart);
      weekEnd.setUTCDate(weekEnd.getUTCDate() + 7);
      weekEnd.setUTCMilliseconds(weekEnd.getUTCMilliseconds() - 1);
      
      // Get week title
      let title: string;
      if (i === 0) {
        title = "This Week";
      } else if (i === 1) {
        title = "Last Week";
      } else if (i === 2) {
        title = "2 Weeks Ago";
      } else {
        title = `${weekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${weekEnd.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
      }
      
      // Filter items for this week
      const weekItems = items.filter(item => {
        if (!item.date) return false;
        const itemDate = new Date(item.date);
        return itemDate >= weekStart && itemDate < weekEnd;
      }).sort((a, b) => {
        // Sort by date descending within each week (most recent first)
        return new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime();
      });
      
      weeks.push({
        title,
        data: weekItems,
        startDate: weekStart,
        endDate: weekEnd
      });
    }
    
    return weeks;
  };

  const fetchData = async () => {
    try {
      // Calculate the date range for the last 6 weeks
      const now = new Date();
      
      // Create a separate date object for the start calculation to avoid mutation
      const sixWeeksStart = getWeekStart(new Date(now));
      sixWeeksStart.setUTCDate(sixWeeksStart.getUTCDate() - (5 * 7)); // 6 weeks ago
      
      // End date should be tomorrow to ensure we catch today's entries
      const endDate = new Date(now);
      endDate.setUTCDate(endDate.getUTCDate() + 1); // Tomorrow to be safe
      
      // Format dates for the database query (ISO format)
      const startDateStr = sixWeeksStart.toISOString().split('T')[0];
      const endDateStr = endDate.toISOString().split('T')[0];
      
      console.log(`Fetching data from ${startDateStr} to ${endDateStr}`);
      
      // Use optimized fetch function to only get data for the last 6 weeks
      const intakeData = await getIntakesInDateRange(startDateStr, endDateStr);
      const points = await getUserPoints();
      
      console.log(`Found ${intakeData.length} intake items`);
      
      setData(intakeData);
      setUserTokens(points);
      
      // Organize data into week sections
      const sections = organizeIntoWeeks(intakeData);
      setWeekSections(sections);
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
      console.log('Recent screen focused, started tracking');
      
      // Fetch fresh data whenever the screen is focused
      fetchData();
      
      return () => {
        // Screen unfocused - end tracking
        if (screenStartTime.current !== null) {
          const duration = Math.round((Date.now() - screenStartTime.current) / 1000);
          console.log(`Recent screen unfocused after ${duration} seconds`);
          
          // Only track if duration is reasonable
          if (duration > 0 && duration < 3600) { // 0 seconds to 1 hour
            trackScreenDuration('recent', duration);
          }
          
          screenStartTime.current = null;
        }
      };
    }, [])
  );

  useEffect(() => {
    fetchData();
  }, []);

  const handleAddSuccess = () => {
    fetchData();
  };

  const handleItemPress = (item: IntakeItem) => {
    setSelectedItem(item);
    setDetailsModalVisible(true);
  };

  const handleItemDelete = () => {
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

  const showPopup = (message: string, type: 'success' | 'error' | 'warning' | 'info' = 'info') => {
    setPopup({ visible: true, message, type });
  };

  const hidePopup = () => {
    setPopup({ ...popup, visible: false });
  };

  const renderFoodItem = (item: IntakeItem) => (
    <TouchableOpacity onPress={() => handleItemPress(item)}>
      <View style={[
        styles.foodCard, 
        { 
          backgroundColor: colors.cardBackground, 
          shadowColor: colors.primary,
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.1,
          shadowRadius: 8,
          elevation: 3,
        }
      ]}>
        <View style={styles.foodInfo}>
          <Text style={[styles.foodName, { color: colors.text }]}>{item.name}</Text>
          <Text style={[styles.foodDate, { color: colors.textSecondary }]}>
            {item.date ? new Date(item.date).toLocaleDateString('en-US', { 
              weekday: 'short',
              month: 'short', 
              day: 'numeric',
              hour: 'numeric',
              minute: '2-digit'
            }) : "Today"}
          </Text>
        </View>
        <View style={[styles.pointChip, { backgroundColor: colors.primaryLight }]}>
          <Text style={[styles.pointText, { color: colors.primary }]}>{item.points}</Text>
          <Text style={[styles.pointUnit, { color: colors.primary }]}>tkn</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <ScrollView 
      style={[styles.container, { backgroundColor: colors.background }]} 
      contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Recent Foods Section */}
      <View style={styles.recentSection}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Recent Foods</Text>
        
        {data.length === 0 ? (
          <View style={[
            styles.emptyState, 
            { 
              backgroundColor: colors.cardBackground, 
              shadowColor: colors.primary,
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.1,
              shadowRadius: 8,
              elevation: 3,
            }
          ]}>
            <Text style={styles.emptyStateEmoji}>🍽️</Text>
            <Text style={[styles.emptyStateText, { color: colors.text }]}>No foods logged yet</Text>
            <Text style={[styles.emptyStateSubtext, { color: colors.textSecondary }]}>Start tracking your meals!</Text>
          </View>
        ) : (
          weekSections.map((section, sectionIndex) => (
            <View key={sectionIndex} style={styles.weekSection}>
              <Text style={[styles.weekTitle, { color: colors.text }]}>{section.title}</Text>
              {section.data.length === 0 ? (
                <View style={[styles.emptyWeek, { backgroundColor: colors.cardBackground }]}>
                  <Text style={[styles.emptyWeekText, { color: colors.textSecondary }]}>
                    No foods logged this week
                  </Text>
                </View>
              ) : (
                section.data.map((item, itemIndex) => (
                  <View key={`${sectionIndex}-${itemIndex}`}>
                    {renderFoodItem(item)}
                  </View>
                ))
              )}
            </View>
          ))
        )}
      </View>
      <ItemDetailsModal
        visible={detailsModalVisible}
        item={selectedItem}
        onClose={() => {
          setDetailsModalVisible(false);
          setSelectedItem(null);
        }}
        onDelete={handleItemDelete}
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
  recentSection: {
    margin: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 16,
  },
  emptyState: {
    padding: 40,
    borderRadius: 20,
    alignItems: "center",
  },
  emptyStateEmoji: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 8,
  },
  emptyStateSubtext: {
    fontSize: 14,
  },
  foodCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
  },
  foodInfo: {
    flex: 1,
  },
  foodName: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  foodDate: {
    fontSize: 14,
  },
  pointChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    alignItems: "center",
  },
  pointText: {
    fontSize: 16,
    fontWeight: "bold",
  },
  pointUnit: {
    fontSize: 12,
  },
  weekSection: {
    marginBottom: 24,
  },
  weekTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 12,
  },
  emptyWeek: {
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 12,
  },
  emptyWeekText: {
    fontSize: 14,
  },
});