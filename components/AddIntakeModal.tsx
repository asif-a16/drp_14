import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    Modal,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { useTheme } from '../contexts/ThemeContext';
import { FoodItem, getAllFoodItems, registerIntake, searchFoodItems } from '../lib/supabase';
import CustomPopup from './CustomPopup';

interface AddIntakeModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function AddIntakeModal({ visible, onClose, onSuccess }: AddIntakeModalProps) {
  const { colors } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [foodItems, setFoodItems] = useState<FoodItem[]>([]);
  const [selectedFood, setSelectedFood] = useState<FoodItem | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [error, setError] = useState('');
  const [popup, setPopup] = useState<{
    visible: boolean;
    message: string;
    type?: 'success' | 'error' | 'warning' | 'info';
  }>({
    visible: false,
    message: '',
  });

  const showPopup = (message: string, type: 'success' | 'error' | 'warning' | 'info' = 'info') => {
    setPopup({ visible: true, message, type });
  };

  const hidePopup = () => {
    setPopup({ ...popup, visible: false });
  };

  // Search for food items when query changes
  useEffect(() => {
    const searchFoods = async () => {
      if (searchQuery.trim().length < 1) {
        setFoodItems([]);
        return;
      }

      setSearchLoading(true);
      try {
        const results = await searchFoodItems(searchQuery.trim());
        setFoodItems(results);
      } catch (error) {
        console.error('Error searching food items:', error);
        setFoodItems([]);
      } finally {
        setSearchLoading(false);
      }
    };

    const timeoutId = setTimeout(searchFoods, 300); // Debounce search
    return () => clearTimeout(timeoutId);
  }, [searchQuery]);

  const handleFoodSelect = (food: FoodItem) => {
    setSelectedFood(food);
    setSearchQuery(food.food_name);
    setFoodItems([]);
    setError('');
  };

  const clearSelection = () => {
    setSelectedFood(null);
    setSearchQuery('');
    setError('');
  };

  const debugGetAllFoods = async () => {
    try {
      console.log('Debug: Fetching all food items...');
      const allFoods = await getAllFoodItems();
      console.log('Debug: All foods:', allFoods);
      setFoodItems(allFoods);
    } catch (error) {
      console.error('Debug: Error fetching all foods:', error);
      setError('Could not fetch food items');
    }
  };

