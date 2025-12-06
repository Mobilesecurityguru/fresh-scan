import { useState, useCallback, useMemo } from 'react';
import { FoodItem, FreshnessStatus, MealSuggestion, WasteStats } from '@/types/food';

const INITIAL_FOODS: FoodItem[] = [
  {
    id: '1',
    name: 'Organic Spinach',
    category: 'Vegetables',
    emoji: '🥬',
    addedDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
    expiryDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000),
    quantity: 1,
    unit: 'bag',
    estimatedValue: 4.99,
  },
  {
    id: '2',
    name: 'Greek Yogurt',
    category: 'Dairy',
    emoji: '🥛',
    addedDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
    expiryDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
    quantity: 2,
    unit: 'cups',
    estimatedValue: 6.50,
  },
  {
    id: '3',
    name: 'Avocados',
    category: 'Fruits',
    emoji: '🥑',
    addedDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
    expiryDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
    quantity: 3,
    unit: 'pieces',
    estimatedValue: 5.97,
  },
  {
    id: '4',
    name: 'Chicken Breast',
    category: 'Protein',
    emoji: '🍗',
    addedDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
    expiryDate: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000),
    quantity: 1.5,
    unit: 'lbs',
    estimatedValue: 12.99,
  },
  {
    id: '5',
    name: 'Fresh Berries',
    category: 'Fruits',
    emoji: '🍓',
    addedDate: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
    expiryDate: new Date(Date.now() + 0.5 * 24 * 60 * 60 * 1000),
    quantity: 1,
    unit: 'container',
    estimatedValue: 7.99,
  },
  {
    id: '6',
    name: 'Whole Milk',
    category: 'Dairy',
    emoji: '🥛',
    addedDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
    expiryDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    quantity: 1,
    unit: 'gallon',
    estimatedValue: 5.49,
  },
];

const MEAL_SUGGESTIONS: MealSuggestion[] = [
  {
    id: '1',
    name: 'Berry Yogurt Parfait',
    description: 'Layer fresh berries with Greek yogurt and granola',
    ingredients: ['Fresh Berries', 'Greek Yogurt'],
    cookTime: '5 mins',
    urgency: 'use-today',
  },
  {
    id: '2',
    name: 'Spinach Avocado Salad',
    description: 'Fresh spinach with sliced avocado and lemon dressing',
    ingredients: ['Organic Spinach', 'Avocados'],
    cookTime: '10 mins',
    urgency: 'use-soon',
  },
  {
    id: '3',
    name: 'Grilled Chicken Bowl',
    description: 'Seasoned chicken over greens with avocado',
    ingredients: ['Chicken Breast', 'Organic Spinach', 'Avocados'],
    cookTime: '25 mins',
    urgency: 'use-soon',
  },
];

export function getFreshnessStatus(expiryDate: Date): FreshnessStatus {
  const now = new Date();
  const hoursUntilExpiry = (expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60);
  
  if (hoursUntilExpiry <= 0) return 'expired';
  if (hoursUntilExpiry <= 48) return 'expiring-soon';
  return 'fresh';
}

export function getTimeRemaining(expiryDate: Date): string {
  const now = new Date();
  const diff = expiryDate.getTime() - now.getTime();
  
  if (diff <= 0) return 'Expired';
  
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const days = Math.floor(hours / 24);
  
  if (days > 0) return `${days}d ${hours % 24}h`;
  return `${hours}h`;
}

export function getFreshnessPercentage(addedDate: Date, expiryDate: Date): number {
  const now = new Date();
  const total = expiryDate.getTime() - addedDate.getTime();
  const remaining = expiryDate.getTime() - now.getTime();
  
  return Math.max(0, Math.min(100, (remaining / total) * 100));
}

export function useFoodInventory() {
  const [foods, setFoods] = useState<FoodItem[]>(INITIAL_FOODS);

  const addFood = useCallback((food: Omit<FoodItem, 'id' | 'addedDate'>) => {
    const newFood: FoodItem = {
      ...food,
      id: Date.now().toString(),
      addedDate: new Date(),
    };
    setFoods(prev => [...prev, newFood]);
  }, []);

  const removeFood = useCallback((id: string) => {
    setFoods(prev => prev.filter(f => f.id !== id));
  }, []);

  const sortedFoods = useMemo(() => {
    return [...foods].sort((a, b) => a.expiryDate.getTime() - b.expiryDate.getTime());
  }, [foods]);

  const urgentFoods = useMemo(() => {
    return sortedFoods.filter(f => getFreshnessStatus(f.expiryDate) !== 'fresh');
  }, [sortedFoods]);

  const mealSuggestions = useMemo(() => {
    const foodNames = foods.map(f => f.name);
    return MEAL_SUGGESTIONS.filter(meal => 
      meal.ingredients.some(ing => foodNames.includes(ing))
    ).sort((a, b) => {
      const urgencyOrder = { 'use-today': 0, 'use-soon': 1, 'anytime': 2 };
      return urgencyOrder[a.urgency] - urgencyOrder[b.urgency];
    });
  }, [foods]);

  const stats: WasteStats = useMemo(() => {
    const currentInventoryValue = foods.reduce((sum, f) => sum + f.estimatedValue, 0);
    return {
      totalSaved: 127.50,
      itemsSaved: 23,
      wasteReduced: 85,
      currentInventoryValue,
    };
  }, [foods]);

  return {
    foods: sortedFoods,
    urgentFoods,
    mealSuggestions,
    stats,
    addFood,
    removeFood,
  };
}
