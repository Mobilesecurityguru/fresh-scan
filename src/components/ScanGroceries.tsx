import { useState, useRef, useCallback } from 'react';
import { Camera, Upload, X, Check, Loader2, Plus, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useFoodInventory } from '@/hooks/useFoodInventory';
import { useToast } from '@/hooks/use-toast';

interface ScannedItem {
  name: string;
  category: string;
  quantity: number;
  unit: string;
  estimated_days_until_expiry: number;
  selected: boolean;
}

interface ScanGroceriesProps {
  onComplete?: () => void;
}

export function ScanGroceries({ onComplete }: ScanGroceriesProps) {
  const [isScanning, setIsScanning] = useState(false);
  const [scannedItems, setScannedItems] = useState<ScannedItem[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { addItem } = useFoodInventory();
  const { toast } = useToast();

  const handleFileSelect = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: 'Invalid file',
        description: 'Please select an image file.',
        variant: 'destructive',
      });
      return;
    }

    // Create preview
    const reader = new FileReader();
    reader.onload = async (e) => {
      const base64 = e.target?.result as string;
      setPreviewUrl(base64);
      await scanImage(base64);
    };
    reader.readAsDataURL(file);
  }, []);

  const scanImage = async (imageBase64: string) => {
    setIsScanning(true);
    setScannedItems([]);

    try {
      const { data, error } = await supabase.functions.invoke('scan-groceries', {
        body: { imageBase64 },
      });

      if (error) throw error;

      if (data.error) {
        toast({
          title: 'Scan failed',
          description: data.error,
          variant: 'destructive',
        });
        return;
      }

      if (data.items && data.items.length > 0) {
        const itemsWithSelection = data.items.map((item: Omit<ScannedItem, 'selected'>) => ({
          ...item,
          selected: true,
        }));
        setScannedItems(itemsWithSelection);
        setShowResults(true);
        toast({
          title: 'Scan complete',
          description: `Found ${data.items.length} item${data.items.length === 1 ? '' : 's'}`,
        });
      } else {
        toast({
          title: 'No items found',
          description: 'Try taking a clearer photo of your groceries.',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Scan error:', error);
      toast({
        title: 'Scan failed',
        description: 'Unable to scan groceries. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsScanning(false);
    }
  };

  const toggleItem = (index: number) => {
    setScannedItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, selected: !item.selected } : item))
    );
  };

  const selectAll = () => {
    setScannedItems((prev) => prev.map((item) => ({ ...item, selected: true })));
  };

  const deselectAll = () => {
    setScannedItems((prev) => prev.map((item) => ({ ...item, selected: false })));
  };

  const addSelectedItems = async () => {
    const selectedItems = scannedItems.filter((item) => item.selected);
    if (selectedItems.length === 0) {
      toast({
        title: 'No items selected',
        description: 'Please select at least one item to add.',
        variant: 'destructive',
      });
      return;
    }

    setIsAdding(true);

    try {
      for (const item of selectedItems) {
        const expirationDate = new Date();
        expirationDate.setDate(expirationDate.getDate() + item.estimated_days_until_expiry);

        await addItem({
          name: item.name,
          category: item.category,
          quantity: item.quantity,
          unit: item.unit,
          expiration_date: expirationDate.toISOString().split('T')[0],
        });
      }

      toast({
        title: 'Items added',
        description: `${selectedItems.length} item${selectedItems.length === 1 ? '' : 's'} added to your inventory.`,
      });

      // Reset state
      setShowResults(false);
      setScannedItems([]);
      setPreviewUrl(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      onComplete?.();
    } catch (error) {
      console.error('Error adding items:', error);
      toast({
        title: 'Error',
        description: 'Some items could not be added. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsAdding(false);
    }
  };

  const resetScan = () => {
    setShowResults(false);
    setScannedItems([]);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const selectedCount = scannedItems.filter((i) => i.selected).length;

  return (
    <>
      <Card className="overflow-hidden">
        <CardContent className="p-0">
          <div className="relative aspect-video bg-muted/50 flex items-center justify-center">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Grocery preview"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="text-center p-8">
                <div className="p-4 rounded-full bg-primary/10 w-fit mx-auto mb-4">
                  <Sparkles className="w-8 h-8 text-primary" />
                </div>
                <h3 className="font-semibold text-foreground mb-2">AI Grocery Scanner</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Snap a photo of your groceries and we'll identify items automatically
                </p>
              </div>
            )}

            {isScanning && (
              <div className="absolute inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center">
                <div className="text-center">
                  <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">Scanning groceries...</p>
                </div>
              </div>
            )}
          </div>

          <div className="p-4 flex gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileSelect}
              className="hidden"
            />
            <Button
              variant="hero"
              className="flex-1"
              onClick={() => fileInputRef.current?.click()}
              disabled={isScanning}
            >
              <Camera className="w-4 h-4 mr-2" />
              {previewUrl ? 'Scan Again' : 'Scan Groceries'}
            </Button>
            {previewUrl && (
              <Button variant="outline" onClick={resetScan} disabled={isScanning}>
                <X className="w-4 h-4" />
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <Dialog open={showResults} onOpenChange={setShowResults}>
        <DialogContent className="sm:max-w-[500px] max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Check className="w-5 h-5 text-primary" />
              Groceries Detected
            </DialogTitle>
            <DialogDescription>
              Select items to add to your inventory. Expiration dates are estimated based on
              typical shelf life.
            </DialogDescription>
          </DialogHeader>

          <div className="flex items-center justify-between py-2 border-b">
            <span className="text-sm text-muted-foreground">
              {selectedCount} of {scannedItems.length} selected
            </span>
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={selectAll}>
                Select All
              </Button>
              <Button variant="ghost" size="sm" onClick={deselectAll}>
                Deselect
              </Button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2 py-2">
            {scannedItems.map((item, index) => (
              <div
                key={index}
                className={`flex items-center gap-3 p-3 rounded-lg border transition-colors cursor-pointer ${
                  item.selected ? 'bg-primary/5 border-primary/20' : 'bg-muted/30'
                }`}
                onClick={() => toggleItem(index)}
              >
                <Checkbox checked={item.selected} onCheckedChange={() => toggleItem(index)} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-foreground">{item.name}</span>
                    <Badge variant="secondary" className="text-xs">
                      {item.category}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1">
                    <span>
                      {item.quantity} {item.unit}
                      {item.quantity > 1 && item.unit === 'item' ? 's' : ''}
                    </span>
                    <span>•</span>
                    <span>~{item.estimated_days_until_expiry} days shelf life</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex gap-3 pt-4 border-t">
            <Button variant="outline" className="flex-1" onClick={() => setShowResults(false)}>
              Cancel
            </Button>
            <Button
              variant="hero"
              className="flex-1"
              onClick={addSelectedItems}
              disabled={isAdding || selectedCount === 0}
            >
              {isAdding ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Adding...
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4 mr-2" />
                  Add {selectedCount} Item{selectedCount !== 1 ? 's' : ''}
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
