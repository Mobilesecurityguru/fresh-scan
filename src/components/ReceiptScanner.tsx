import { useState, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Receipt, Upload, Loader2, Check, X, Camera } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';

interface ScannedItem {
  name: string;
  quantity: number;
  price?: number;
  category: string;
  selected: boolean;
  expirationDays: number;
}

interface ReceiptScannerProps {
  onItemsAdded?: () => void;
}

export function ReceiptScanner({ onItemsAdded }: ReceiptScannerProps) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [adding, setAdding] = useState(false);
  const [items, setItems] = useState<ScannedItem[]>([]);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Create preview
    const reader = new FileReader();
    reader.onload = (event) => {
      setPreviewUrl(event.target?.result as string);
    };
    reader.readAsDataURL(file);

    // Scan receipt
    await scanReceipt(file);
  };

  const scanReceipt = async (file: File) => {
    setScanning(true);
    setItems([]);

    try {
      // Convert to base64
      const base64 = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.readAsDataURL(file);
      });

      const { data, error } = await supabase.functions.invoke('scan-receipt', {
        body: { imageBase64: base64 },
      });

      if (error) throw error;

      if (data.items && data.items.length > 0) {
        // Add default expiration days based on category
        const itemsWithDefaults = data.items.map((item: any) => ({
          ...item,
          selected: true,
          expirationDays: getDefaultExpirationDays(item.category),
        }));
        setItems(itemsWithDefaults);
        toast.success(`Found ${data.items.length} items on receipt`);
      } else {
        toast.error('No items found on receipt. Try a clearer image.');
      }
    } catch (err: any) {
      console.error('Error scanning receipt:', err);
      if (err.message?.includes('429') || err.message?.includes('Rate limit')) {
        toast.error('Rate limit exceeded. Please try again later.');
      } else if (err.message?.includes('402')) {
        toast.error('AI credits exhausted. Please add credits.');
      } else {
        toast.error('Failed to scan receipt');
      }
    } finally {
      setScanning(false);
    }
  };

  const getDefaultExpirationDays = (category: string): number => {
    const defaults: Record<string, number> = {
      'Produce': 7,
      'Dairy': 14,
      'Meat': 5,
      'Seafood': 3,
      'Bakery': 5,
      'Frozen': 90,
      'Pantry': 180,
      'Beverages': 30,
      'Condiments': 180,
      'Snacks': 60,
      'Other': 14,
    };
    return defaults[category] || 14;
  };

  const toggleItem = (index: number) => {
    setItems(prev => prev.map((item, i) => 
      i === index ? { ...item, selected: !item.selected } : item
    ));
  };

  const updateItem = (index: number, updates: Partial<ScannedItem>) => {
    setItems(prev => prev.map((item, i) => 
      i === index ? { ...item, ...updates } : item
    ));
  };

  const addSelectedItems = async () => {
    if (!user) return;

    const selectedItems = items.filter(i => i.selected);
    if (selectedItems.length === 0) {
      toast.error('No items selected');
      return;
    }

    setAdding(true);
    try {
      const today = new Date();
      const itemsToInsert = selectedItems.map(item => {
        const expirationDate = new Date(today);
        expirationDate.setDate(expirationDate.getDate() + item.expirationDays);
        
        return {
          user_id: user.id,
          name: item.name,
          category: item.category,
          quantity: item.quantity,
          price: item.price || null,
          expiration_date: expirationDate.toISOString().split('T')[0],
          purchase_date: today.toISOString().split('T')[0],
        };
      });

      const { error } = await supabase.from('food_inventory').insert(itemsToInsert);
      if (error) throw error;

      toast.success(`Added ${selectedItems.length} items to inventory`);
      setOpen(false);
      setItems([]);
      setPreviewUrl(null);
      onItemsAdded?.();
    } catch (err) {
      console.error('Error adding items:', err);
      toast.error('Failed to add items');
    } finally {
      setAdding(false);
    }
  };

  const reset = () => {
    setItems([]);
    setPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  if (!user) return null;

  const selectedCount = items.filter(i => i.selected).length;

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
      setOpen(isOpen);
      if (!isOpen) reset();
    }}>
      <DialogTrigger asChild>
        <Card variant="glass" className="cursor-pointer hover:bg-background/60 transition-colors">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Receipt className="w-5 h-5 text-primary" />
              Scan Receipt
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Bulk import groceries from store receipts
            </p>
          </CardContent>
        </Card>
      </DialogTrigger>

      <DialogContent className="sm:max-w-lg max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Receipt className="w-5 h-5" />
            Receipt Scanner
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-hidden flex flex-col gap-4">
          {/* Upload Section */}
          {items.length === 0 && (
            <div className="space-y-4">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileSelect}
                className="hidden"
              />

              {previewUrl && !scanning && (
                <div className="relative aspect-[3/4] max-h-48 mx-auto rounded-lg overflow-hidden bg-muted">
                  <img
                    src={previewUrl}
                    alt="Receipt preview"
                    className="w-full h-full object-contain"
                  />
                </div>
              )}

              {scanning ? (
                <div className="flex flex-col items-center justify-center py-12">
                  <Loader2 className="w-10 h-10 animate-spin text-primary mb-3" />
                  <p className="text-sm text-muted-foreground">Analyzing receipt...</p>
                  <p className="text-xs text-muted-foreground mt-1">This may take a moment</p>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <Button
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full gap-2"
                    size="lg"
                  >
                    <Camera className="w-5 h-5" />
                    Take Photo of Receipt
                  </Button>
                  <Button
                    onClick={() => fileInputRef.current?.click()}
                    variant="outline"
                    className="w-full gap-2"
                  >
                    <Upload className="w-4 h-4" />
                    Upload Image
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* Items List */}
          {items.length > 0 && (
            <>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">
                  {selectedCount} of {items.length} items selected
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={reset}
                >
                  Scan Another
                </Button>
              </div>

              <ScrollArea className="flex-1 -mx-6 px-6">
                <div className="space-y-2">
                  {items.map((item, index) => (
                    <div
                      key={index}
                      className={`flex items-start gap-3 p-3 rounded-lg border transition-colors ${
                        item.selected 
                          ? 'bg-primary/5 border-primary/20' 
                          : 'bg-muted/50 border-border/50 opacity-60'
                      }`}
                    >
                      <Checkbox
                        checked={item.selected}
                        onCheckedChange={() => toggleItem(index)}
                        className="mt-1"
                      />
                      <div className="flex-1 space-y-2">
                        <div className="flex items-center justify-between">
                          <Input
                            value={item.name}
                            onChange={(e) => updateItem(index, { name: e.target.value })}
                            className="h-8 text-sm font-medium"
                          />
                        </div>
                        <div className="flex gap-2">
                          <div className="flex-1">
                            <Label className="text-xs text-muted-foreground">Qty</Label>
                            <Input
                              type="number"
                              value={item.quantity}
                              onChange={(e) => updateItem(index, { quantity: parseInt(e.target.value) || 1 })}
                              className="h-7 text-xs"
                              min={1}
                            />
                          </div>
                          <div className="flex-1">
                            <Label className="text-xs text-muted-foreground">Price</Label>
                            <Input
                              type="number"
                              step="0.01"
                              value={item.price || ''}
                              onChange={(e) => updateItem(index, { price: parseFloat(e.target.value) || undefined })}
                              className="h-7 text-xs"
                              placeholder="$"
                            />
                          </div>
                          <div className="flex-1">
                            <Label className="text-xs text-muted-foreground">Expires in</Label>
                            <div className="flex items-center gap-1">
                              <Input
                                type="number"
                                value={item.expirationDays}
                                onChange={(e) => updateItem(index, { expirationDays: parseInt(e.target.value) || 7 })}
                                className="h-7 text-xs"
                                min={1}
                              />
                              <span className="text-xs text-muted-foreground">days</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>

              <Button
                onClick={addSelectedItems}
                disabled={adding || selectedCount === 0}
                className="w-full gap-2"
                size="lg"
              >
                {adding ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Check className="w-4 h-4" />
                )}
                Add {selectedCount} Items to Inventory
              </Button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
