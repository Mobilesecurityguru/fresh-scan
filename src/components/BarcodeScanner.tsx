import { useState, useEffect, useRef } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Scan, Camera, X, Loader2, Package, Check, History, Sparkles, Crown } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';
import { addDays, format } from 'date-fns';
import { usePremium } from '@/hooks/usePremium';
import { PremiumPaywall } from '@/components/PremiumPaywall';

interface ProductInfo {
  found: boolean;
  name?: string;
  category?: string;
  image_url?: string;
  serving_size?: string;
  calories?: number;
  protein?: number;
  carbs?: number;
  fat?: number;
  fiber?: number;
  brand?: string;
  fromHistory?: boolean;
  defaultExpiryDays?: number;
  defaultQuantity?: number;
  storageLocation?: string;
  price?: number;
}

interface BarcodeHistoryItem {
  id: string;
  barcode: string;
  name: string;
  category: string | null;
  unit: string;
  default_quantity: number;
  default_expiry_days: number;
  price: number | null;
  storage_location: string;
  scan_count: number;
  last_scanned_at: string;
}

interface BarcodeScannerProps {
  onItemAdded?: () => void;
}

const storageLocations = [
  { value: 'fridge', label: 'Fridge', icon: '🧊' },
  { value: 'freezer', label: 'Freezer', icon: '❄️' },
  { value: 'pantry', label: 'Pantry', icon: '🗄️' },
  { value: 'counter', label: 'Counter', icon: '🍎' },
  { value: 'cabinet', label: 'Cabinet', icon: '🚪' },
];

