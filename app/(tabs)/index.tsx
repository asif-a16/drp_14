import { useEffect, useState } from "react";
import {
  FlatList,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import AddIntakeModal from "../../components/AddIntakeModal";
import ItemDetailsModal from "../../components/ItemDetailsModal";
import { getAllIntakes, getUserPoints, getUserStreak, IntakeItem } from "../../lib/supabase";

export default function HomeScreen() {
  const [data, setData] = useState<IntakeItem[]>([]);
  const [userPoints, setUserPoints] = useState<number>(0);
  const [userStreak, setUserStreak] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [detailsModalVisible, setDetailsModalVisible] = useState(false);
  const [selectedItem, setSelectedItem] = useState<IntakeItem | null>(null);

  const fetchData = async () => {
    try {
      const intakeData = await getAllIntakes();
      const points = await getUserPoints();
      const streak = await getUserStreak();
      setData(intakeData);
      setUserPoints(points);
      setUserStreak(streak);
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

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

  // Helper function to get points color
  const getPointsColor = () => {
    if (userPoints < 0) return "#eb0e0e"; // Red for negative
    if (userPoints === 0) return "#f97316"; // Orange for zero
    return "#7c3aed"; // Purple for positive
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Streak Badge in Top Left */}
      <View style={styles.streakContainer}>
        <View style={styles.streakBadge}>
          <Text style={styles.streakEmoji}>🔥</Text>
          <Text style={styles.streakNumber}>{userStreak}</Text>
          <Text style={styles.streakText}>day{userStreak !== 1 ? 's' : ''}</Text>
        </View>
      </View>

      {/* Header Section */}
      <View style={styles.header}>
        <View style={styles.levelBadge}>
          <Text style={styles.levelText}>Badge</Text>
        </View>
        <Text style={styles.welcomeText}>Welcome back, Foodie! 🍎</Text>
        <Text style={styles.subtitleText}>Track your nutrition journey</Text>
      </View>

      {/* Negative Points Warning */}
      {userPoints < 0 && (
        <View style={styles.warningCard}>
          <Text style={styles.warningIcon}>⚠️</Text>
          <Text style={styles.warningTitle}>Negative Points Alert!</Text>
          <Text style={styles.warningText}>
            Your points have gone below zero. Consider logging some healthy foods to get back on track!
          </Text>
        </View>
      )}

      {/* Main Stats Card */}
      <View style={styles.statsCard}>
        <View style={styles.pointsContainer}>
          <Text style={styles.pointsLabel}>Current Points</Text>
          <Text style={[styles.pointsValue, { color: getPointsColor() }]}>
            {userPoints.toLocaleString()}
          </Text>
        </View>

        <TouchableOpacity
          onPress={() => setModalVisible(true)}
          style={styles.addButton}
        >
          <Text style={styles.addButtonIcon}>+</Text>
          <Text style={styles.addButtonText}>Log Food</Text>
        </TouchableOpacity>
      </View>

      {/* Recent Foods Section */}
      <View style={styles.recentSection}>
        <Text style={styles.sectionTitle}>Recent Foods</Text>
        {data.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateEmoji}>🍽️</Text>
            <Text style={styles.emptyStateText}>No foods logged yet</Text>
            <Text style={styles.emptyStateSubtext}>Start tracking your meals!</Text>
          </View>
        ) : (
          <FlatList
            data={data.slice(0, 5)}
            scrollEnabled={false}
            renderItem={({ item }) => (
              <TouchableOpacity onPress={() => handleItemPress(item)}>
                <View style={styles.foodCard}>
                  <View style={styles.foodInfo}>
                    <Text style={styles.foodName}>{item.name}</Text>
                    <Text style={styles.foodDate}>
                      {item.date ? new Date(item.date).toLocaleDateString() : "Today"}
                    </Text>
                  </View>
                  <View style={styles.pointChip}>
                    <Text style={styles.pointText}>{item.points}</Text>
                    <Text style={styles.pointUnit}>pts</Text>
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
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8f6ff",
    paddingTop: StatusBar.currentHeight || 0,
  },
  streakContainer: {
    position: "absolute",
    top: (StatusBar.currentHeight || 0) + 16,
    left: 20,
    zIndex: 1,
  },
  streakBadge: {
    backgroundColor: "white",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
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
    paddingTop: 64, // Add extra padding to account for streak badge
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
    color: "#374151",
    marginBottom: 4,
  },
  subtitleText: {
    fontSize: 16,
    color: "#9ca3af",
  },
  statsCard: {
    backgroundColor: "white",
    margin: 20,
    borderRadius: 24,
    padding: 24,
    shadowColor: "#7c3aed",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  pointsContainer: {
    alignItems: "center",
    marginBottom: 24,
  },
  pointsLabel: {
    fontSize: 16,
    color: "#9ca3af",
    marginBottom: 8,
  },
  pointsValue: {
    fontSize: 48,
    fontWeight: "bold",
    marginBottom: 4,
  },
  addButton: {
    backgroundColor: "#7c3aed",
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
    color: "#374151",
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
  emptyState: {
    backgroundColor: "white",
    padding: 40,
    borderRadius: 20,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  emptyStateEmoji: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 8,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: "#9ca3af",
  },
  foodCard: {
    backgroundColor: "white",
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  foodInfo: {
    flex: 1,
  },
  foodName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 4,
  },
  foodDate: {
    fontSize: 14,
    color: "#9ca3af",
  },
  pointChip: {
    backgroundColor: "#ddd6fe",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    alignItems: "center",
  },
  pointText: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#7c3aed",
  },
  pointUnit: {
    fontSize: 12,
    color: "#7c3aed",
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
    shadowColor: "#ef4444",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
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