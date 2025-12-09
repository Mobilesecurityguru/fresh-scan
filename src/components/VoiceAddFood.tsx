import { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Mic, MicOff, Loader2, Check, X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useFoodInventory } from '@/hooks/useFoodInventory';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';
import { addDays, format } from 'date-fns';

interface ParsedFoodItem {
  name: string;
  quantity: number;
  unit: string;
  expiryDays: number;
}

// Default expiry days based on common food types
const getDefaultExpiryDays = (name: string): number => {
  const lowerName = name.toLowerCase();
  if (lowerName.includes('milk') || lowerName.includes('yogurt')) return 7;
  if (lowerName.includes('bread')) return 5;
  if (lowerName.includes('cheese')) return 14;
  if (lowerName.includes('meat') || lowerName.includes('chicken') || lowerName.includes('fish')) return 3;
  if (lowerName.includes('egg')) return 21;
  if (lowerName.includes('apple') || lowerName.includes('orange')) return 14;
  if (lowerName.includes('banana')) return 5;
  if (lowerName.includes('lettuce') || lowerName.includes('spinach')) return 5;
  if (lowerName.includes('tomato')) return 7;
  if (lowerName.includes('carrot') || lowerName.includes('potato')) return 21;
  return 7; // Default
};

// Parse spoken text into food items
const parseSpokenText = (text: string): ParsedFoodItem[] => {
  const items: ParsedFoodItem[] = [];
  
  // Split by common separators
  const parts = text.split(/,|and|\band\b/i).map(p => p.trim()).filter(Boolean);
  
  for (const part of parts) {
    // Try to extract quantity and unit
    const quantityMatch = part.match(/^(\d+)\s*(pounds?|lbs?|ounces?|oz|gallons?|liters?|cups?|packs?|dozen|bottles?|bags?|boxes?|cans?)?\s*(?:of\s+)?(.+)/i);
    
    if (quantityMatch) {
      const quantity = parseInt(quantityMatch[1]) || 1;
      const unit = quantityMatch[2]?.toLowerCase() || 'item';
      const name = quantityMatch[3].trim();
      
      items.push({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        quantity,
        unit: unit.replace(/s$/, ''), // Remove plural
        expiryDays: getDefaultExpiryDays(name)
      });
    } else if (part.length > 1) {
      // Just a name without quantity
      items.push({
        name: part.charAt(0).toUpperCase() + part.slice(1),
        quantity: 1,
        unit: 'item',
        expiryDays: getDefaultExpiryDays(part)
      });
    }
  }
  
  return items;
};

