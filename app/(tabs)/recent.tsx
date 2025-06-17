import { useFocusEffect } from '@react-navigation/native';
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
import CustomPopup from "../../components/CustomPopup";
import ItemDetailsModal from "../../components/ItemDetailsModal";
import { useTheme } from "../../contexts/ThemeContext";
import { getAllIntakes, getUserPoints, IntakeItem, trackScreenDuration } from "../../lib/supabase";

export default function RecentScreen() {
  const { colors } = useTheme();
  const [data, setData] = useState<IntakeItem[]>([]);
  const [userTokens, setUserTokens] = useState<number>(0);
  const [detailsModalVisible, setDetailsModalVisible] = useState(false);
  const [selectedItem, setSelectedItem] = useState<IntakeItem | null>(null);
  const [sortBy, setSortBy] = useState<'name' | 'date' | 'tokens'>('date');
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
      setData(intakeData);
      setUserTokens(points);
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
        });      case 'tokens':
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
  const handleSortPress = (newSortBy: 'name' | 'date' | 'tokens') => {
    if (sortBy === newSortBy) {
      // Toggle direction if clicking the same sort option
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      // Change sort option and set appropriate default direction
      setSortBy(newSortBy);
      // Default directions: name/tokens = asc, date = desc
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
                    backgroundColor: sortBy === 'tokens' ? colors.primary : colors.background,
                    borderColor: colors.primary,
                  }
                ]}
                onPress={() => handleSortPress('tokens')}
              >
                <Text style={[
                  styles.sortButtonText,
                  { color: sortBy === 'tokens' ? 'white' : colors.primary }
                ]}>
                  Tokens {sortBy === 'tokens' ? (sortDirection === 'asc' ? '↑' : '↓') : ''}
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
                    <Text style={[styles.pointUnit, { color: colors.primary }]}>tkn</Text>
                  </View>
                </View>
              </TouchableOpacity>
            )}
            keyExtractor={(item) => item.id}
          />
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
});