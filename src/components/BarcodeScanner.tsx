import { useState, useEffect, useRef } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Scan, Camera, X, Loader2, Package, Check } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';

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
}

interface BarcodeScannerProps {
  onItemAdded?: () => void;
}

export function BarcodeScanner({ onItemAdded }: BarcodeScannerProps) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [loading, setLoading] = useState(false);
  const [adding, setAdding] = useState(false);
  const [manualBarcode, setManualBarcode] = useState('');
  const [product, setProduct] = useState<ProductInfo | null>(null);
  const [expirationDate, setExpirationDate] = useState('');
  const [quantity, setQuantity] = useState(1);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    return () => {
      stopScanner();
    };
  }, []);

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

  const lookupBarcode = async (barcode: string) => {
    setLoading(true);
    setProduct(null);

    try {
      const { data, error } = await supabase.functions.invoke('lookup-barcode', {
        body: { barcode },
      });

      if (error) throw error;

      if (data.found) {
        setProduct(data);
        // Set default expiration to 7 days from now
        const defaultExpiry = new Date();
        defaultExpiry.setDate(defaultExpiry.getDate() + 7);
        setExpirationDate(defaultExpiry.toISOString().split('T')[0]);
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
        calories: product.calories || null,
        protein: product.protein || null,
        carbs: product.carbs || null,
        fat: product.fat || null,
        fiber: product.fiber || null,
        serving_size: product.serving_size || null,
        notes: product.brand ? `Brand: ${product.brand}` : null,
      });

      if (error) throw error;

      toast.success(`Added ${product.name} to inventory`);
      setOpen(false);
      setProduct(null);
      setManualBarcode('');
      onItemAdded?.();
    } catch (err) {
      console.error('Error adding item:', err);
      toast.error('Failed to add item to inventory');
    } finally {
      setAdding(false);
    }
  };

  const handleClose = () => {
    stopScanner();
    setOpen(false);
    setProduct(null);
    setManualBarcode('');
  };

  if (!user) return null;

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

      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Scan className="w-5 h-5" />
            Barcode Scanner
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {!product && !loading && (
            <>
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
                  <h3 className="font-semibold text-foreground">{product.name}</h3>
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

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    setProduct(null);
                    setManualBarcode('');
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
                }}
              >
                Try Another Barcode
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
