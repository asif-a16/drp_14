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
    title: 'Welcome to Undiet! ✨',
    description: 'You receive 5 Undiet tokens each week. Save them for future use or go into "overdraft" - there are no restrictions! Use tokens only for foods high in carbs and sugar. Everything else is unrestricted!',
    icon: '🎉',
    features: [
      {
        icon: '🪙',
        title: '5 Weekly Tokens',
        description: 'Get your token allowance every week with no restrictions'
      },
      {
        icon: '🍎',
        title: 'Everything Else Free',
        description: 'Only high-carb and high-sugar foods require tokens'
      },
      {
        icon: '💳',
        title: 'Overdraft Allowed',
        description: 'Go negative on tokens when needed - complete flexibility'
      }
    ]
  },
  {
    id: '1-token',
    title: '1 Token Items',
    description: 'Small portions and lighter options that cost just one token.',
    icon: '1️⃣',
    features: [
      {
        icon: '🍚',
        title: 'Side Dishes',
        description: 'Rice, potatoes or noodles as a side portion'
      },
      {
        icon: '🍞',
        title: 'Bread',
        description: 'Single slice of bread'
      },
      {
        icon: '🍬',
        title: 'Small Treats',
        description: 'Small sweet treats and snacks'
      },
      {
        icon: '🍺',
        title: 'Half Pint Beer',
        description: '1/2 pint of beer'
      }
    ]
  },
  {
    id: '2-3-tokens',
    title: '2-3 Token Items',
    description: 'Medium to larger portions that require more tokens.',
    icon: '2️⃣',
    features: [
      {
        icon: '🍕',
        title: '2 Tokens: Main Courses',
        description: 'Pizza, pasta, egg fried rice, sandwiches, sweet pastries'
      },
      {
        icon: '🍔',
        title: '3 Tokens: Full Meals',
        description: 'Burger and chips, curry with rice and naan (without dessert)'
      },
      {
        icon: '🍰',
        title: '3 Tokens: Desserts',
        description: 'Slice of cake and other substantial desserts'
      }
    ]
  },
  {
    id: '4-tokens-and-tips',
    title: 'Holiday Mode & Tips',
    description: 'Special occasions and important reminders for your Undiet journey.',
    icon: '🏖️',
    features: [
      {
        icon: '🎉',
        title: '4 Tokens: Holiday Mode',
        description: 'Enjoy without restrictions for one full day! Perfect for special occasions and actual holidays'
      },
      {
        icon: '🍇',
        title: 'Fruits & Alcohol',
        description: 'Moderately high sugar foods like fruits and alcohol aren\'t part of the token system'
      },
      {
        icon: '💡',
        title: 'Moderation is Key',
        description: 'Enjoy non-token foods in moderation for the best results'
      }
    ]
  }
];