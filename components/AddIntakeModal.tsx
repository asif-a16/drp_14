import React, { useState } from 'react';
import {
    Modal,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { useTheme } from '../contexts/ThemeContext';
import { registerIntake } from '../lib/supabase';
import CustomPopup from './CustomPopup';

interface AddIntakeModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function AddIntakeModal({ visible, onClose, onSuccess }: AddIntakeModalProps) {
  const { colors } = useTheme();
  const [name, setName] = useState('');
  const [points, setPoints] = useState('');
  const [loading, setLoading] = useState(false);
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

  const handleSubmit = async () => {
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
      await registerIntake({
        name: name.trim(),
        points: pointNumber,
        date: new Date().toISOString(),
      });
      
      setName('');
      setPoints('');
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
      setLoading(false);
    }
  };

  const handleClose = () => {
    setName('');
    setPoints('');
    setError('');
    hidePopup();
    onClose();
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
            
            <Text style={[styles.label, { color: colors.text }]}>Food Name</Text>
            <TextInput
              style={[
                styles.input, 
                { 
                  borderColor: colors.primary + '30',
                  backgroundColor: colors.background,
                  color: colors.text,
                }
              ]}
              value={name}
              onChangeText={setName}
              placeholder="Enter food name"
              placeholderTextColor={colors.textSecondary}
            />
            
            <Text style={[styles.label, { color: colors.text }]}>Points</Text>
            <TextInput
              style={[
                styles.input, 
                { 
                  borderColor: colors.primary + '30',
                  backgroundColor: colors.background,
                  color: colors.text,
                }
              ]}
              value={points}
              onChangeText={setPoints}
              placeholder="Enter points"
              placeholderTextColor={colors.textSecondary}
              keyboardType="numeric"
            />
            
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
                    backgroundColor: colors.primary,
                    shadowColor: colors.primary,
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: 0.3,
                    shadowRadius: 8,
                    elevation: 6,
                  }
                ]}
                onPress={handleSubmit}
                disabled={loading}
              >
                <Text style={styles.submitButtonText}>
                  {loading ? 'Adding...' : 'Add'}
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
  input: {
    borderWidth: 2,
    borderRadius: 16,
    padding: 16,
    fontSize: 16,
    marginBottom: 8,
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
    color: 'white',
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
