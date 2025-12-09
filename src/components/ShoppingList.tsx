import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ShoppingCart, Plus, Trash2, Loader2, ListPlus, Check } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';

interface ShoppingItem {
  id: string;
  name: string;
  quantity: string | null;
  is_purchased: boolean;
  source_meal: string | null;
  created_at: string;
}

interface SavedMeal {
  id: string;
  name: string;
  ingredients: string[];
}

interface InventoryItem {
  name: string;
}

interface ShoppingListProps {
  savedMeals: SavedMeal[];
  inventoryItems: InventoryItem[];
}

export function ShoppingList({ savedMeals, inventoryItems }: ShoppingListProps) {
  const { user } = useAuth();
  const [items, setItems] = useState<ShoppingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [newItem, setNewItem] = useState('');
  const [addingItem, setAddingItem] = useState(false);

  useEffect(() => {
    if (!user) return;
    fetchItems();

    const channel = supabase
      .channel('shopping-list-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'shopping_list' },
        () => fetchItems()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const fetchItems = async () => {
    const { data, error } = await supabase
      .from('shopping_list')
      .select('*')
      .order('is_purchased', { ascending: true })
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching shopping list:', error);
    } else {
      setItems(data || []);
    }
    setLoading(false);
  };

  const generateFromMeals = async () => {
    if (!user || savedMeals.length === 0) {
      toast.info('Save some meal recipes first!');
      return;
    }

    setGenerating(true);

    try {
      // Get all ingredients from saved meals
      const allIngredients = savedMeals.flatMap(meal => 
        meal.ingredients.map(ing => ({ ingredient: ing.toLowerCase().trim(), meal: meal.name }))
      );

      // Get inventory item names (lowercase for comparison)
      const inventoryNames = inventoryItems.map(item => item.name.toLowerCase().trim());

      // Filter out ingredients already in inventory
      const missingIngredients = allIngredients.filter(
        ({ ingredient }) => !inventoryNames.some(inv => 
          inv.includes(ingredient) || ingredient.includes(inv)
        )
      );

      // Deduplicate by ingredient name
      const uniqueIngredients = missingIngredients.reduce((acc, { ingredient, meal }) => {
        const existing = acc.find(i => i.ingredient === ingredient);
        if (!existing) {
          acc.push({ ingredient, meals: [meal] });
        } else if (!existing.meals.includes(meal)) {
          existing.meals.push(meal);
        }
        return acc;
      }, [] as { ingredient: string; meals: string[] }[]);

      if (uniqueIngredients.length === 0) {
        toast.info('You already have all the ingredients!');
        setGenerating(false);
        return;
      }

      // Insert missing ingredients
      const { error } = await supabase.from('shopping_list').insert(
        uniqueIngredients.map(({ ingredient, meals }) => ({
          user_id: user.id,
          name: ingredient.charAt(0).toUpperCase() + ingredient.slice(1),
          source_meal: meals.join(', ')
        }))
      );

      if (error) throw error;

      toast.success(`Added ${uniqueIngredients.length} items to shopping list!`);
    } catch (err) {
      console.error('Error generating list:', err);
      toast.error('Failed to generate shopping list');
    } finally {
      setGenerating(false);
    }
  };

  const addItem = async () => {
    if (!user || !newItem.trim()) return;

    setAddingItem(true);
    try {
      const { error } = await supabase.from('shopping_list').insert({
        user_id: user.id,
        name: newItem.trim()
      });

      if (error) throw error;
      setNewItem('');
      toast.success('Added to list');
    } catch (err) {
      console.error('Error adding item:', err);
      toast.error('Failed to add item');
    } finally {
      setAddingItem(false);
    }
  };

  const togglePurchased = async (id: string, currentValue: boolean) => {
    try {
      const { error } = await supabase
        .from('shopping_list')
        .update({ is_purchased: !currentValue })
        .eq('id', id);

      if (error) throw error;
    } catch (err) {
      console.error('Error updating item:', err);
      toast.error('Failed to update item');
    }
  };

  const deleteItem = async (id: string) => {
    try {
      const { error } = await supabase.from('shopping_list').delete().eq('id', id);
      if (error) throw error;
    } catch (err) {
      console.error('Error deleting item:', err);
      toast.error('Failed to delete item');
    }
  };

  const clearPurchased = async () => {
    try {
      const { error } = await supabase
        .from('shopping_list')
        .delete()
        .eq('is_purchased', true);

      if (error) throw error;
      toast.success('Cleared purchased items');
    } catch (err) {
      console.error('Error clearing items:', err);
      toast.error('Failed to clear items');
    }
  };

  const unpurchasedCount = items.filter(i => !i.is_purchased).length;
  const purchasedCount = items.filter(i => i.is_purchased).length;

  return (
    <Card className="border-border/50">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <ShoppingCart className="h-5 w-5 text-primary" />
            Shopping List
            {unpurchasedCount > 0 && (
              <Badge variant="secondary">{unpurchasedCount}</Badge>
            )}
          </CardTitle>
          <Button
            onClick={generateFromMeals}
            disabled={generating || savedMeals.length === 0}
            size="sm"
            variant="outline"
            className="gap-2"
          >
            {generating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ListPlus className="h-4 w-4" />
            )}
            From Recipes
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Add item input */}
        <div className="flex gap-2">
          <Input
            placeholder="Add item..."
            value={newItem}
            onChange={(e) => setNewItem(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addItem()}
            className="flex-1"
          />
          <Button
            onClick={addItem}
            disabled={!newItem.trim() || addingItem}
            size="icon"
          >
            {addingItem ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
          </Button>
        </div>

        {loading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <ShoppingCart className="h-12 w-12 mx-auto mb-3 opacity-50" />
            <p>Your shopping list is empty</p>
            <p className="text-sm">Add items or generate from saved recipes</p>
          </div>
        ) : (
          <div className="space-y-2">
            {/* Unpurchased items */}
            {items.filter(i => !i.is_purchased).map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-3 p-3 rounded-lg bg-card/50 border border-border/30"
              >
                <Checkbox
                  checked={item.is_purchased}
                  onCheckedChange={() => togglePurchased(item.id, item.is_purchased)}
                />
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-foreground truncate">{item.name}</p>
                  {item.source_meal && (
                    <p className="text-xs text-muted-foreground truncate">
                      For: {item.source_meal}
                    </p>
                  )}
                </div>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 text-muted-foreground hover:text-destructive"
                  onClick={() => deleteItem(item.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}

            {/* Purchased items section */}
            {purchasedCount > 0 && (
              <>
                <div className="flex items-center justify-between pt-4">
                  <p className="text-sm text-muted-foreground flex items-center gap-2">
                    <Check className="h-4 w-4" />
                    Purchased ({purchasedCount})
                  </p>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-xs h-7"
                    onClick={clearPurchased}
                  >
                    Clear all
                  </Button>
                </div>
                {items.filter(i => i.is_purchased).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-3 p-3 rounded-lg bg-muted/30 border border-border/20"
                  >
                    <Checkbox
                      checked={item.is_purchased}
                      onCheckedChange={() => togglePurchased(item.id, item.is_purchased)}
                    />
                    <p className="flex-1 text-muted-foreground line-through truncate">
                      {item.name}
                    </p>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      onClick={() => deleteItem(item.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
