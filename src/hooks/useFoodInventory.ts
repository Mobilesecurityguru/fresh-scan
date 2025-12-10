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

// Empty initial state - no mock data for authenticated users
// Mock data is only used in demo mode for non-authenticated users
const INITIAL_FOODS: LegacyFoodItem[] = [];

const MEAL_SUGGESTIONS: MealSuggestion[] = [];

export function useFoodInventory() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [items, setItems] = useState<FoodItem[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Legacy state for demo mode (empty by default)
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

  // Calculate real stats from database items
  const legacyStats: WasteStats = useMemo(() => {
    // Calculate current inventory value from items with prices
    const currentInventoryValue = items.reduce((sum, item) => {
      return sum + (item.price || 0) * (item.quantity || 1);
    }, 0);
    
    // Items saved = total items currently in inventory (not consumed)
    const itemsSaved = items.length;
    
    // Calculate consumed items for waste reduction (would need historical data)
    // For now, estimate based on items that are being tracked
    const totalTracked = items.length;
    const expired = items.filter(item => {
      const status = getItemFreshnessStatus(item.expiration_date);
      return status.daysLeft < 0;
    }).length;
    
    // Waste reduced = percentage of items not expired
    const wasteReduced = totalTracked > 0 
      ? Math.round(((totalTracked - expired) / totalTracked) * 100)
      : 0;
    
    // Money saved estimation (based on items consumed before expiry)
    // Rough estimate: $3 average per item saved
    const totalSaved = (totalTracked - expired) * 3;
    
    return {
      totalSaved,
      itemsSaved,
      wasteReduced: wasteReduced || 0,
      currentInventoryValue,
    };
  }, [items]);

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
