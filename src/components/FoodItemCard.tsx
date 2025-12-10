import { useState } from 'react';
import { format, addDays } from 'date-fns';
import { MoreHorizontal, Check, Trash2, Clock, AlertTriangle, Calendar, Plus, Minus } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { FoodItem, useFoodInventory } from '@/hooks/useFoodInventory';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface FoodItemCardProps {
  item: FoodItem;
}

const categoryEmojis: Record<string, string> = {
  Produce: '🥬',
  Dairy: '🥛',
  Meat: '🥩',
  Seafood: '🐟',
  Bakery: '🍞',
  Frozen: '🧊',
  Pantry: '🥫',
  Beverages: '🥤',
  Condiments: '🧂',
  Snacks: '🍿',
  Other: '📦',
};

const storageLabels: Record<string, { label: string; icon: string }> = {
  fridge: { label: 'Fridge', icon: '🧊' },
  freezer: { label: 'Freezer', icon: '❄️' },
  pantry: { label: 'Pantry', icon: '🗄️' },
  counter: { label: 'Counter', icon: '🍎' },
  cabinet: { label: 'Cabinet', icon: '🚪' },
};

export function FoodItemCard({ item }: FoodItemCardProps) {
  const { markAsConsumed, deleteItem, updateItem, getFreshnessStatus } = useFoodInventory();
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [newExpirationDate, setNewExpirationDate] = useState<Date | undefined>(
    new Date(item.expiration_date)
  );
  const [isUpdating, setIsUpdating] = useState(false);
  const freshness = getFreshnessStatus(item.expiration_date);

  const statusColors: Record<string, string> = {
    expired: 'bg-destructive/10 text-destructive border-destructive/20',
    today: 'bg-destructive/10 text-destructive border-destructive/20',
    tomorrow: 'bg-expiring-soon/10 text-expiring-soon border-expiring-soon/20',
    soon: 'bg-expiring-soon/10 text-expiring-soon border-expiring-soon/20',
    week: 'bg-primary/10 text-primary border-primary/20',
    fresh: 'bg-fresh/10 text-fresh border-fresh/20',
  };

  const cardVariants: Record<string, 'default' | 'fresh' | 'warning' | 'danger'> = {
    expired: 'danger',
    today: 'danger',
    tomorrow: 'warning',
    soon: 'warning',
    week: 'default',
    fresh: 'fresh',
  };

  const emoji = item.category ? categoryEmojis[item.category] || '📦' : '📦';

  const handleUpdateExpiration = async () => {
    if (!newExpirationDate) return;
    
    setIsUpdating(true);
    try {
      await updateItem(item.id, {
        expiration_date: newExpirationDate.toISOString().split('T')[0],
      });
      setShowEditDialog(false);
      toast.success('Expiration date updated');
    } catch (error) {
      toast.error('Failed to update expiration date');
    } finally {
      setIsUpdating(false);
    }
  };

  const extendByDays = (days: number) => {
    const current = newExpirationDate || new Date(item.expiration_date);
    setNewExpirationDate(addDays(current, days));
  };

  const handleOpenEdit = () => {
    setNewExpirationDate(new Date(item.expiration_date));
    setShowEditDialog(true);
  };

  return (
    <>
      <Card variant={cardVariants[freshness.status]} className="group hover:shadow-md transition-all">
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 flex-1 min-w-0">
              <div className="text-2xl shrink-0">{emoji}</div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-semibold text-foreground truncate">{item.name}</h3>
                  {item.category && (
                    <Badge variant="secondary" className="text-xs">
                      {item.category}
                    </Badge>
                  )}
                  {item.storage_location && storageLabels[item.storage_location] && (
                    <Badge variant="outline" className="text-xs gap-1">
                      <span>{storageLabels[item.storage_location].icon}</span>
                      {storageLabels[item.storage_location].label}
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-muted-foreground mt-0.5">
                  {item.quantity} {item.unit}
                  {item.quantity > 1 && item.unit === 'item' ? 's' : ''}
                </p>
                <div className="flex items-center gap-1.5 mt-2">
                  {freshness.status === 'expired' || freshness.status === 'today' ? (
                    <AlertTriangle className="w-3.5 h-3.5" />
                  ) : (
                    <Clock className="w-3.5 h-3.5" />
                  )}
                  <span
                    className={cn(
                      'text-xs font-medium px-2 py-0.5 rounded-full border',
                      statusColors[freshness.status]
                    )}
                  >
                    {freshness.label}
                  </span>
                </div>
                {item.notes && (
                  <p className="text-xs text-muted-foreground mt-2 line-clamp-2">{item.notes}</p>
                )}
              </div>
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <MoreHorizontal className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="bg-popover">
                <DropdownMenuItem onClick={handleOpenEdit}>
                  <Calendar className="w-4 h-4 mr-2" />
                  Edit Expiration
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => markAsConsumed(item.id)}>
                  <Check className="w-4 h-4 mr-2" />
                  Mark as Consumed
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => deleteItem(item.id)}
                  className="text-destructive focus:text-destructive"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <div className="flex items-center justify-between mt-3 pt-3 border-t border-border/50">
            <button 
              onClick={handleOpenEdit}
              className="text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              Expires {format(new Date(item.expiration_date), 'MMM d, yyyy')}
            </button>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-xs"
              onClick={() => markAsConsumed(item.id)}
            >
              <Check className="w-3.5 h-3.5 mr-1" />
              Used it
            </Button>
          </div>
        </CardContent>
      </Card>

      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <span className="text-2xl">{emoji}</span>
              Update Expiration
            </DialogTitle>
            <DialogDescription>
              Adjust the freshness date for {item.name}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Quick extend buttons */}
            <div>
              <p className="text-sm font-medium mb-2">Quick Extend</p>
              <div className="flex flex-wrap gap-2">
                {[1, 3, 7, 14, 30].map((days) => (
                  <Button
                    key={days}
                    variant="outline"
                    size="sm"
                    onClick={() => extendByDays(days)}
                    className="flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" />
                    {days}d
                  </Button>
                ))}
              </div>
            </div>

            {/* Calendar picker */}
            <div>
              <p className="text-sm font-medium mb-2">Or Select Date</p>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left font-normal"
                  >
                    <Calendar className="mr-2 h-4 w-4" />
                    {newExpirationDate ? (
                      format(newExpirationDate, 'PPP')
                    ) : (
                      <span className="text-muted-foreground">Pick a date</span>
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <CalendarComponent
                    mode="single"
                    selected={newExpirationDate}
                    onSelect={setNewExpirationDate}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>

            {/* Preview */}
            {newExpirationDate && (
              <div className="bg-muted/50 rounded-lg p-3">
                <p className="text-sm text-muted-foreground">New expiration date:</p>
                <p className="font-semibold text-foreground">
                  {format(newExpirationDate, 'EEEE, MMMM d, yyyy')}
                </p>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleUpdateExpiration} 
              disabled={isUpdating || !newExpirationDate}
            >
              {isUpdating ? 'Updating...' : 'Update'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}