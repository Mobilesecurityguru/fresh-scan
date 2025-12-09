import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { useToast } from './use-toast';
import { FoodItem as LegacyFoodItem, FreshnessStatus, MealSuggestion, WasteStats } from '@/types/food';

// Database types
export interface FoodItem {
  id: string;
  user_id: string;
  name: string;
  category: string | null;
  quantity: number;
  unit: string;
  purchase_date: string | null;
  expiration_date: string;
  image_url: string | null;
  notes: string | null;
  is_consumed: boolean;
  created_at: string;
  updated_at: string;
  // Nutrition fields
  calories: number | null;
  protein: number | null;
  carbs: number | null;
  fat: number | null;
  fiber: number | null;
  serving_size: string | null;
  // Price tracking
  price: number | null;
  // Household sharing
  household_id: string | null;
  // Storage location
  storage_location: string | null;
}

export interface NewFoodItem {
  name: string;
  category?: string;
  quantity?: number;
  unit?: string;
  purchase_date?: string;
  expiration_date: string;
  notes?: string;
  price?: number;
  storage_location?: string;
}

// Legacy exports for backward compatibility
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

// Mock data for demo mode
const INITIAL_FOODS: LegacyFoodItem[] = [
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

export function useFoodInventory() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [items, setItems] = useState<FoodItem[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Legacy state for demo mode
  const [legacyFoods, setLegacyFoods] = useState<LegacyFoodItem[]>(INITIAL_FOODS);

  useEffect(() => {
    if (!user) {
      setItems([]);
      setLoading(false);
      return;
    }

    fetchItems();

    const channel = supabase
      .channel('food-inventory-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'food_inventory',
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          fetchItems();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const fetchItems = async () => {
    if (!user) return;

    try {
      // Fetch personal items and household items (RLS handles the filtering)
      // First get user's household membership
      const { data: memberData } = await supabase
        .from('household_members')
        .select('household_id')
        .eq('user_id', user.id)
        .maybeSingle();

      let query = supabase
        .from('food_inventory')
        .select('*')
        .eq('is_consumed', false);

      if (memberData?.household_id) {
        // Get both personal items and household items
        query = query.or(`user_id.eq.${user.id},household_id.eq.${memberData.household_id}`);
      } else {
        // Only personal items
        query = query.eq('user_id', user.id);
      }

      const { data, error } = await query.order('expiration_date', { ascending: true });

      if (error) throw error;
      setItems((data || []) as FoodItem[]);
    } catch (error) {
      console.error('Error fetching food inventory:', error);
    } finally {
      setLoading(false);
    }
  };

  const addItem = async (newItem: NewFoodItem) => {
    if (!user) return { error: new Error('Not authenticated') };

    try {
      const { error } = await supabase.from('food_inventory').insert({
        user_id: user.id,
        name: newItem.name,
        category: newItem.category || null,
        quantity: newItem.quantity || 1,
        unit: newItem.unit || 'item',
        purchase_date: newItem.purchase_date || null,
        expiration_date: newItem.expiration_date,
        notes: newItem.notes || null,
        storage_location: newItem.storage_location || 'pantry',
      });

      if (error) throw error;

      toast({
        title: 'Item added',
        description: `${newItem.name} added to your inventory.`,
      });

      return { error: null };
    } catch (error) {
      console.error('Error adding food item:', error);
      toast({
        title: 'Error',
        description: 'Failed to add item. Please try again.',
        variant: 'destructive',
      });
      return { error };
    }
  };

  const updateItem = async (id: string, updates: Partial<FoodItem>) => {
    try {
      const { error } = await supabase
        .from('food_inventory')
        .update(updates)
        .eq('id', id);

      if (error) throw error;

      toast({
        title: 'Item updated',
        description: 'Your changes have been saved.',
      });

      return { error: null };
    } catch (error) {
      console.error('Error updating food item:', error);
      toast({
        title: 'Error',
        description: 'Failed to update item. Please try again.',
        variant: 'destructive',
      });
      return { error };
    }
  };

  const markAsConsumed = async (id: string) => {
    try {
      const { error } = await supabase
        .from('food_inventory')
        .update({ is_consumed: true })
        .eq('id', id);

      if (error) throw error;

      setItems((prev) => prev.filter((item) => item.id !== id));

      toast({
        title: 'Item consumed',
        description: 'Great job reducing food waste!',
      });

      return { error: null };
    } catch (error) {
      console.error('Error marking item as consumed:', error);
      return { error };
    }
  };

  const deleteItem = async (id: string) => {
    try {
      const { error } = await supabase
        .from('food_inventory')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setItems((prev) => prev.filter((item) => item.id !== id));

      toast({
        title: 'Item removed',
        description: 'Item has been removed from your inventory.',
      });

      return { error: null };
    } catch (error) {
      console.error('Error deleting food item:', error);
      return { error };
    }
  };

  // Calculate freshness status for database items
  const getItemFreshnessStatus = (expirationDate: string) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const expDate = new Date(expirationDate);
    expDate.setHours(0, 0, 0, 0);
    
    const diffDays = Math.ceil((expDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays < 0) return { status: 'expired', label: 'Expired', daysLeft: diffDays };
    if (diffDays === 0) return { status: 'today', label: 'Expires today', daysLeft: 0 };
    if (diffDays === 1) return { status: 'tomorrow', label: 'Expires tomorrow', daysLeft: 1 };
    if (diffDays <= 3) return { status: 'soon', label: `${diffDays} days left`, daysLeft: diffDays };
    if (diffDays <= 7) return { status: 'week', label: `${diffDays} days left`, daysLeft: diffDays };
    return { status: 'fresh', label: `${diffDays} days left`, daysLeft: diffDays };
  };

  // Stats for inventory page
  const stats = useMemo(() => ({
    total: items.length,
    expiringSoon: items.filter((i) => {
      const status = getItemFreshnessStatus(i.expiration_date);
      return status.daysLeft >= 0 && status.daysLeft <= 3;
    }).length,
    expired: items.filter((i) => getItemFreshnessStatus(i.expiration_date).daysLeft < 0).length,
  }), [items]);

  // Legacy functions for backward compatibility with demo components
  const addFood = useCallback((food: Omit<LegacyFoodItem, 'id' | 'addedDate'>) => {
    const newFood: LegacyFoodItem = {
      ...food,
      id: Date.now().toString(),
      addedDate: new Date(),
    };
    setLegacyFoods(prev => [...prev, newFood]);
  }, []);

  const removeFood = useCallback((id: string) => {
    setLegacyFoods(prev => prev.filter(f => f.id !== id));
  }, []);

  const sortedFoods = useMemo(() => {
    return [...legacyFoods].sort((a, b) => a.expiryDate.getTime() - b.expiryDate.getTime());
  }, [legacyFoods]);

  const urgentFoods = useMemo(() => {
    return sortedFoods.filter(f => getFreshnessStatus(f.expiryDate) !== 'fresh');
  }, [sortedFoods]);

  const mealSuggestions = useMemo(() => {
    const foodNames = legacyFoods.map(f => f.name);
    return MEAL_SUGGESTIONS.filter(meal => 
      meal.ingredients.some(ing => foodNames.includes(ing))
    ).sort((a, b) => {
      const urgencyOrder = { 'use-today': 0, 'use-soon': 1, 'anytime': 2 };
      return urgencyOrder[a.urgency] - urgencyOrder[b.urgency];
    });
  }, [legacyFoods]);

  const legacyStats: WasteStats = useMemo(() => {
    const currentInventoryValue = legacyFoods.reduce((sum, f) => sum + f.estimatedValue, 0);
    return {
      totalSaved: 127.50,
      itemsSaved: 23,
      wasteReduced: 85,
      currentInventoryValue,
    };
  }, [legacyFoods]);

  return {
    // New database-connected properties
    items,
    loading,
    stats,
    addItem,
    updateItem,
    markAsConsumed,
    deleteItem,
    getFreshnessStatus: getItemFreshnessStatus,
    refetch: fetchItems,
    
    // Legacy properties for backward compatibility
    foods: sortedFoods,
    urgentFoods,
    mealSuggestions,
    legacyStats,
    addFood,
    removeFood,
  };
}