export function BarcodeScanner({ onItemAdded }: BarcodeScannerProps) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [loading, setLoading] = useState(false);
  const [adding, setAdding] = useState(false);
  const [manualBarcode, setManualBarcode] = useState('');
  const [currentBarcode, setCurrentBarcode] = useState('');
  const [product, setProduct] = useState<ProductInfo | null>(null);
  const [expirationDate, setExpirationDate] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [storageLocation, setStorageLocation] = useState('pantry');
  const [recentScans, setRecentScans] = useState<BarcodeHistoryItem[]>([]);
  const [showPaywall, setShowPaywall] = useState(false);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const { canUseAiFeature, remainingAiUses, incrementAiUsage, openPremiumCheckout, isPremium } = usePremium();

  useEffect(() => {
    if (user && open) {
      fetchRecentScans();
    }
    return () => {
      stopScanner();
    };
  }, [user, open]);

  const fetchRecentScans = async () => {
    if (!user) return;
    
    const { data } = await supabase
      .from('barcode_history')
      .select('*')
      .eq('user_id', user.id)
      .order('last_scanned_at', { ascending: false })
      .limit(5);
    
    if (data) {
      setRecentScans(data as BarcodeHistoryItem[]);
    }
  };

  const stopScanner = async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        scannerRef.current.clear();
      } catch (e) {
        // Scanner might already be stopped
      }
      scannerRef.current = null;
    }
    setScanning(false);
  };

  const startScanner = async () => {
    if (!containerRef.current) return;

    try {
      setScanning(true);
      const html5QrCode = new Html5Qrcode('barcode-reader');
      scannerRef.current = html5QrCode;

      await html5QrCode.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: { width: 250, height: 150 },
        },
        async (decodedText) => {
          await stopScanner();
          lookupBarcode(decodedText);
        },
        () => {}
      );
    } catch (err) {
      console.error('Error starting scanner:', err);
      setScanning(false);
      toast.error('Could not access camera. Try entering the barcode manually.');
    }
  };

  const checkBarcodeHistory = async (barcode: string): Promise<BarcodeHistoryItem | null> => {
    if (!user) return null;
    
    const { data } = await supabase
      .from('barcode_history')
      .select('*')
      .eq('user_id', user.id)
      .eq('barcode', barcode)
      .maybeSingle();
    
    return data as BarcodeHistoryItem | null;
  };

  const lookupBarcode = async (barcode: string) => {
    setLoading(true);
    setProduct(null);
    setCurrentBarcode(barcode);

    try {
      // First check local history (doesn't count as AI usage)
      const historyItem = await checkBarcodeHistory(barcode);
      
      if (historyItem) {
        // Found in history - use saved data (FREE)
        setProduct({
          found: true,
          name: historyItem.name,
          category: historyItem.category || undefined,
          fromHistory: true,
          defaultExpiryDays: historyItem.default_expiry_days,
          defaultQuantity: historyItem.default_quantity,
          storageLocation: historyItem.storage_location,
          price: historyItem.price || undefined,
        });
        
        const defaultExpiry = addDays(new Date(), historyItem.default_expiry_days);
        setExpirationDate(format(defaultExpiry, 'yyyy-MM-dd'));
        setQuantity(historyItem.default_quantity);
        setStorageLocation(historyItem.storage_location);
        
        toast.success('Found in your scan history!', { icon: '📋' });
        setLoading(false);
        return;
      }

      // Not in history - this requires AI/API lookup (counts toward limit)
      if (!canUseAiFeature) {
        setShowPaywall(true);
        setLoading(false);
        return;
      }

      const canProceed = await incrementAiUsage();
      if (!canProceed) {
        setShowPaywall(true);
        setLoading(false);
        return;
      }

      // Not in history, look up online
      const { data, error } = await supabase.functions.invoke('lookup-barcode', {
        body: { barcode },
      });

      if (error) throw error;

      if (data.found) {
        setProduct(data);
        // Set default expiration to 7 days from now
        const defaultExpiry = addDays(new Date(), 7);
        setExpirationDate(format(defaultExpiry, 'yyyy-MM-dd'));
        setQuantity(1);
        setStorageLocation('pantry');
      } else {
        toast.error('Product not found. Try a different barcode.');
        setProduct({ found: false });
      }
    } catch (err) {
      console.error('Error looking up barcode:', err);
      toast.error('Failed to look up barcode');
    } finally {
      setLoading(false);
    }
  };

  const saveToBarcodeHistory = async () => {
    if (!user || !product?.found || !currentBarcode) return;

    const expiryDays = Math.ceil(
      (new Date(expirationDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
    );

    try {
      // Upsert barcode history
      const { error } = await supabase
        .from('barcode_history')
        .upsert({
          user_id: user.id,
          barcode: currentBarcode,
          name: product.name || 'Unknown Product',
          category: product.category || null,
          default_quantity: quantity,
          default_expiry_days: Math.max(1, expiryDays),
          storage_location: storageLocation,
          scan_count: 1,
          last_scanned_at: new Date().toISOString(),
        }, {
          onConflict: 'user_id,barcode',
        });

      if (error) {
        console.error('Error saving to barcode history:', error);
      }
    } catch (err) {
      console.error('Error saving barcode history:', err);
    }
  };

  const updateScanCount = async () => {
    if (!user || !currentBarcode) return;

    try {
      const { data: existing } = await supabase
        .from('barcode_history')
        .select('scan_count')
        .eq('user_id', user.id)
        .eq('barcode', currentBarcode)
        .maybeSingle();

      if (existing) {
        await supabase
          .from('barcode_history')
          .update({
            scan_count: (existing.scan_count || 0) + 1,
            last_scanned_at: new Date().toISOString(),
          })
          .eq('user_id', user.id)
          .eq('barcode', currentBarcode);
      }
    } catch (err) {
      console.error('Error updating scan count:', err);
    }
  };

  const addToInventory = async () => {
    if (!user || !product?.found || !expirationDate) return;

    setAdding(true);
    try {
      const { error } = await supabase.from('food_inventory').insert({
        user_id: user.id,
        name: product.name || 'Unknown Product',
        category: product.category || null,
        image_url: product.image_url || null,
        expiration_date: expirationDate,
        quantity,
        storage_location: storageLocation,
        calories: product.calories || null,
        protein: product.protein || null,
        carbs: product.carbs || null,
        fat: product.fat || null,
        fiber: product.fiber || null,
        serving_size: product.serving_size || null,
        notes: product.brand ? `Brand: ${product.brand}` : null,
      });

      if (error) throw error;

      // Save or update barcode history
      if (product.fromHistory) {
        await updateScanCount();
      } else {
        await saveToBarcodeHistory();
      }

      toast.success(`Added ${product.name} to inventory`);
      setOpen(false);
      setProduct(null);
      setManualBarcode('');
      setCurrentBarcode('');
      onItemAdded?.();
    } catch (err) {
      console.error('Error adding item:', err);
      toast.error('Failed to add item to inventory');
    } finally {
      setAdding(false);
    }
  };

  const handleQuickAdd = (historyItem: BarcodeHistoryItem) => {
    setCurrentBarcode(historyItem.barcode);
    setProduct({
      found: true,
      name: historyItem.name,
      category: historyItem.category || undefined,
      fromHistory: true,
      defaultExpiryDays: historyItem.default_expiry_days,
      defaultQuantity: historyItem.default_quantity,
      storageLocation: historyItem.storage_location,
    });
    
    const defaultExpiry = addDays(new Date(), historyItem.default_expiry_days);
    setExpirationDate(format(defaultExpiry, 'yyyy-MM-dd'));
    setQuantity(historyItem.default_quantity);
    setStorageLocation(historyItem.storage_location);
  };

  const handleClose = () => {
    stopScanner();
    setOpen(false);
    setProduct(null);
    setManualBarcode('');
    setCurrentBarcode('');
  };

  if (!user) return null;

  return (
    <>
    <PremiumPaywall 
      open={showPaywall} 
      onOpenChange={setShowPaywall}
      onUpgrade={openPremiumCheckout}
      remainingUses={remainingAiUses}
    />

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
      if (!isOpen) handleClose();
      else setOpen(true);
    }}>
      <DialogTrigger asChild>
        <Card variant="glass" className="cursor-pointer hover:bg-background/60 transition-colors">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Scan className="w-5 h-5 text-primary" />
              Scan Barcode
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Quickly add items by scanning product barcodes
            </p>
          </CardContent>
        </Card>
      </DialogTrigger>

      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Scan className="w-5 h-5" />
            Barcode Scanner
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {!product && !loading && (
            <>
              {/* Recent Scans */}
              {recentScans.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                    <History className="w-4 h-4" />
                    Recent scans
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {recentScans.map((item) => (
                      <Badge
                        key={item.id}
                        variant="secondary"
                        className="cursor-pointer hover:bg-secondary/80 py-1.5 px-3"
                        onClick={() => handleQuickAdd(item)}
                      >
                        <Sparkles className="w-3 h-3 mr-1.5 text-primary" />
                        {item.name}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {/* Scanner View */}
              <div
                id="barcode-reader"
                ref={containerRef}
                className="w-full aspect-video bg-muted rounded-lg overflow-hidden"
              />

              {!scanning ? (
                <Button onClick={startScanner} className="w-full gap-2">
                  <Camera className="w-4 h-4" />
                  Start Camera
                </Button>
              ) : (
                <Button onClick={stopScanner} variant="outline" className="w-full gap-2">
                  <X className="w-4 h-4" />
                  Stop Camera
                </Button>
              )}

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-border" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-background px-2 text-muted-foreground">Or enter manually</span>
                </div>
              </div>

              <div className="flex gap-2">
                <Input
                  placeholder="Enter barcode number"
                  value={manualBarcode}
                  onChange={(e) => setManualBarcode(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && manualBarcode) {
                      lookupBarcode(manualBarcode);
                    }
                  }}
                />
                <Button
                  onClick={() => lookupBarcode(manualBarcode)}
                  disabled={!manualBarcode}
                >
                  Lookup
                </Button>
              </div>
            </>
          )}

          {loading && (
            <div className="flex flex-col items-center justify-center py-8">
              <Loader2 className="w-8 h-8 animate-spin text-primary mb-2" />
              <p className="text-sm text-muted-foreground">Looking up product...</p>
            </div>
          )}

          {product?.found && (
            <div className="space-y-4">
              <div className="flex gap-4 p-4 bg-muted/50 rounded-lg">
                {product.image_url ? (
                  <img
                    src={product.image_url}
                    alt={product.name}
                    className="w-20 h-20 object-cover rounded-lg"
                  />
                ) : (
                  <div className="w-20 h-20 bg-muted rounded-lg flex items-center justify-center">
                    <Package className="w-8 h-8 text-muted-foreground" />
                  </div>
                )}
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-foreground">{product.name}</h3>
                    {product.fromHistory && (
                      <Badge variant="outline" className="text-xs gap-1">
                        <History className="w-3 h-3" />
                        Saved
                      </Badge>
                    )}
                  </div>
                  {product.brand && (
                    <p className="text-sm text-muted-foreground">{product.brand}</p>
                  )}
                  {product.calories !== undefined && product.calories > 0 && (
                    <p className="text-xs text-muted-foreground mt-1">
                      {product.calories} kcal | P: {product.protein}g | C: {product.carbs}g | F: {product.fat}g
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="expiry">Expiration Date</Label>
                  <Input
                    id="expiry"
                    type="date"
                    value={expirationDate}
                    onChange={(e) => setExpirationDate(e.target.value)}
                    min={new Date().toISOString().split('T')[0]}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="qty">Quantity</Label>
                  <Input
                    id="qty"
                    type="number"
                    value={quantity}
                    onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                    min={1}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Storage Location</Label>
                <Select value={storageLocation} onValueChange={setStorageLocation}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {storageLocations.map((loc) => (
                      <SelectItem key={loc.value} value={loc.value}>
                        <span className="flex items-center gap-2">
                          <span>{loc.icon}</span>
                          <span>{loc.label}</span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    setProduct(null);
                    setManualBarcode('');
                    setCurrentBarcode('');
                  }}
                >
                  Scan Another
                </Button>
                <Button
                  className="flex-1 gap-2"
                  onClick={addToInventory}
                  disabled={adding || !expirationDate}
                >
                  {adding ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                  Add to Inventory
                </Button>
              </div>
            </div>
          )}

          {product && !product.found && (
            <div className="text-center py-4">
              <Package className="w-12 h-12 mx-auto text-muted-foreground mb-2" />
              <p className="text-sm text-muted-foreground mb-4">
                Product not found in database
              </p>
              <Button
                variant="outline"
                onClick={() => {
                  setProduct(null);
                  setManualBarcode('');
                  setCurrentBarcode('');
                }}
              >
                Try Another Barcode
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
    </>
  );
}
