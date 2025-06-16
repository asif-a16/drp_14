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
import { FoodItem, getAllFoodItems, registerIntake, searchFoodItems, trackLogFoodPressed } from '../lib/supabase';
import CustomPopup from './CustomPopup';
import { IconSymbol } from './ui/IconSymbol';

interface CartItem extends FoodItem {
  quantity: number;
}

interface AddIntakeModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function AddIntakeModal({ visible, onClose, onSuccess }: AddIntakeModalProps) {
  const { colors } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [foodItems, setFoodItems] = useState<FoodItem[]>([]);
  const [totalItemsToAdd, setTotalItemsToAdd] = useState<CartItem[]>([]);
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
    const existingItemIndex = totalItemsToAdd.findIndex(item => item.id === food.id);
    
    if (existingItemIndex >= 0) {
      // Increment quantity if item already in totalItemsToAdd
      const updatedTotalItemsToAdd = [...totalItemsToAdd];
      updatedTotalItemsToAdd[existingItemIndex].quantity += 1;
      setTotalItemsToAdd(updatedTotalItemsToAdd);
    } else {
      // Add new item to totalItemsToAdd
      setTotalItemsToAdd(prev => [...prev, { ...food, quantity: 1 }]);
    }
    
    setSearchQuery('');
    setFoodItems([]);
    setError('');
  };

  const removeFromTotalItemsToAdd = (id: string) => {
    setTotalItemsToAdd(prev => prev.filter(item => item.id !== id));
  };

  const updateTotalItemsToAddQuantity = (id: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      removeFromTotalItemsToAdd(id);
      return;
    }
    
    setTotalItemsToAdd(prev => prev.map(item => 
      item.id === id ? { ...item, quantity: newQuantity } : item
    ));
  };

  const getTotalPoints = () => {
    return totalItemsToAdd.reduce((total, item) => total + (item.cost * item.quantity), 0);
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
    
    if (totalItemsToAdd.length === 0) {
      setError('Please add at least one food item to your items to add');
      return;
    }

    setSubmitLoading(true);
    try {
      // Register each totalItemsToAdd item with its quantity
      for (const item of totalItemsToAdd) {
        for (let i = 0; i < item.quantity; i++) {
          await registerIntake({
            name: item.food_name,
            points: item.cost,
            date: new Date().toISOString(),
          });
        }
      }
      
      setSearchQuery('');
      setTotalItemsToAdd([]);
      setFoodItems([]);
      setError('');
      const itemCount = totalItemsToAdd.reduce((sum, item) => sum + item.quantity, 0);
      showPopup(`${itemCount} food item${itemCount > 1 ? 's' : ''} added successfully!`, 'success');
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
    setTotalItemsToAdd([]);
    setFoodItems([]);
    setError('');
    hidePopup();
    onClose();
  };

  const [item, setItem] = useState<FoodItem | null>(null);
  const [loading, setLoading] = useState(false);

  const handleLogAgain = async () => {
    if (!item) return;

    trackLogFoodPressed(); // Track when user logs food again
    setError('');
    setLoading(true);
    
    try {
      await registerIntake({
        name: item.food_name,
        points: item.cost,
        date: new Date().toISOString(),
      });
      
      showPopup(`Logged ${item.food_name} (${item.cost} pts)`, 'success');
      setTimeout(hidePopup, 1500);
    } catch (error) {
      console.error('Error logging food again:', error);
      setError('Failed to log food. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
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
                    borderColor: colors.primary + '30',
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

            {/* Items to Add Display */}
            {totalItemsToAdd.length > 0 && (
              <View style={[styles.totalItemsToAddContainer, { 
                backgroundColor: colors.background,
                borderColor: colors.success + '30',
              }]}
              >
                <Text style={[styles.totalItemsToAddTitle, { color: colors.text }]}>
                  Items to Add ({totalItemsToAdd.length} item{totalItemsToAdd.length > 1 ? 's' : ''})
                </Text>
                <FlatList
                  data={totalItemsToAdd}
                  keyExtractor={(item) => item.id}
                  style={styles.totalItemsToAddList}
                  renderItem={({ item }) => (
                    <View style={[styles.totalItemsToAddItem, { borderBottomColor: colors.primaryLight }]}
                    >
                      <View style={styles.totalItemsToAddItemInfo}>
                        <Text style={[styles.totalItemsToAddItemName, { color: colors.text }]}>
                          {item.food_name}
                        </Text>
                        <Text style={[styles.totalItemsToAddItemCost, { color: colors.primary }]}>
                          {item.cost} pts each
                        </Text>
                      </View>
                      <View style={styles.quantityControls}>
                        <TouchableOpacity
                          style={[styles.quantityButton, { backgroundColor: colors.primary + '20' }]}
                          onPress={() => updateTotalItemsToAddQuantity(item.id, item.quantity - 1)}
                        >
                          <Text style={[styles.quantityButtonText, { color: colors.primary }]}>-</Text>
                        </TouchableOpacity>
                        <Text style={[styles.quantityText, { color: colors.text }]}>
                          {item.quantity}
                        </Text>
                        <TouchableOpacity
                          style={[styles.quantityButton, { backgroundColor: colors.primary + '20' }]}
                          onPress={() => updateTotalItemsToAddQuantity(item.id, item.quantity + 1)}
                        >
                          <Text style={[styles.quantityButtonText, { color: colors.primary }]}>+</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.removeButton, { backgroundColor: colors.warning + '20' }]}
                          onPress={() => removeFromTotalItemsToAdd(item.id)}
                        >
                          <IconSymbol name="xmark" size={12} color={colors.warning} />
                        </TouchableOpacity>
                      </View>
                    </View>
                  )}
                />
                <View style={[styles.totalItemsToAddTotal, { borderTopColor: colors.primaryLight }]}
                >
                  <Text style={[styles.totalItemsToAddTotalText, { color: colors.text }]}>
                    Total: {getTotalPoints()} points
                  </Text>
                </View>
              </View>
            )}

            {/* Search Results */}
            {foodItems.length > 0 && (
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
            {searchQuery.length >= 2 && foodItems.length === 0 && !searchLoading && (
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
                    backgroundColor: totalItemsToAdd.length > 0 ? colors.primary : colors.primaryLight,
                    shadowColor: colors.primary,
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: totalItemsToAdd.length > 0 ? 0.3 : 0.1,
                    shadowRadius: 8,
                    elevation: totalItemsToAdd.length > 0 ? 6 : 2,
                  }
                ]}
                onPress={handleSubmit}
                disabled={submitLoading || totalItemsToAdd.length === 0}
              >
                <Text style={[
                  styles.submitButtonText,
                  { color: totalItemsToAdd.length > 0 ? 'white' : colors.textSecondary }
                ]}>
                  {submitLoading ? 'Adding...' : `Add ${totalItemsToAdd.length > 0 ? `(${totalItemsToAdd.reduce((sum, item) => sum + item.quantity, 0)})` : ''}`}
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
    maxHeight: '85%',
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
    maxHeight: 180,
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
  totalItemsToAddContainer: {
    borderWidth: 2,
    borderRadius: 12,
    marginBottom: 16,
    maxHeight: 180,
  },
  totalItemsToAddTitle: {
    fontSize: 16,
    fontWeight: '600',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  totalItemsToAddList: {
    maxHeight: 100,
  },
  totalItemsToAddItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
  },
  totalItemsToAddItemInfo: {
    flex: 1,
  },
  totalItemsToAddItemName: {
    fontSize: 14,
    fontWeight: '500',
  },
  totalItemsToAddItemCost: {
    fontSize: 12,
    marginTop: 2,
  },
  totalItemsToAddTotal: {
    padding: 12,
    borderTopWidth: 1,
    alignItems: 'center',
  },
  totalItemsToAddTotalText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  quantityControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
    minWidth: 120,
  },
  quantityButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quantityButtonText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  quantityText: {
    fontSize: 14,
    fontWeight: '600',
    minWidth: 20,
    textAlign: 'center',
  },
  removeButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 4,
  },
  removeButtonText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
});