export function VoiceAddFood() {
  const { user } = useAuth();
  const { addItem } = useFoodInventory();
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [parsedItems, setParsedItems] = useState<ParsedFoodItem[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        } 
      });
      
      // Try to use a supported mime type
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') 
        ? 'audio/webm' 
        : MediaRecorder.isTypeSupported('audio/mp4')
          ? 'audio/mp4'
          : 'audio/wav';
      
      mediaRecorderRef.current = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];
      
      mediaRecorderRef.current.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };
      
      mediaRecorderRef.current.onstop = async () => {
        const audioBlob = new Blob(chunksRef.current, { type: mimeType });
        stream.getTracks().forEach(track => track.stop());
        await processAudio(audioBlob, mimeType);
      };
      
      mediaRecorderRef.current.start();
      setIsRecording(true);
      setTranscript('');
      setParsedItems([]);
      
    } catch (error) {
      console.error('Error starting recording:', error);
      toast.error('Could not access microphone. Please check permissions.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const processAudio = async (audioBlob: Blob, mimeType: string) => {
    setIsProcessing(true);
    
    try {
      // Convert blob to base64
      const reader = new FileReader();
      const base64Promise = new Promise<string>((resolve, reject) => {
        reader.onloadend = () => {
          const base64 = (reader.result as string).split(',')[1];
          resolve(base64);
        };
        reader.onerror = reject;
      });
      reader.readAsDataURL(audioBlob);
      
      const base64Audio = await base64Promise;
      
      // Send to transcription function
      const { data, error } = await supabase.functions.invoke('transcribe-voice', {
        body: { audio: base64Audio, mimeType }
      });
      
      if (error) throw error;
      
      if (data.error) {
        throw new Error(data.error);
      }
      
      const text = data.text?.trim();
      if (!text) {
        toast.info('No speech detected. Try again.');
        return;
      }
      
      setTranscript(text);
      const items = parseSpokenText(text);
      setParsedItems(items);
      
      if (items.length === 0) {
        toast.info('Could not parse any food items. Try saying something like "2 pounds of chicken, 1 gallon of milk"');
      }
      
    } catch (error) {
      console.error('Error processing audio:', error);
      toast.error('Failed to process voice input');
    } finally {
      setIsProcessing(false);
    }
  };

  const addAllItems = async () => {
    if (!user || parsedItems.length === 0) return;
    
    setIsAdding(true);
    
    try {
      for (const item of parsedItems) {
        const expirationDate = format(addDays(new Date(), item.expiryDays), 'yyyy-MM-dd');
        
        await addItem({
          name: item.name,
          quantity: item.quantity,
          unit: item.unit,
          expiration_date: expirationDate,
          storage_location: 'fridge' // Default to fridge for voice-added items
        });
      }
      
      toast.success(`Added ${parsedItems.length} item${parsedItems.length > 1 ? 's' : ''} to inventory!`);
      setTranscript('');
      setParsedItems([]);
      
    } catch (error) {
      console.error('Error adding items:', error);
      toast.error('Failed to add some items');
    } finally {
      setIsAdding(false);
    }
  };

  const removeItem = (index: number) => {
    setParsedItems(prev => prev.filter((_, i) => i !== index));
  };

  const clearAll = () => {
    setTranscript('');
    setParsedItems([]);
  };

  if (!user) return null;

  return (
    <Card className="border-border/50">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Mic className="h-5 w-5 text-primary" />
          Voice Add
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col items-center gap-4">
          <Button
            size="lg"
            variant={isRecording ? "destructive" : "default"}
            className={`rounded-full w-16 h-16 ${isRecording ? 'animate-pulse' : ''}`}
            onClick={isRecording ? stopRecording : startRecording}
            disabled={isProcessing}
          >
            {isProcessing ? (
              <Loader2 className="h-6 w-6 animate-spin" />
            ) : isRecording ? (
              <MicOff className="h-6 w-6" />
            ) : (
              <Mic className="h-6 w-6" />
            )}
          </Button>
          
          <p className="text-sm text-muted-foreground text-center">
            {isRecording 
              ? 'Listening... Tap to stop' 
              : isProcessing 
                ? 'Processing...'
                : 'Tap to speak your groceries'}
          </p>
        </div>

        {transcript && (
          <div className="p-3 rounded-lg bg-muted/50 border border-border/30">
            <p className="text-sm text-muted-foreground mb-1">You said:</p>
            <p className="text-sm font-medium">"{transcript}"</p>
          </div>
        )}

        {parsedItems.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium">Parsed items:</p>
              <Button variant="ghost" size="sm" onClick={clearAll} className="h-7 text-xs">
                Clear
              </Button>
            </div>
            
            <div className="flex flex-wrap gap-2">
              {parsedItems.map((item, index) => (
                <Badge 
                  key={index} 
                  variant="secondary" 
                  className="flex items-center gap-1 py-1.5 px-3"
                >
                  <span>{item.quantity} {item.unit} {item.name}</span>
                  <button 
                    onClick={() => removeItem(index)}
                    className="ml-1 hover:text-destructive"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
            
            <Button 
              onClick={addAllItems} 
              disabled={isAdding}
              className="w-full gap-2"
            >
              {isAdding ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Check className="h-4 w-4" />
              )}
              Add {parsedItems.length} item{parsedItems.length > 1 ? 's' : ''} to Inventory
            </Button>
          </div>
        )}

        <p className="text-xs text-muted-foreground text-center">
          Try: "2 pounds of chicken, 1 gallon of milk, and 6 eggs"
        </p>
      </CardContent>
    </Card>
  );
}
