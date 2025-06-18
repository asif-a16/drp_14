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
        title: 'Track Your Points',
        description: 'Monitor your daily nutrition with our points system'
      },
      {
        icon: '🔥',
        title: 'Build Streaks',
        description: 'Maintain consecutive days with positive points'
      },
      {
        icon: '🏆',
        title: 'Earn Badges',
        description: 'Unlock achievements for streak milestones'
      }
    ]
  },
  {
    id: 'how-it-works',
    title: 'How It Works',
    description: 'Our simple points system makes nutrition tracking easy and meaningful.',
    icon: '⚡',
    features: [
      {
        icon: '✅',
        title: 'Log Your Food',
        description: 'Add foods with their point values throughout the day'
      },
      {
        icon: '📈',
        title: 'Track Progress',
        description: 'View your daily points and historical trends over time'
      },
      {
        icon: '🔥',
        title: 'Maintain Streaks',
        description: 'Keep consecutive days with positive points to build habits'
      }
    ]
  },
  {
    id: 'how-to-use-points',
    title: 'How to Use Points',
    description: 'Points are our app\'s currency. You will receive a steady flow of points every week.',
    icon: '💰',
    features: [
      {
        icon: '🍯',
        title: 'Use Points',
        description: 'Allocate 1 point for small cheat, 2 for medium cheat, and 3 for large cheat'
      },
      {
        icon: '🔄',
        title: 'Refill',
        description: 'Points refill every week'
      },
      {
        icon: '⏰',
        title: 'Over-time Change',
        description: 'Refill reduces overtime to promote better habits'
      }
    ]
  },
  {
    id: 'getting-started',
    title: 'Ready to Start?',
    description: "You're all set! Start logging your first meal and begin your journey.",
    icon: '🚀',
    features: [
      {
        icon: '📱',
        title: 'Easy Logging',
        description: 'Tap "Log Food" to search and add your food entries'
      },
      {
        icon: '💡',
        title: 'View Your Stats',
        description: 'Check your current points, streaks, and progress charts'
      },
      {
        icon: '🌟',
        title: 'Track History',
        description: 'Monitor your daily progress and unlock streak badges'
      }
    ]
  }
];