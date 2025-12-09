import { useState } from 'react';
import { Package, AlertTriangle, Clock, Leaf, Search, Filter, ArrowLeft } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Header } from '@/components/Header';
import { AddFoodDialog } from '@/components/AddFoodDialog';
import { FoodItemCard } from '@/components/FoodItemCard';
import { ScanGroceries } from '@/components/ScanGroceries';
import { BarcodeScanner } from '@/components/BarcodeScanner';
import { ReceiptScanner } from '@/components/ReceiptScanner';
import { MealSuggestions } from '@/components/MealSuggestions';
import { RecipeImport } from '@/components/RecipeImport';
import { ShoppingList } from '@/components/ShoppingList';
import { NutritionTracker } from '@/components/NutritionTracker';
import { NutritionReports } from '@/components/NutritionReports';
import { SavingsStats } from '@/components/SavingsStats';
import { VoiceAddFood } from '@/components/VoiceAddFood';
import { WeeklyMealPlanner } from '@/components/WeeklyMealPlanner';
import { useFoodInventory } from '@/hooks/useFoodInventory';
import { useAuth } from '@/hooks/useAuth';
import { Link } from 'react-router-dom';

type FilterType = 'all' | 'expiring' | 'fresh' | 'expired';

interface SavedMeal {
  id: string;
  name: string;
  ingredients: string[];
  cook_time?: string | null;
  calories?: number | null;
  protein?: number | null;
  carbs?: number | null;
  fat?: number | null;
}

