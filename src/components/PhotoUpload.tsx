import { useState, useRef } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Camera, Upload, Sparkles, X } from 'lucide-react';
import { toast } from 'sonner';

interface PhotoUploadProps {
  onScan: () => void;
}

export function PhotoUpload({ onScan }: PhotoUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  const handleAnalyze = () => {
    setIsAnalyzing(true);
    
    setTimeout(() => {
      setIsAnalyzing(false);
      setPreview(null);
      onScan();
      toast.success('Groceries detected!', {
        description: '6 items added to your inventory',
      });
    }, 2000);
  };

  const clearPreview = () => {
    setPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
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
                  <Sparkles className="w-4 h-4 animate-pulse" />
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
  );
}