  const handleSubmit = async () => {
    setError('');
    
    if (!selectedFood) {
      setError('Please select a food item from the search results');
      return;
    }

    setSubmitLoading(true);
    try {
      await registerIntake({
        name: selectedFood.food_name,
        points: selectedFood.cost,
        date: new Date().toISOString(),
      });
      
      setSearchQuery('');
      setSelectedFood(null);
      setFoodItems([]);
      setError('');
      showPopup('Food intake added successfully!', 'success');
      setTimeout(() => {
        hidePopup();
        onSuccess();
        onClose();
      }, 1500);
    } catch (error) {
      console.error('Error adding intake:', error);
      showPopup('Failed to add food intake. Please try again.', 'error');
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleClose = () => {
    setSearchQuery('');
    setSelectedFood(null);
    setFoodItems([]);
    setError('');
    hidePopup();
    onClose();
  };  return (
    <>
      <Modal
        visible={visible}
        transparent={true}
        animationType="slide"
        onRequestClose={handleClose}
      >
        <View style={[styles.overlay, { backgroundColor: `${colors.primary}20` }]}>
          <View style={[
            styles.modal, 
            {
              backgroundColor: colors.cardBackground,
              shadowColor: colors.primary,
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: 0.15,
              shadowRadius: 24,
              elevation: 12,
            }
          ]}>
            <Text style={[styles.title, { color: colors.text }]}>Add Food Intake</Text>
            
            {error ? (
              <Text style={[
                styles.errorText, 
                { 
                  color: colors.warning,
                  backgroundColor: `${colors.warning}10`,
                  borderColor: `${colors.warning}30`,
                }
              ]}>
                {error}
              </Text>
            ) : null}
            
            <Text style={[styles.label, { color: colors.text }]}>Search Food</Text>
            <View style={styles.searchContainer}>
              <TextInput
                style={[
                  styles.input, 
                  { 
                    borderColor: selectedFood ? colors.success + '50' : colors.primary + '30',
                    backgroundColor: colors.background,
                    color: colors.text,
                  }
                ]}
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Type to search for food items..."
                placeholderTextColor={colors.textSecondary}
              />
              {searchLoading && (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="small" color={colors.primary} />
                </View>
              )}
            </View>

            {/* Show All Foods button */}
            <TouchableOpacity
              style={[styles.debugButton, { backgroundColor: colors.primaryLight, marginBottom: 16 }]}
              onPress={debugGetAllFoods}
            >
              <Text style={[styles.debugButtonText, { color: colors.primary }]}>
                Show All Foods
              </Text>
            </TouchableOpacity>

            {/* Selected Food Display */}
            {selectedFood && (
              <View style={[styles.selectedFoodContainer, { 
                backgroundColor: colors.background,
                borderColor: colors.success + '30',
              }]}>
                <View style={styles.selectedFoodInfo}>
                  <Text style={[styles.selectedFoodName, { color: colors.text }]}>
                    {selectedFood.food_name}
                  </Text>
                  <Text style={[styles.selectedFoodCost, { color: colors.success }]}>
                    {selectedFood.cost} points
                  </Text>
                </View>
                <TouchableOpacity
                  style={[styles.clearButton, { backgroundColor: colors.primaryLight }]}
                  onPress={clearSelection}
                >
                  <Text style={[styles.clearButtonText, { color: colors.textSecondary }]}>✕</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Search Results */}
            {foodItems.length > 0 && !selectedFood && (
              <View style={[styles.resultsContainer, { backgroundColor: colors.background }]}>
                <FlatList
                  data={foodItems}
                  keyExtractor={(item) => item.id}
                  style={styles.resultsList}
                  renderItem={({ item }) => (
                    <TouchableOpacity
                      style={[styles.resultItem, { borderBottomColor: colors.primaryLight }]}
                      onPress={() => handleFoodSelect(item)}
                    >
                      <Text style={[styles.resultName, { color: colors.text }]}>
                        {item.food_name}
                      </Text>
                      <Text style={[styles.resultCost, { color: colors.primary }]}>
                        {item.cost} pts
                      </Text>
                    </TouchableOpacity>
                  )}
                />
              </View>
            )}

            {/* No Results Message */}
            {searchQuery.length >= 2 && foodItems.length === 0 && !searchLoading && !selectedFood && (
              <View style={[styles.noResultsContainer, { backgroundColor: colors.background }]}>
                <Text style={[styles.noResultsText, { color: colors.textSecondary }]}>
                  No food items found for "{searchQuery}"
                </Text>
              </View>
            )}
            
            <View style={styles.buttonContainer}>
              <TouchableOpacity
                style={[
                  styles.button, 
                  styles.cancelButton,
                  { backgroundColor: colors.background }
                ]}
                onPress={handleClose}
              >
                <Text style={[styles.cancelButtonText, { color: colors.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[
                  styles.button, 
                  styles.submitButton,
                  { 
                    backgroundColor: selectedFood ? colors.primary : colors.primaryLight,
                    shadowColor: colors.primary,
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: selectedFood ? 0.3 : 0.1,
                    shadowRadius: 8,
                    elevation: selectedFood ? 6 : 2,
                  }
                ]}
                onPress={handleSubmit}
                disabled={submitLoading || !selectedFood}
              >
                <Text style={[
                  styles.submitButtonText,
                  { color: selectedFood ? 'white' : colors.textSecondary }
                ]}>
                  {submitLoading ? 'Adding...' : 'Add'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <CustomPopup
        visible={popup.visible}
        message={popup.message}
        type={popup.type}
        onClose={hidePopup}
      />
    </>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backdropFilter: 'blur(10px)',
  },
  modal: {
    borderRadius: 24,
    padding: 32,
    width: '90%',
    maxWidth: 400,
    maxHeight: '80%',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 16,
  },
  searchContainer: {
    position: 'relative',
  },
  input: {
    borderWidth: 2,
    borderRadius: 16,
    padding: 16,
    fontSize: 16,
    marginBottom: 8,
  },
  loadingContainer: {
    position: 'absolute',
    right: 16,
    top: 16,
  },
  selectedFoodContainer: {
    borderWidth: 2,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  selectedFoodInfo: {
    flex: 1,
  },
  selectedFoodName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  selectedFoodCost: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  clearButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },
  clearButtonText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  resultsContainer: {
    borderRadius: 12,
    marginBottom: 16,
    maxHeight: 200,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  resultsList: {
    borderRadius: 12,
  },
  resultItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
  },
  resultName: {
    fontSize: 16,
    flex: 1,
  },
  resultCost: {
    fontSize: 14,
    fontWeight: '600',
  },
  noResultsContainer: {
    padding: 20,
    borderRadius: 12,
    marginBottom: 16,
    alignItems: 'center',
  },
  noResultsText: {
    fontSize: 14,
    fontStyle: 'italic',
  },
  debugButton: {
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  debugButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 24,
    gap: 12,
  },
  button: {
    flex: 1,
    padding: 16,
    borderRadius: 16,
    alignItems: 'center',
  },
  cancelButton: {
    // backgroundColor will be set dynamically
  },
  submitButton: {
    // backgroundColor and shadow will be set dynamically
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  errorText: {
    fontSize: 14,
    marginBottom: 16,
    textAlign: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
});
