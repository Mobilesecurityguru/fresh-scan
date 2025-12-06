export type FreshnessStatus = 'fresh' | 'expiring-soon' | 'expired';

export interface FoodItem {
  id: string;
  name: string;
  category: string;
  emoji: string;
  addedDate: Date;
  expiryDate: Date;
  quantity: number;
  unit: string;
  estimatedValue: number;
}

export interface MealSuggestion {
  id: string;
  name: string;
  description: string;
  ingredients: string[];
  cookTime: string;
  urgency: 'use-today' | 'use-soon' | 'anytime';
}

export interface WasteStats {
  totalSaved: number;
  itemsSaved: number;
  wasteReduced: number;
  currentInventoryValue: number;
}
