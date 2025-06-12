import React, { useEffect, useState } from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useTheme } from '../contexts/ThemeContext';
import { deleteIntake, IntakeItem, registerIntake, updateIntake } from '../lib/supabase';
import CustomPopup from './CustomPopup';

interface ItemDetailsModalProps {
  visible: boolean;
  item: IntakeItem | null;
  onClose: () => void;
  onDelete: () => void;
}

export default function ItemDetailsModal({ visible, item, onClose, onDelete }: ItemDetailsModalProps) {
  const { colors } = useTheme();
  const [loading, setLoading] = useState(false);
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [points, setPoints] = useState('');
  const [hasChanges, setHasChanges] = useState(false);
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

  useEffect(() => {
    if (item) {
      setName(item.name);
      setPoints(item.points.toString());
      setHasChanges(false);
    }
  }, [item]);

  useEffect(() => {
    if (item) {
      const nameChanged = name !== item.name;
      const pointsChanged = points !== item.points.toString();
      setHasChanges(nameChanged || pointsChanged);
    }
  }, [name, points, item]);

  const handleSave = async () => {
    if (!item) return;

    setError('');
    
    if (!name.trim() || !points.trim()) {
      setError('Please fill in all fields');
      return;
    }

    const pointNumber = parseInt(points);
    if (isNaN(pointNumber) || pointNumber <= 0) {
      setError('Please enter a valid point amount');
      return;
    }

    setLoading(true);
    try {
      await updateIntake(item.id, {
        name: name.trim(),
        points: pointNumber,
        date: item.date, // Keep original date
      });
      showPopup('Item updated successfully!', 'success');
      setTimeout(() => {
        hidePopup();
        onDelete(); // This will trigger a refresh of the data
        handleClose();
      }, 1500);
    } catch (error) {
      console.error('Error updating item:', error);
      showPopup('Failed to update item. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleLogAgain = async () => {
    if (!item) return;

    setError('');
    setLoading(true);
    
    try {
      const today = new Date().toISOString().split('T')[0];
      await registerIntake({
        name: item.name,
        points: item.points,
        date: today,
      });
      showPopup('Food logged again successfully!', 'success');
      setTimeout(() => {
        hidePopup();
        onDelete(); // This will trigger a refresh of the data
        handleClose();
      }, 1500);
    } catch (error) {
      console.error('Error logging food again:', error);
      showPopup('Failed to log food again. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = () => {
    setShowConfirmDelete(true);
  };

  const performDelete = async () => {
    if (!item) return;

    setLoading(true);
    setError('');
    try {
      await deleteIntake(item.id);
      showPopup('Item deleted successfully!', 'success');
      setTimeout(() => {
        hidePopup();
        onDelete();
        onClose();
        setShowConfirmDelete(false);
      }, 1500);
    } catch (error) {
      console.error('Error deleting item:', error);
      showPopup('Failed to delete item. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setShowConfirmDelete(false);
    setError('');
    hidePopup();
    if (item) {
      setName(item.name);
      setPoints(item.points.toString());
      setHasChanges(false);
    }
    onClose();
  };

  if (!item) return null;

  return (
    <>
      <Modal
        visible={visible}
        transparent={true}
        animationType="fade"
        onRequestClose={handleClose}
      >
        <View style={[styles.overlay, { backgroundColor: `${colors.primary}33` }]}>
          <View style={[styles.modal, { 
            backgroundColor: colors.background,
            shadowColor: colors.primary,
          }]}>
            <Text style={[styles.title, { color: colors.text }]}>Food Details</Text>
            
            {error ? <Text style={[styles.errorText, { 
              color: colors.warning,
              backgroundColor: `${colors.warning}15`,
              borderColor: `${colors.warning}40`,
            }]}>{error}</Text> : null}
            
            <View style={styles.inputContainer}>
              <Text style={[styles.label, { color: colors.text }]}>Name</Text>
              <TextInput
                style={[styles.input, { 
                  borderColor: colors.primaryLight,
                  backgroundColor: colors.cardBackground,
                  color: colors.text,
                }]}
                value={name}
                onChangeText={setName}
                placeholder="Enter food name"
                placeholderTextColor={colors.textSecondary}
              />
            </View>
            
            <View style={styles.inputContainer}>
              <Text style={[styles.label, { color: colors.text }]}>Points</Text>
              <TextInput
                style={[styles.input, { 
                  borderColor: colors.primaryLight,
                  backgroundColor: colors.cardBackground,
                  color: colors.text,
                }]}
                value={points}
                onChangeText={setPoints}
                placeholder="Enter points"
                placeholderTextColor={colors.textSecondary}
                keyboardType="numeric"
              />
            </View>
            
            <View style={styles.inputContainer}>
              <Text style={[styles.label, { color: colors.text }]}>Date</Text>
              <View style={[styles.dateInput, { 
                borderColor: colors.primaryLight,
                backgroundColor: colors.primaryLight,
              }]}>
                <Text style={[styles.dateText, { color: colors.textSecondary }]}>
                  {item.date ? new Date(item.date).toLocaleDateString() : 'N/A'}
                </Text>
              </View>
            </View>
            
            {showConfirmDelete ? (
              <View style={[styles.confirmContainer, { 
                backgroundColor: `${colors.warning}15`,
                borderColor: `${colors.warning}40`,
              }]}>
                <Text style={[styles.confirmText, { color: colors.text }]}>
                  Are you sure you want to delete "{item.name}"?
                </Text>
                <View style={styles.buttonContainer}>
                  <TouchableOpacity
                    style={[styles.button, styles.cancelButton]}
                    onPress={() => setShowConfirmDelete(false)}
                  >
                    <Text style={styles.cancelButtonText}>Cancel</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    style={[styles.button, styles.deleteButton]}
                    onPress={performDelete}
                    disabled={loading}
                  >
                    <Text style={styles.deleteButtonText}>
                      {loading ? 'Deleting...' : 'Delete'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <View style={styles.buttonContainer}>
                <TouchableOpacity
                  style={[styles.button, styles.closeButton, { backgroundColor: colors.primaryLight }]}
                  onPress={handleClose}
                >
                  <Text style={[styles.closeButtonText, { color: colors.textSecondary }]}>Close</Text>
                </TouchableOpacity>
                
                {hasChanges ? (
                  <TouchableOpacity
                    style={[styles.button, styles.saveButton, { 
                      backgroundColor: colors.success,
                      shadowColor: colors.success,
                    }]}
                    onPress={handleSave}
                    disabled={loading}
                  >
                    <Text style={styles.saveButtonText}>
                      {loading ? 'Saving...' : 'Save'}
                    </Text>
                  </TouchableOpacity>
                ) : (
                  <>
                    <TouchableOpacity
                      style={[styles.button, styles.logAgainButton, { 
                        backgroundColor: colors.primary,
                        shadowColor: colors.primary,
                      }]}
                      onPress={handleLogAgain}
                      disabled={loading}
                    >
                      <Text style={styles.logAgainButtonText}>
                        {loading ? 'Logging...' : 'Log Again'}
                      </Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity
                      style={[styles.button, styles.deleteButton, { 
                        backgroundColor: colors.warning,
                        shadowColor: colors.warning,
                      }]}
                      onPress={handleDelete}
                    >
                      <Text style={styles.deleteButtonText}>Delete</Text>
                    </TouchableOpacity>
                  </>
                )}
              </View>
            )}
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
    backgroundColor: 'rgba(124, 58, 237, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modal: {
    backgroundColor: 'white',
    borderRadius: 24,
    padding: 32,
    width: '90%',
    maxWidth: 400,
    shadowColor: '#7c3aed',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 12,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 24,
    color: '#374151',
  },
  errorText: {
    color: '#ef4444',
    fontSize: 14,
    marginBottom: 16,
    textAlign: 'center',
    backgroundColor: '#fef2f2',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  inputContainer: {
    marginBottom: 16,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  input: {
    borderWidth: 2,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    color: '#374151',
    backgroundColor: '#f9fafb',
  },
  dateInput: {
    borderWidth: 2,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    padding: 12,
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
  },
  dateText: {
    fontSize: 16,
    color: '#6b7280',
  },
  confirmContainer: {
    marginTop: 20,
    backgroundColor: '#fef2f2',
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  confirmText: {
    fontSize: 16,
    color: '#374151',
    textAlign: 'center',
    marginBottom: 20,
    fontWeight: '500',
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
    backgroundColor: '#f3f4f6',
  },
  closeButton: {
    backgroundColor: '#f3f4f6',
  },
  deleteButton: {
    backgroundColor: '#ef4444',
    shadowColor: '#ef4444',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  saveButton: {
    backgroundColor: '#10b981',
    shadowColor: '#10b981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6b7280',
  },
  closeButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6b7280',
  },
  deleteButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  logAgainButton: {
    backgroundColor: '#7c3aed',
    shadowColor: '#7c3aed',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  logAgainButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: 'white',
    textAlign: 'center',
  },
});