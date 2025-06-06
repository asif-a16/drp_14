export interface OnboardingPage {
  id: string;
  title: string;
  description: string;
  icon: string;
  image?: any;
  features?: {
    icon: string;
    title: string;
    description: string;
  }[];
}

export const onboardingPages: OnboardingPage[] = [
  {
    id: 'welcome',
    title: 'Welcome to Undiet! 🎉',
    description: 'Your journey to better nutrition starts here. Track your food intake and build healthier habits.',
    icon: '🍎',
    features: [
      {
        icon: '📊',
        title: 'Track Your Progress',
        description: 'Monitor your daily nutrition with our point system'
      },
      {
        icon: '🎯',
        title: 'Complete Missions',
        description: 'Achieve daily goals and earn points for healthy choices'
      },
      {
        icon: '🏆',
        title: 'Earn Achievements',
        description: 'Unlock badges and maintain streaks'
      }
    ]
  },
  {
    id: 'how-it-works',
    title: 'How It Works',
    description: 'Our simple point system makes nutrition tracking easy and fun.',
    icon: '⚡',
    features: [
      {
        icon: '✅',
        title: 'Log Your Food',
        description: 'Add foods with their point values throughout the day'
      },
      {
        icon: '📈',
        title: 'Watch Your Points',
        description: 'See your daily total and track your progress over time'
      },
      {
        icon: '🔥',
        title: 'Build Streaks',
        description: 'Maintain consistent healthy habits day after day'
      }
    ]
  },
  {
    id: 'getting-started',
    title: 'Ready to Start?',
    description: "You're all set! Start logging your first meal and begin your nutrition journey.",
    icon: '🚀',
    features: [
      {
        icon: '📱',
        title: 'Easy Logging',
        description: 'Tap the "+" button to add your first food entry'
      },
      {
        icon: '💡',
        title: 'Smart Tips',
        description: 'Get helpful suggestions to improve your nutrition'
      },
      {
        icon: '🌟',
        title: 'Stay Motivated',
        description: 'Check your progress and celebrate your achievements'
      }
    ]
  }
];