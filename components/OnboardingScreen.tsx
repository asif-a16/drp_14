import React, { useState } from 'react';
import {
  Dimensions,
  Image,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { onboardingPages } from '../config/onboardingConfig';

interface OnboardingScreenProps {
  onComplete: () => void;
}

const { width, height } = Dimensions.get('window');

export default function OnboardingScreen({ onComplete }: OnboardingScreenProps) {
  const [currentPage, setCurrentPage] = useState(0);

  const handleNext = () => {
    if (currentPage < onboardingPages.length - 1) {
      setCurrentPage(currentPage + 1);
    } else {
      onComplete();
    }
  };

  const handleSkip = () => {
    onComplete();
  };

  const handlePrevious = () => {
    if (currentPage > 0) {
      setCurrentPage(currentPage - 1);
    }
  };

  const currentPageData = onboardingPages[currentPage];

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#f8f6ff" />
      
      {/* Skip Button */}
      <TouchableOpacity style={styles.skipButton} onPress={handleSkip}>
        <Text style={styles.skipText}>Skip</Text>
      </TouchableOpacity>

      {/* Page Indicators */}
      <View style={styles.indicatorContainer}>
        {onboardingPages.map((_, index) => (
          <View
            key={index}
            style={[
              styles.indicator,
              index === currentPage ? styles.activeIndicator : styles.inactiveIndicator,
            ]}
          />
        ))}
      </View>

      {/* Scrollable Content Container */}
      <ScrollView 
        style={styles.scrollContainer}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {/* Icon/Emoji */}
        <View style={styles.iconContainer}>
          <Text style={styles.icon}>{currentPageData.icon}</Text>
        </View>

        {/* Title */}
        <Text style={styles.title}>{currentPageData.title}</Text>

        {/* Description */}
        <Text style={styles.description}>{currentPageData.description}</Text>

        {/* Optional Image */}
        {currentPageData.image ? (
          <View style={styles.imageContainer}>
            <Image source={currentPageData.image} style={styles.image} resizeMode="contain" />
          </View>
        ) : null}

        {/* Features List */}
        {currentPageData.features ? (
          <View style={styles.featuresContainer}>
            {currentPageData.features.map((feature, index) => (
              <View key={index} style={styles.featureItem}>
                <Text style={styles.featureIcon}>{feature.icon}</Text>
                <View style={styles.featureText}>
                  <Text style={styles.featureTitle}>{feature.title}</Text>
                  <Text style={styles.featureDescription}>{feature.description}</Text>
                </View>
              </View>
            ))}
          </View>
        ) : null}

        {/* Navigation Buttons - Moved inside ScrollView */}
        <View style={styles.navigationContainer}>
          {currentPage > 0 ? (
            <TouchableOpacity style={styles.previousButton} onPress={handlePrevious}>
              <Text style={styles.previousText}>Previous</Text>
            </TouchableOpacity>
          ) : null}
          
          <TouchableOpacity style={styles.nextButton} onPress={handleNext}>
            <Text style={styles.nextText}>
              {currentPage === onboardingPages.length - 1 ? 'Get Started' : 'Next'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f6ff',
    paddingTop: StatusBar.currentHeight || 0,
  },
  skipButton: {
    position: 'absolute',
    top: (StatusBar.currentHeight || 0) + 16,
    right: 20,
    zIndex: 1,
    padding: 8,
  },
  skipText: {
    fontSize: 16,
    color: '#6b7280',
    fontWeight: '600',
  },
  indicatorContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 60,
    marginBottom: 20,
  },
  indicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginHorizontal: 4,
  },
  activeIndicator: {
    backgroundColor: '#7c3aed',
    width: 24,
  },
  inactiveIndicator: {
    backgroundColor: '#d1d5db',
  },
  scrollContainer: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 32,
    alignItems: 'center',
    paddingTop: 20,
    paddingBottom: 40, // Add bottom padding for better spacing
  },
  iconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    shadowColor: '#7c3aed',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 12,
  },
  icon: {
    fontSize: 40,
  },
  title: {
    fontSize: Math.min(28, width * 0.07),
    fontWeight: 'bold',
    color: '#374151',
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: Math.min(36, width * 0.09),
  },
  description: {
    fontSize: Math.min(16, width * 0.04),
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: Math.min(24, width * 0.06),
    marginBottom: 24,
    paddingHorizontal: 8,
  },
  imageContainer: {
    width: width * 0.8,
    height: 150,
    marginBottom: 24,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  featuresContainer: {
    width: '100%',
    maxWidth: 400,
    alignSelf: 'center',
    marginBottom: 32, // Add margin below features
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
    width: '100%',
  },
  featureIcon: {
    fontSize: 20,
    marginRight: 16,
    marginTop: 2,
  },
  featureText: {
    flex: 1,
  },
  featureTitle: {
    fontSize: Math.min(16, width * 0.04),
    fontWeight: '600',
    color: '#374151',
    marginBottom: 4,
  },
  featureDescription: {
    fontSize: Math.min(14, width * 0.035),
    color: '#6b7280',
    lineHeight: Math.min(20, width * 0.05),
  },
  navigationContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    gap: 16,
  },
  previousButton: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 16,
    backgroundColor: '#f3f4f6',
    minWidth: 80,
    alignItems: 'center',
  },
  previousText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6b7280',
  },
  nextButton: {
    flex: 1,
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 16,
    backgroundColor: '#7c3aed',
    alignItems: 'center',
    shadowColor: '#7c3aed',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
    minHeight: 52,
    justifyContent: 'center',
  },
  nextText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
});