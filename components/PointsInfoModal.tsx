import React, { useState } from 'react';
import {
    Dimensions,
    Modal,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { useTheme } from '../contexts/ThemeContext';

interface PointsInfoModalProps {
  visible: boolean;
  onClose: () => void;
}

const { width } = Dimensions.get('window');

const slides = [
  {
    title: "Weekly Points Refill",
    content: "You get 20 points every week",
    icon: "🔄",
    color: "#10b981"
  },
  {
    title: "Point Allocation",
    content: "Allocate points to the unhealthy food you are trying to limit",
    icon: "🎯",
    color: "#f59e0b"
  },
  {
    title: "Negative Points Penalty",
    content: "Going under 0 points will have those points taken away from next week's refill. For example, if you finish the week with -2 points, you will only get 18 points next week instead of 20.",
    icon: "⚠️",
    color: "#ef4444"
  },
  {
    title: "Streak Maintenance",
    content: "Keep your points positive throughout the day! Your streak will increase at the end of each day with positive points, or end if you finish with zero or negative points.",
    icon: "🔥",
    color: "#8b5cf6"
  }
];

export default function PointsInfoModal({ visible, onClose }: PointsInfoModalProps) {
  const { colors } = useTheme();
  const [currentSlide, setCurrentSlide] = useState(0);

  const nextSlide = () => {
    if (currentSlide < slides.length - 1) {
      setCurrentSlide(currentSlide + 1);
    }
  };

  const prevSlide = () => {
    if (currentSlide > 0) {
      setCurrentSlide(currentSlide - 1);
    }
  };

  const goToSlide = (index: number) => {
    setCurrentSlide(index);
  };

  const handleClose = () => {
    setCurrentSlide(0);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <View style={[styles.modal, { backgroundColor: colors.background }]}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={[styles.headerTitle, { color: colors.text }]}>Points System</Text>
            <TouchableOpacity
              style={[styles.closeButton, { backgroundColor: colors.primaryLight }]}
              onPress={handleClose}
            >
              <Text style={[styles.closeButtonText, { color: colors.textSecondary }]}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* Slide Content */}
          <View style={[styles.slideContainer, { backgroundColor: colors.cardBackground }]}>
            <Text style={styles.slideIcon}>{slides[currentSlide].icon}</Text>
            <Text style={[styles.slideTitle, { color: colors.text }]}>
              {slides[currentSlide].title}
            </Text>
            <Text style={[styles.slideContent, { color: colors.textSecondary }]}>
              {slides[currentSlide].content}
            </Text>
          </View>

          {/* Slide Indicators */}
          <View style={styles.indicatorContainer}>
            {slides.map((_, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.indicator,
                  {
                    backgroundColor: index === currentSlide ? colors.primary : colors.primaryLight,
                  }
                ]}
                onPress={() => goToSlide(index)}
              />
            ))}
          </View>

          {/* Navigation */}
          <View style={styles.navigationContainer}>
            <TouchableOpacity
              style={[
                styles.navButton,
                {
                  backgroundColor: currentSlide > 0 ? colors.primary : colors.primaryLight,
                  opacity: currentSlide > 0 ? 1 : 0.5,
                }
              ]}
              onPress={prevSlide}
              disabled={currentSlide === 0}
            >
              <Text style={[styles.navButtonText, { 
                color: currentSlide > 0 ? 'white' : colors.textSecondary 
              }]}>
                Previous
              </Text>
            </TouchableOpacity>

            {currentSlide < slides.length - 1 ? (
              <TouchableOpacity
                style={[styles.navButton, { backgroundColor: colors.primary }]}
                onPress={nextSlide}
              >
                <Text style={styles.navButtonText}>Next</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[styles.navButton, { backgroundColor: colors.success }]}
                onPress={handleClose}
              >
                <Text style={styles.navButtonText}>Got it!</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modal: {
    width: width * 0.9,
    maxWidth: 400,
    borderRadius: 24,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 24,
    elevation: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  slideContainer: {
    alignItems: 'center',
    padding: 32,
    borderRadius: 20,
    marginBottom: 24,
    minHeight: 200,
    justifyContent: 'center',
  },
  slideIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  slideTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 16,
  },
  slideContent: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
  },
  indicatorContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 24,
    gap: 8,
  },
  indicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  navigationContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  navButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  navButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
});
