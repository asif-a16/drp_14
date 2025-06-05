import { useEffect, useState } from "react";
import {
  FlatList,
  StatusBar,
  StyleSheet,
  Text,
  TouchableHighlight,
  TouchableOpacity,
  View,
} from "react-native";
import AddIntakeModal from "../../components/AddIntakeModal";
import ItemDetailsModal from "../../components/ItemDetailsModal";
import { getAllIntakes, getUserPoints, IntakeItem } from "../../lib/supabase";

export default function HomeScreen() {
  const [data, setData] = useState<IntakeItem[]>([]);
  const [userPoints, setUserPoints] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [detailsModalVisible, setDetailsModalVisible] = useState(false);
  const [selectedItem, setSelectedItem] = useState<IntakeItem | null>(null);

  const fetchData = async () => {
    try {
      const intakeData = await getAllIntakes();
      const points = await getUserPoints();
      setData(intakeData);
      setUserPoints(points);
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

  return (
      <View style={styles.container}>
        <View style={{ paddingTop: 20 }}>
          <Text style={{ color: "gray" }}>Next Cycle in 3 Days!</Text>
        </View>
        <View style={styles.pointcircle}>
          <View style={styles.centercontent}>
            <Text style={styles.pointtext}>{userPoints}</Text>
            <Text style={{ color: "white" }}>kcal</Text>
          </View>
          <TouchableHighlight
            onPress={() => setModalVisible(true)}
            style={styles.pointbutton}
          >
            <Text style={styles.buttonIcon}>+</Text>
          </TouchableHighlight>
        </View>
        <View style={styles.historycontainer}>
          <Text style={styles.historytitle}>Recent Food Consumed</Text>
          <FlatList
            data={data}
            style={{ paddingHorizontal: 10 }}
            renderItem={({ item }) => (
              <TouchableOpacity onPress={() => handleItemPress(item)}>
                <View style={styles.historyitem}>
                  <View>
                    <Text style={{ fontSize: 20, color: "white" }}>{item.name}</Text>
                    <Text style={{ fontSize: 14, color: "gray" }}>
                      {item.date ? new Date(item.date).toLocaleDateString() : "11/03/21"}
                    </Text>
                  </View>
                  <View style={styles.historyitemchip}>
                    <Text style={styles.historyitemchiptext}>
                      {item.points}kcal
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            )}
            keyExtractor={(item) => item.id}
          />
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
      </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    marginTop: StatusBar.currentHeight || 0,
    justifyContent: "center",
    alignItems: "center",
  },
  item: {
    backgroundColor: "#f9c2ff",
    padding: 20,
    marginVertical: 8,
    marginHorizontal: 16,
  },
  title: {
    fontSize: 32,
  },
  pointcircle: {
    width: 200,
    height: 200,
    borderRadius: 100,
    borderWidth: 7,
    borderColor: "#e8def8",
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
    marginTop: 20,
    marginBottom: 20,
  },
  pointtext: {
    fontSize: 74,
    fontWeight: "bold",
    color: "white",
  },
  pointbutton: {
    position: "absolute",
    bottom: 0,
    right: 0,
    backgroundColor: "#8a24b3",
    borderRadius: 25,
    width: 50,
    height: 50,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 5,
    borderColor: "#e8def8",
  },
  buttonIcon: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
  },
  historycontainer: {
    flex: 1,
    padding: 20,
    width: "100%",
  },
  historytitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "gray",
    marginBottom: 3,
    marginLeft: 10,
  },
  historyitem: {
    padding: 15,
    flexDirection: "row",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "gray",
    borderRadius: 10,
    marginBottom: 10,
  },
  historyitemchip: {
    paddingHorizontal: 12,
    paddingVertical: 0,
    borderRadius: 15,
    backgroundColor: "#732299",
    justifyContent: "center",
    alignItems: "center",
  },
  historyitemchiptext: {
    color: "white",
  },
  circle: {
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: "#eee",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  centercontent: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
  },
  number: {
    fontSize: 40,
    fontWeight: "bold",
  },
  subtitle: {
    fontSize: 16,
    color: "#888",
    marginTop: 4,
  },
});