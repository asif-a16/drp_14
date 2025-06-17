import React, { useEffect, useRef, useState } from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useTheme } from '../contexts/ThemeContext';
import { registerIntake, trackLogFoodPressed } from '../lib/supabase';
import CustomPopup from './CustomPopup';
import { IconSymbol } from './ui/IconSymbol';

interface AddIntakeModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function AddIntakeModal({ visible, onClose, onSuccess }: AddIntakeModalProps) {
  const { colors } = useTheme();
  const [foodName, setFoodName] = useState('');
  const [selectedTokens, setSelectedTokens] = useState<1 | 2 | 3 | null>(null);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [error, setError] = useState('');
  const textInputRef = useRef<TextInput>(null);
  const [popup, setPopup] = useState<{
    visible: boolean;
    message: string;
    type?: 'success' | 'error' | 'warning' | 'info';
  }>({
    visible: false,
    message: '',
  });

  // Auto-focus the text input when modal opens
  useEffect(() => {
    if (visible) {
      setTimeout(() => {
        textInputRef.current?.focus();
      }, 100);
    }
  }, [visible]);

  const showPopup = (message: string, type: 'success' | 'error' | 'warning' | 'info' = 'info') => {
    setPopup({ visible: true, message, type });
  };

  const hidePopup = () => {
    setPopup({ ...popup, visible: false });
  };  const tokenOptions = [
    { value: 1 as const, icon: '1.square.fill' as const },
    { value: 2 as const, icon: '2.square.fill' as const },
    { value: 3 as const, icon: '3.square.fill' as const }
  ];

  const handleSubmit = async () => {
    setError('');
    
    if (!foodName.trim()) {
      setError('Please enter a food name');
      return;
    }

    if (!selectedTokens) {
      setError('Please select number of tokens');
      return;
    }

    setSubmitLoading(true);
    try {
      trackLogFoodPressed(); // Track the button press
      
      await registerIntake({
        name: foodName.trim(),
        points: selectedTokens,
        date: new Date().toISOString(),
      });
      
      setFoodName('');
      setSelectedTokens(null);
      setError('');
      showPopup(`${foodName} logged for ${selectedTokens} token${selectedTokens > 1 ? 's' : ''}!`, 'success');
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
    setFoodName('');
    setSelectedTokens(null);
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
            <Text style={[styles.title, { color: colors.text }]}>Log Food</Text>
            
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
            
            <Text style={[styles.label, { color: colors.text }]}>Food Name</Text>
            <TextInput
              ref={textInputRef}
              style={[
                styles.input, 
                { 
                  borderColor: colors.primary + '30',
                  backgroundColor: colors.background,
                  color: colors.text,
                }
              ]}
              value={foodName}
              onChangeText={setFoodName}
              placeholder="Enter food name..."
              placeholderTextColor={colors.textSecondary}
              autoCapitalize="words"
              returnKeyType="done"
              onSubmitEditing={handleSubmit}
            />

            <Text style={[styles.label, { color: colors.text, marginTop: 20 }]}>Tokens</Text>
            <View style={styles.tokenButtonsContainer}>
              {tokenOptions.map((option, index) => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.tokenButton,
                    {
                      backgroundColor: selectedTokens === option.value 
                        ? colors.primary + '20' 
                        : colors.background,
                      borderColor: selectedTokens === option.value 
                        ? colors.primary 
                        : colors.primary + '30',
                      borderWidth: selectedTokens === option.value ? 2 : 1,
                      borderRightWidth: (selectedTokens === option.value ? 2 : 1),
                      borderLeftWidth: (selectedTokens === option.value ? 2 : 1),
                      borderTopLeftRadius: index === 0 ? 16 : 0,
                      borderBottomLeftRadius: index === 0 ? 16 : 0,
                      borderTopRightRadius: index === tokenOptions.length - 1 ? 16 : 0,
                      borderBottomRightRadius: index === tokenOptions.length - 1 ? 16 : 0,
                    }
                  ]}
                  onPress={() => setSelectedTokens(option.value)}
                >
                  <IconSymbol 
                    name={option.icon} 
                    size={32} 
                    color={selectedTokens === option.value ? colors.primary : colors.textSecondary} 
                  />
                </TouchableOpacity>
              ))}
            </View>
            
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
                    backgroundColor: (foodName.trim() && selectedTokens) ? colors.primary : colors.primaryLight,
                    shadowColor: colors.primary,
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: (foodName.trim() && selectedTokens) ? 0.3 : 0.1,
                    shadowRadius: 8,
                    elevation: (foodName.trim() && selectedTokens) ? 6 : 2,
                  }
                ]}
                onPress={handleSubmit}
                disabled={submitLoading || !foodName.trim() || !selectedTokens}
              >
                <Text style={[
                  styles.submitButtonText,
                  { color: (foodName.trim() && selectedTokens) ? 'white' : colors.textSecondary }
                ]}>
                  {submitLoading ? 'Logging...' : 'Log Food'}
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
  tokenButtonsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 8,
  },
  tokenButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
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