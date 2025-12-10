import { useState, useEffect } from 'react';
import { useFoodInventory } from '@/hooks/useFoodInventory';
import { useAuth } from '@/hooks/useAuth';
import { FoodItemCard } from './FoodItemCard';
import { FoodCardSkeleton } from './FoodCardSkeleton';
import { MealCard } from './MealCard';
import { StatsCard } from './StatsCard';
import { PhotoUpload } from './PhotoUpload';
import { PrivacyBadge } from './PrivacyBadge';
import { EmptyState } from './EmptyState';
import { OnboardingWizard } from './OnboardingWizard';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, Utensils, Package } from 'lucide-react';
import { toast } from 'sonner';

export function Dashboard() {
  const { user } = useAuth();
  const { items, loading, mealSuggestions, legacyStats, markAsConsumed, getFreshnessStatus } = useFoodInventory();
  const [isLoading, setIsLoading] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(false);

  // Show onboarding wizard if user is logged in and has no real database items
  useEffect(() => {
    if (user && !loading && items.length === 0 && !hasCompletedOnboarding) {
      setShowOnboarding(true);
    } else {
      setShowOnboarding(false);
    }
  }, [user, loading, items.length, hasCompletedOnboarding]);

  const handleOnboardingComplete = () => {
    setHasCompletedOnboarding(true);
    setShowOnboarding(false);
  };

  const handleRemove = async (id: string) => {
    await markAsConsumed(id);
    toast.success('Item marked as used!', {
      description: 'Great job reducing waste!',
    });
  };

  // Calculate urgent foods from database items
  const urgentFoods = items.filter(item => {
    const status = getFreshnessStatus(item.expiration_date);
    return status.daysLeft >= 0 && status.daysLeft <= 2;
  });

  const handleScan = () => {
    setIsLoading(true);
    // Simulate loading state for demo
    setTimeout(() => setIsLoading(false), 1500);
  };

  const scrollToUpload = () => {
    document.querySelector('[data-upload]')?.scrollIntoView({ behavior: 'smooth' });
  };

  // Show onboarding wizard for logged-in users with empty inventory
  if (user && showOnboarding) {
    return (
      <div className="container px-4 py-8">
        <OnboardingWizard onComplete={handleOnboardingComplete} />
      </div>
    );
  }

  return (
    <div className="container px-4 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column - Inventory */}
        <div className="lg:col-span-2 space-y-6">
          {/* Urgent Items Alert */}
          {urgentFoods.length > 0 && (
            <div className="flex items-center gap-3 p-4 rounded-xl bg-expiring-soon/10 border border-expiring-soon/20">
              <AlertTriangle className="w-5 h-5 text-expiring-soon shrink-0" />
              <p className="text-sm text-foreground">
                <span className="font-semibold">{urgentFoods.length} items</span> need your attention before they expire!
              </p>
            </div>
          )}

          {/* Food Inventory */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Package className="w-5 h-5 text-primary" />
                <h2 className="text-lg font-bold text-foreground">Your Inventory</h2>
              </div>
              <Badge variant="secondary">{items.length} items</Badge>
            </div>

            {isLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <FoodCardSkeleton key={i} />
                ))}
              </div>
            ) : items.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 stagger-children">
                {items.map((item) => (
                  <FoodItemCard key={item.id} item={item} />
                ))}
              </div>
            ) : (
              <EmptyState type="inventory" onAction={scrollToUpload} />
            )}
          </section>

          {/* Meal Suggestions */}
          <section>
            <div className="flex items-center gap-2 mb-4">
              <Utensils className="w-5 h-5 text-primary" />
              <h2 className="text-lg font-bold text-foreground">Smart Meal Ideas</h2>
            </div>

            {mealSuggestions.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 stagger-children">
                {mealSuggestions.map((meal) => (
                  <MealCard key={meal.id} meal={meal} />
                ))}
              </div>
            ) : (
              <EmptyState type="meals" />
            )}
          </section>
        </div>

        {/* Right Column - Sidebar */}
        <div className="space-y-6">
          <div data-upload>
            <PhotoUpload onScan={handleScan} />
          </div>
          <StatsCard stats={legacyStats} />
          <PrivacyBadge variant="full" />
        </div>
      </div>
    </div>
  );
}