export default function Inventory() {
  const { user } = useAuth();
  const { items, loading, stats, getFreshnessStatus } = useFoodInventory();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterType>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [storageFilter, setStorageFilter] = useState<string>('all');
  const [savedMeals, setSavedMeals] = useState<SavedMeal[]>([]);

  // Get unique categories and storage locations from items
  const categories = [...new Set(items.map((i) => i.category).filter(Boolean))];
  const storageLocations = [...new Set(items.map((i) => i.storage_location).filter(Boolean))];

  // Filter items
  const filteredItems = items.filter((item) => {
    // Search filter
    if (search && !item.name.toLowerCase().includes(search.toLowerCase())) {
      return false;
    }

    // Category filter
    if (categoryFilter !== 'all' && item.category !== categoryFilter) {
      return false;
    }

    // Storage location filter
    if (storageFilter !== 'all' && item.storage_location !== storageFilter) {
      return false;
    }

    // Status filter
    const freshness = getFreshnessStatus(item.expiration_date);
    switch (filter) {
      case 'expiring':
        return freshness.daysLeft >= 0 && freshness.daysLeft <= 3;
      case 'fresh':
        return freshness.daysLeft > 3;
      case 'expired':
        return freshness.daysLeft < 0;
      default:
        return true;
    }
  });

  if (!user) {
    return (
      <div className="min-h-screen gradient-hero">
        <Header />
        <main className="container px-4 py-16 text-center">
          <Package className="w-16 h-16 mx-auto text-muted-foreground/50 mb-4" />
          <h1 className="text-2xl font-bold text-foreground mb-2">Sign in to view your inventory</h1>
          <p className="text-muted-foreground mb-6">
            Track your groceries and reduce food waste
          </p>
          <Link to="/auth">
            <Button variant="hero">Sign In</Button>
          </Link>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen gradient-hero">
      <Header />

      <main className="container px-4 py-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <Link
              to="/"
              className="inline-flex items-center text-muted-foreground hover:text-foreground mb-2 transition-colors"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Home
            </Link>
            <h1 className="text-3xl font-bold text-foreground">Food Inventory</h1>
            <p className="text-muted-foreground">Track your groceries and reduce waste</p>
          </div>
          <div className="flex gap-2">
            <AddFoodDialog />
          </div>
        </div>

        {/* Weekly Meal Planner */}
        <div className="mb-8">
          <WeeklyMealPlanner 
            savedMeals={savedMeals.map(m => ({
              ...m,
              cook_time: m.cook_time ?? null
            }))}
            inventoryItems={items.map(item => ({ name: item.name }))}
          />
        </div>

        {/* AI Scanner, Meal Suggestions, Shopping List & Nutrition */}
        <div className="grid lg:grid-cols-2 xl:grid-cols-5 gap-6 mb-8">
          <VoiceAddFood />
          <ScanGroceries />
          <BarcodeScanner onItemAdded={() => window.location.reload()} />
          <ReceiptScanner onItemsAdded={() => window.location.reload()} />
          <MealSuggestions 
            expiringItems={items
              .filter(item => {
                const freshness = getFreshnessStatus(item.expiration_date);
                return freshness.daysLeft >= 0 && freshness.daysLeft <= 5;
              })
              .map(item => ({
                id: item.id,
                name: item.name,
                daysUntilExpiry: getFreshnessStatus(item.expiration_date).daysLeft,
                quantity: item.quantity || 1,
                unit: item.unit || 'item'
              }))}
            onSavedMealsChange={(meals) => setSavedMeals(meals.map(m => ({ 
              id: m.id, 
              name: m.name, 
              ingredients: m.ingredients,
              cook_time: m.cook_time,
              calories: m.calories,
              protein: m.protein,
              carbs: m.carbs,
              fat: m.fat
            })))}
          />
          <ShoppingList 
            savedMeals={savedMeals}
            inventoryItems={items.map(item => ({ name: item.name }))}
          />
          <NutritionTracker 
            inventoryItems={items.map(item => ({
              id: item.id,
              name: item.name,
              calories: item.calories ?? null,
              protein: item.protein ?? null,
              carbs: item.carbs ?? null,
              fat: item.fat ?? null,
            }))}
          />
          <NutritionReports />
          <RecipeImport />
          <SavingsStats 
            items={items.map(item => ({
              id: item.id,
              name: item.name,
              price: item.price ?? null,
              is_consumed: item.is_consumed,
              expiration_date: item.expiration_date,
            }))}
          />
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Package className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{stats.total}</p>
                <p className="text-xs text-muted-foreground">Total Items</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="p-2 rounded-lg bg-expiring-soon/10">
                <Clock className="w-5 h-5 text-expiring-soon" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{stats.expiringSoon}</p>
                <p className="text-xs text-muted-foreground">Expiring Soon</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="p-2 rounded-lg bg-destructive/10">
                <AlertTriangle className="w-5 h-5 text-destructive" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{stats.expired}</p>
                <p className="text-xs text-muted-foreground">Expired</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="p-2 rounded-lg bg-fresh/10">
                <Leaf className="w-5 h-5 text-fresh" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">
                  {stats.total - stats.expiringSoon - stats.expired}
                </p>
                <p className="text-xs text-muted-foreground">Fresh</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search items..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>

          <div className="flex gap-2">
            <Select value={filter} onValueChange={(v) => setFilter(v as FilterType)}>
              <SelectTrigger className="w-[140px]">
                <Filter className="w-4 h-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Items</SelectItem>
                <SelectItem value="expiring">Expiring Soon</SelectItem>
                <SelectItem value="fresh">Fresh</SelectItem>
                <SelectItem value="expired">Expired</SelectItem>
              </SelectContent>
            </Select>

            {categories.length > 0 && (
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories.map((cat) => (
                    <SelectItem key={cat} value={cat!}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            {storageLocations.length > 0 && (
              <Select value={storageFilter} onValueChange={setStorageFilter}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="Storage" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Locations</SelectItem>
                  {storageLocations.map((loc) => (
                    <SelectItem key={loc} value={loc!}>
                      {loc === 'fridge' ? '🧊 Fridge' : 
                       loc === 'freezer' ? '❄️ Freezer' : 
                       loc === 'pantry' ? '🗄️ Pantry' : 
                       loc === 'counter' ? '🍎 Counter' : 
                       loc === 'cabinet' ? '🚪 Cabinet' : loc}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        </div>

        {/* Active Filters */}
        {(filter !== 'all' || categoryFilter !== 'all' || storageFilter !== 'all' || search) && (
          <div className="flex items-center gap-2 mb-4 flex-wrap">
            <span className="text-sm text-muted-foreground">Filters:</span>
            {search && (
              <Badge variant="secondary" className="gap-1">
                Search: {search}
                <button onClick={() => setSearch('')} className="ml-1 hover:text-destructive">
                  ×
                </button>
              </Badge>
            )}
            {filter !== 'all' && (
              <Badge variant="secondary" className="gap-1">
                {filter}
                <button onClick={() => setFilter('all')} className="ml-1 hover:text-destructive">
                  ×
                </button>
              </Badge>
            )}
            {categoryFilter !== 'all' && (
              <Badge variant="secondary" className="gap-1">
                {categoryFilter}
                <button
                  onClick={() => setCategoryFilter('all')}
                  className="ml-1 hover:text-destructive"
                >
                  ×
                </button>
              </Badge>
            )}
            {storageFilter !== 'all' && (
              <Badge variant="secondary" className="gap-1">
                {storageFilter}
                <button
                  onClick={() => setStorageFilter('all')}
                  className="ml-1 hover:text-destructive"
                >
                  ×
                </button>
              </Badge>
            )}
            <Button
              variant="ghost"
              size="sm"
              className="h-6 text-xs"
              onClick={() => {
                setSearch('');
                setFilter('all');
                setCategoryFilter('all');
                setStorageFilter('all');
              }}
            >
              Clear all
            </Button>
          </div>
        )}

        {/* Items Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-4 h-[180px]" />
              </Card>
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <Card className="py-16 text-center">
            <CardContent>
              <Package className="w-12 h-12 mx-auto text-muted-foreground/50 mb-4" />
              <h3 className="text-lg font-semibold text-foreground mb-2">
                {items.length === 0 ? 'No items in inventory' : 'No items match your filters'}
              </h3>
              <p className="text-muted-foreground mb-6">
                {items.length === 0
                  ? 'Start tracking your groceries to reduce food waste'
                  : 'Try adjusting your search or filters'}
              </p>
              {items.length === 0 && <AddFoodDialog />}
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredItems.map((item) => (
              <FoodItemCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
