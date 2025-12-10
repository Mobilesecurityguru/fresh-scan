import { useState, useRef } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Camera, Upload, Sparkles, X, Check, Loader2, Plus, Minus, Pencil } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useFoodInventory } from '@/hooks/useFoodInventory';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';

interface ScannedItem {
  name: string;
  category: string;
  quantity: number;
  unit: string;
  estimated_days_until_expiry: number;
  selected: boolean;
}

interface PhotoUploadProps {
  onScan?: () => void;
}

export function PhotoUpload({ onScan }: PhotoUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [scannedItems, setScannedItems] = useState<ScannedItem[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { addItem } = useFoodInventory();

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
      handleFile(file);
    }
  };

  const handleFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      setPreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFile(file);
    }
  };

  const handleAnalyze = async () => {
    if (!preview) return;
    
    setIsAnalyzing(true);
    setScannedItems([]);

    try {
      const { data, error } = await supabase.functions.invoke('scan-groceries', {
        body: { imageBase64: preview },
      });

      if (error) throw error;

      if (data.error) {
        toast.error('Scan failed', {
          description: data.error,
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
        toast.success('Scan complete', {
          description: `Found ${data.items.length} item${data.items.length === 1 ? '' : 's'}`,
        });
      } else {
        toast.error('No items found', {
          description: 'Try taking a clearer photo of your groceries.',
        });
      }
    } catch (error) {
      console.error('Scan error:', error);
      toast.error('Scan failed', {
        description: 'Unable to scan groceries. Please try again.',
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const toggleItem = (index: number) => {
    setScannedItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, selected: !item.selected } : item))
    );
  };

  const updateItemField = (index: number, field: keyof ScannedItem, value: string | number) => {
    setScannedItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  };

  const adjustQuantity = (index: number, delta: number) => {
    setScannedItems((prev) =>
      prev.map((item, i) => {
        if (i === index) {
          const newQty = Math.max(1, item.quantity + delta);
          return { ...item, quantity: newQty };
        }
        return item;
      })
    );
  };

  const adjustDays = (index: number, delta: number) => {
    setScannedItems((prev) =>
      prev.map((item, i) => {
        if (i === index) {
          const newDays = Math.max(1, item.estimated_days_until_expiry + delta);
          return { ...item, estimated_days_until_expiry: newDays };
        }
        return item;
      })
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
      toast.error('No items selected', {
        description: 'Please select at least one item to add.',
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

      toast.success('Items added', {
        description: `${selectedItems.length} item${selectedItems.length === 1 ? '' : 's'} added to your inventory.`,
      });

      // Reset state
      setShowResults(false);
      setScannedItems([]);
      setPreview(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      onScan?.();
    } catch (error) {
      console.error('Error adding items:', error);
      toast.error('Error', {
        description: 'Some items could not be added. Please try again.',
      });
    } finally {
      setIsAdding(false);
    }
  };

  const clearPreview = () => {
    setPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const selectedCount = scannedItems.filter((i) => i.selected).length;

  return (
    <>
      <Card variant="glass" className="overflow-hidden">
        <CardContent className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <Camera className="w-5 h-5 text-primary" />
            <h2 className="text-lg font-bold text-foreground">Snap & Track</h2>
          </div>

          {preview ? (
            <div className="relative">
              <img
                src={preview}
                alt="Grocery preview"
                className="w-full h-48 object-cover rounded-xl"
              />
              <Button
                size="icon"
                variant="ghost"
                className="absolute top-2 right-2 bg-background/80 backdrop-blur-sm"
                onClick={clearPreview}
                disabled={isAnalyzing}
              >
                <X className="w-4 h-4" />
              </Button>
              
              <Button
                variant="fresh"
                className="w-full mt-4"
                onClick={handleAnalyze}
                disabled={isAnalyzing}
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Identify Groceries
                  </>
                )}
              </Button>
            </div>
          ) : (
            <div
              className={`
                relative border-2 border-dashed rounded-xl p-8 text-center
                transition-all duration-200 cursor-pointer
                ${isDragging 
                  ? 'border-primary bg-primary/5 scale-[1.02]' 
                  : 'border-border hover:border-primary/50 hover:bg-secondary/50'
                }
              `}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={handleFileInput}
              />
              
              <div className="flex flex-col items-center gap-3">
                <div className="p-4 rounded-full bg-primary/10">
                  <Upload className="w-8 h-8 text-primary" />
                </div>
                <div>
                  <p className="font-semibold text-foreground">
                    Drop your grocery photo
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">
                    or click to take a picture
                  </p>
                </div>
              </div>
            </div>
          )}

          <p className="text-xs text-muted-foreground text-center mt-4">
            AI-powered recognition identifies items and sets freshness timers automatically
          </p>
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
                className={`p-3 rounded-lg border transition-colors ${
                  item.selected ? 'bg-primary/5 border-primary/20' : 'bg-muted/30'
                }`}
              >
                <div className="flex items-start gap-3">
                  <Checkbox 
                    checked={item.selected} 
                    onCheckedChange={() => toggleItem(index)}
                    className="mt-1"
                  />
                  <div className="flex-1 min-w-0 space-y-2">
                    {/* Editable name row */}
                    <div className="flex items-center gap-2">
                      <Input
                        value={item.name}
                        onChange={(e) => updateItemField(index, 'name', e.target.value)}
                        className="h-8 text-sm font-medium flex-1"
                        onClick={(e) => e.stopPropagation()}
                      />
                      <Badge variant="secondary" className="text-xs shrink-0">
                        {item.category}
                      </Badge>
                    </div>
                    
                    {/* Quantity and days controls */}
                    <div className="flex items-center gap-4 flex-wrap">
                      {/* Quantity control */}
                      <div className="flex items-center gap-1">
                        <span className="text-xs text-muted-foreground mr-1">Qty:</span>
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-6 w-6"
                          onClick={(e) => {
                            e.stopPropagation();
                            adjustQuantity(index, -1);
                          }}
                        >
                          <Minus className="w-3 h-3" />
                        </Button>
                        <Input
                          type="number"
                          min={1}
                          value={item.quantity}
                          onChange={(e) => updateItemField(index, 'quantity', Math.max(1, parseInt(e.target.value) || 1))}
                          className="h-6 w-12 text-center text-xs px-1"
                          onClick={(e) => e.stopPropagation()}
                        />
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-6 w-6"
                          onClick={(e) => {
                            e.stopPropagation();
                            adjustQuantity(index, 1);
                          }}
                        >
                          <Plus className="w-3 h-3" />
                        </Button>
                        <span className="text-xs text-muted-foreground ml-1">{item.unit}{item.quantity > 1 && item.unit === 'item' ? 's' : ''}</span>
                      </div>
                      
                      {/* Days until expiry control */}
                      <div className="flex items-center gap-1">
                        <span className="text-xs text-muted-foreground mr-1">Expires in:</span>
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-6 w-6"
                          onClick={(e) => {
                            e.stopPropagation();
                            adjustDays(index, -1);
                          }}
                        >
                          <Minus className="w-3 h-3" />
                        </Button>
                        <Input
                          type="number"
                          min={1}
                          value={item.estimated_days_until_expiry}
                          onChange={(e) => updateItemField(index, 'estimated_days_until_expiry', Math.max(1, parseInt(e.target.value) || 1))}
                          className="h-6 w-12 text-center text-xs px-1"
                          onClick={(e) => e.stopPropagation()}
                        />
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-6 w-6"
                          onClick={(e) => {
                            e.stopPropagation();
                            adjustDays(index, 1);
                          }}
                        >
                          <Plus className="w-3 h-3" />
                        </Button>
                        <span className="text-xs text-muted-foreground ml-1">days</span>
                      </div>
                    </div>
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