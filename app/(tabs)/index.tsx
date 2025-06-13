import { useFocusEffect } from '@react-navigation/native';
import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";
import AddIntakeModal from "../../components/AddIntakeModal";
import CustomPopup from "../../components/CustomPopup";
import ItemDetailsModal from "../../components/ItemDetailsModal";
import { useTheme } from "../../contexts/ThemeContext";
import { getAllIntakes, getUserPoints, getUserStreak, IntakeItem, trackLogFoodPressed, trackScreenDuration } from "../../lib/supabase";

export default function HomeScreen() {
  const { colors } = useTheme();
  const [data, setData] = useState<IntakeItem[]>([]);
  const [userPoints, setUserPoints] = useState<number>(0);
  const [userStreak, setUserStreak] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [detailsModalVisible, setDetailsModalVisible] = useState(false);
  const [selectedItem, setSelectedItem] = useState<IntakeItem | null>(null);
  const [sortBy, setSortBy] = useState<'name' | 'date' | 'points'>('date');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [searchQuery, setSearchQuery] = useState('');
  const [popup, setPopup] = useState<{
    visible: boolean;
    message: string;
    type?: 'success' | 'error' | 'warning' | 'info';
  }>({
    visible: false,
    message: '',
  });
  const screenStartTime = useRef<number | null>(null);

  const fetchData = async () => {
    try {
      const intakeData = await getAllIntakes();
      const points = await getUserPoints();
      const streakData = await getUserStreak(); // getUserStreak now returns { streak, maxStreak }
      setData(intakeData);
      setUserPoints(points);
      setUserStreak(streakData.streak); // use streak property
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  // Track screen time using useFocusEffect for better accuracy
  useFocusEffect(
    useCallback(() => {
      // Screen focused - start tracking
      screenStartTime.current = Date.now();
      console.log('Home screen focused, started tracking');
      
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

  // Helper function to get points color with smooth transition
  const getPointsColor = () => {
    if (userPoints <= 0) return "#dc2626"; // Red for 0 and negative
    if (userPoints >= 20) return "#16a34a"; // Green for 20 and above
    
    // Smooth transition from red (0) to green (20)
    const ratio = userPoints / 20; // 0 to 1
    
    // RGB values for red (220, 38, 38) and green (22, 163, 74)
    const red = Math.round(220 - (220 - 22) * ratio);
    const green = Math.round(38 + (163 - 38) * ratio);
    const blue = Math.round(38 + (74 - 38) * ratio);
    
    return `rgb(${red}, ${green}, ${blue})`;
  };

  // Helper function to sort data
  const getSortedData = () => {
    const sortedData = [...data];
    switch (sortBy) {
      case 'name':
        return sortedData.sort((a, b) => {
          const comparison = a.name.localeCompare(b.name);
          return sortDirection === 'asc' ? comparison : -comparison;
        });
      case 'date':
        return sortedData.sort((a, b) => {
          const comparison = new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime();
          return sortDirection === 'desc' ? comparison : -comparison;
        });
      case 'points':
        return sortedData.sort((a, b) => {
          const comparison = b.points - a.points;
          return sortDirection === 'desc' ? comparison : -comparison;
        });
      default:
        return sortedData;
    }
  };

  // Helper function to filter and sort data
  const getFilteredAndSortedData = () => {
    const sortedData = getSortedData();
    if (!searchQuery.trim()) {
      return sortedData;
    }
    return sortedData.filter(item => 
      item.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  };

  // Handle sort button press - toggle direction if same sort, or change sort and reset direction
  const handleSortPress = (newSortBy: 'name' | 'date' | 'points') => {
    if (sortBy === newSortBy) {
      // Toggle direction if clicking the same sort option
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      // Change sort option and set appropriate default direction
      setSortBy(newSortBy);
      // Default directions: name/points = asc, date = desc
      setSortDirection(newSortBy === 'date' ? 'desc' : 'asc');
    }
  };

  const showPopup = (message: string, type: 'success' | 'error' | 'warning' | 'info' = 'info') => {
    setPopup({ visible: true, message, type });
  };

  const hidePopup = () => {
    setPopup({ ...popup, visible: false });
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} showsVerticalScrollIndicator={false}>
      {/* Header Section */}
      <View style={styles.header}>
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
          <Text style={styles.streakText}>day{userStreak !== 1 ? 's' : ''}</Text>
        </TouchableOpacity>
        <Text style={[styles.welcomeText, { color: colors.text }]}>Welcome back, Foodie! 🍎</Text>
        <Text style={[styles.subtitleText, { color: colors.textSecondary }]}>Track your nutrition journey</Text>
      </View>

      {/* Negative Points Warning */}
      {userPoints < 0 && (
        <View style={[
          styles.warningCard, 
          { 
            shadowColor: colors.warning,
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.1,
            shadowRadius: 8,
            elevation: 4,
          }
        ]}>
          <Text style={styles.warningIcon}>⚠️</Text>
          <Text style={styles.warningTitle}>Negative Points Alert</Text>
          <Text style={styles.warningText}>
            Your current points are below zero.
          </Text>
        </View>
      )}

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
        <View style={styles.pointsContainer}>
          <Text style={[styles.pointsLabel, { color: colors.textSecondary }]}>Current Points</Text>
          <Text style={[styles.pointsValue, { color: getPointsColor() }]}>
            {userPoints.toLocaleString()}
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
          <Text style={styles.addButtonText}>Log Food</Text>
        </TouchableOpacity>
      </View>

      {/* Recent Foods Section */}
      <View style={styles.recentSection}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Recent Foods</Text>
        
        {/* Search Input */}
        {data.length > 0 && (
          <View style={styles.searchContainer}>
            <TextInput
              style={[
                styles.searchInput,
                {
                  backgroundColor: colors.cardBackground,
                  borderColor: colors.primary + '30',
                  color: colors.text,
                }
              ]}
              placeholder="Search foods by name..."
              placeholderTextColor={colors.textSecondary}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
        )}
        
        {/* Sorting Controls */}
        {data.length > 0 && (
          <View style={styles.sortingContainer}>
            <Text style={[styles.sortLabel, { color: colors.textSecondary }]}>Sort by (tap to toggle direction):</Text>
            <View style={styles.sortButtons}>
              <TouchableOpacity
                style={[
                  styles.sortButton,
                  { 
                    backgroundColor: sortBy === 'name' ? colors.primary : colors.background,
                    borderColor: colors.primary,
                  }
                ]}
                onPress={() => handleSortPress('name')}
              >
                <Text style={[
                  styles.sortButtonText,
                  { color: sortBy === 'name' ? 'white' : colors.primary }
                ]}>
                  Name {sortBy === 'name' ? (sortDirection === 'asc' ? '↑' : '↓') : ''}
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[
                  styles.sortButton,
                  { 
                    backgroundColor: sortBy === 'date' ? colors.primary : colors.background,
                    borderColor: colors.primary,
                  }
                ]}
                onPress={() => handleSortPress('date')}
              >
                <Text style={[
                  styles.sortButtonText,
                  { color: sortBy === 'date' ? 'white' : colors.primary }
                ]}>
                  Date {sortBy === 'date' ? (sortDirection === 'asc' ? '↑' : '↓') : ''}
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[
                  styles.sortButton,
                  { 
                    backgroundColor: sortBy === 'points' ? colors.primary : colors.background,
                    borderColor: colors.primary,
                  }
                ]}
                onPress={() => handleSortPress('points')}
              >
                <Text style={[
                  styles.sortButtonText,
                  { color: sortBy === 'points' ? 'white' : colors.primary }
                ]}>
                  Points {sortBy === 'points' ? (sortDirection === 'asc' ? '↑' : '↓') : ''}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
        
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
          <FlatList
            data={getFilteredAndSortedData().slice(0, 5)}
            scrollEnabled={false}
            renderItem={({ item }) => (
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
                      {item.date ? new Date(item.date).toLocaleDateString() : "Today"}
                    </Text>
                  </View>
                  <View style={[styles.pointChip, { backgroundColor: colors.primaryLight }]}>
                    <Text style={[styles.pointText, { color: colors.primary }]}>{item.points}</Text>
                    <Text style={[styles.pointUnit, { color: colors.primary }]}>pts</Text>
                  </View>
                </View>
              </TouchableOpacity>
            )}
            keyExtractor={(item) => item.id}
          />
        )}
      </View>

      <AddIntakeModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        onSuccess={handleAddSuccess}
      />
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
    // Background color will be set dynamically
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
  levelBadge: {
    backgroundColor: "#e8d5ff",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 12,
  },
  levelText: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#7c3aed",
  },
  welcomeText: {
    fontSize: 24,
    fontWeight: "bold",
    // color will be set dynamically
    marginBottom: 4,
  },
  subtitleText: {
    fontSize: 16,
    // color will be set dynamically
  },
  statsCard: {
    margin: 20,
    borderRadius: 24,
    padding: 24,
  },
  pointsContainer: {
    alignItems: "center",
    marginBottom: 24,
  },
  pointsLabel: {
    fontSize: 16,
    // color will be set dynamically
    marginBottom: 8,
  },
  pointsValue: {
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
  achievementsContainer: {
    marginHorizontal: 20,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    // color will be set dynamically
    marginBottom: 16,
  },
  badgesScroll: {
    flexDirection: "row",
  },
  badge: {
    backgroundColor: "#f3f4f6",
    padding: 16,
    borderRadius: 16,
    alignItems: "center",
    marginRight: 12,
    width: 80,
    opacity: 0.5,
  },
  badgeUnlocked: {
    backgroundColor: "#fef3c7",
    opacity: 1,
  },
  badgeEmoji: {
    fontSize: 24,
    marginBottom: 8,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#374151",
    textAlign: "center",
  },
  recentSection: {
    margin: 20,
  },
  searchContainer: {
    marginBottom: 16,
  },
  searchInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
  },
  sortingContainer: {
    marginBottom: 16,
  },
  sortLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
  },
  sortButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  sortButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    flex: 1,
    alignItems: 'center',
  },
  sortButtonText: {
    fontSize: 14,
    fontWeight: '600',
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
    // color will be set dynamically
    marginBottom: 8,
  },
  emptyStateSubtext: {
    fontSize: 14,
    // color will be set dynamically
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
    // color will be set dynamically
    marginBottom: 4,
  },
  foodDate: {
    fontSize: 14,
    // color will be set dynamically
  },
  pointChip: {
    // backgroundColor will be set dynamically
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    alignItems: "center",
  },
  pointText: {
    fontSize: 16,
    fontWeight: "bold",
    // color will be set dynamically
  },
  pointUnit: {
    fontSize: 12,
    // color will be set dynamically
  },
  warningCard: {
    backgroundColor: "#fef2f2",
    marginHorizontal: 20,
    marginBottom: 16,
    borderRadius: 16,
    padding: 20,
    borderWidth: 2,
    borderColor: "#fecaca",
    alignItems: "center",
  },
  warningIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  warningTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#dc2626",
    marginBottom: 8,
    textAlign: "center",
  },
  warningText: {
    fontSize: 14,
    color: "#7f1d1d",
    textAlign: "center",
    lineHeight: 20,
  },
});