import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  Camera, 
  Barcode, 
  Receipt, 
  Mic, 
  PenLine, 
  ArrowRight, 
  Sparkles,
  ChevronLeft,
  Leaf
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { PhotoUpload } from './PhotoUpload';
import { BarcodeScanner } from './BarcodeScanner';
import { ReceiptScanner } from './ReceiptScanner';
import { VoiceAddFood } from './VoiceAddFood';
import { AddFoodDialog } from './AddFoodDialog';

type InputMethod = 'photo' | 'barcode' | 'receipt' | 'voice' | 'manual';
type WizardStep = 'welcome' | 'choose-method' | 'capture' | 'complete';

interface OnboardingWizardProps {
  onComplete: () => void;
}

const inputMethods = [
  {
    id: 'photo' as InputMethod,
    icon: Camera,
    title: 'Photo Scan',
    description: 'Take a photo of your groceries and AI will identify them',
    recommended: true,
  },
  {
    id: 'barcode' as InputMethod,
    icon: Barcode,
    title: 'Barcode Scanner',
    description: 'Scan product barcodes for instant recognition',
  },
  {
    id: 'receipt' as InputMethod,
    icon: Receipt,
    title: 'Receipt Scanner',
    description: 'Scan your grocery receipt to add multiple items',
  },
  {
    id: 'voice' as InputMethod,
    icon: Mic,
    title: 'Voice Input',
    description: 'Say what you bought and we\'ll add it for you',
  },
  {
    id: 'manual' as InputMethod,
    icon: PenLine,
    title: 'Manual Entry',
    description: 'Type in your items manually',
  },
];

export function OnboardingWizard({ onComplete }: OnboardingWizardProps) {
  const [step, setStep] = useState<WizardStep>('welcome');
  const [selectedMethod, setSelectedMethod] = useState<InputMethod | null>(null);
  const [showManualDialog, setShowManualDialog] = useState(false);

  const handleMethodSelect = (method: InputMethod) => {
    setSelectedMethod(method);
    if (method === 'manual') {
      setShowManualDialog(true);
    } else {
      setStep('capture');
    }
  };

  const handleScanComplete = () => {
    setStep('complete');
  };

  const handleBack = () => {
    if (step === 'capture') {
      setStep('choose-method');
      setSelectedMethod(null);
    } else if (step === 'choose-method') {
      setStep('welcome');
    }
  };

  const renderInputMethod = () => {
    switch (selectedMethod) {
      case 'photo':
        return <PhotoUpload onScan={handleScanComplete} />;
      case 'barcode':
        return (
          <Card variant="glass">
            <CardContent className="p-6">
              <BarcodeScanner />
            </CardContent>
          </Card>
        );
      case 'receipt':
        return <ReceiptScanner />;
      case 'voice':
        return <VoiceAddFood />;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4">
      <AnimatePresence mode="wait">
        {step === 'welcome' && (
          <motion.div
            key="welcome"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="text-center max-w-lg"
          >
            <div className="mb-8">
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-primary/10 mb-6">
                <Leaf className="w-10 h-10 text-primary" />
              </div>
              <h1 className="text-3xl font-bold text-foreground mb-3">
                Welcome to FreshTrack
              </h1>
              <p className="text-lg text-muted-foreground">
                Let's stock your digital pantry and start saving food from going to waste.
              </p>
            </div>

            <div className="space-y-4 mb-8">
              <div className="flex items-center gap-3 p-4 rounded-xl bg-secondary/50 text-left">
                <Camera className="w-5 h-5 text-primary shrink-0" />
                <span className="text-sm text-foreground">
                  Snap photos of groceries for instant AI detection
                </span>
              </div>
              <div className="flex items-center gap-3 p-4 rounded-xl bg-secondary/50 text-left">
                <Sparkles className="w-5 h-5 text-primary shrink-0" />
                <span className="text-sm text-foreground">
                  Get smart meal suggestions before food expires
                </span>
              </div>
            </div>

            <Button 
              size="lg" 
              className="gap-2"
              onClick={() => setStep('choose-method')}
            >
              Get Started
              <ArrowRight className="w-4 h-4" />
            </Button>

            <button
              className="block mx-auto mt-4 text-sm text-muted-foreground hover:text-foreground transition-colors"
              onClick={onComplete}
            >
              Skip for now
            </button>
          </motion.div>
        )}

        {step === 'choose-method' && (
          <motion.div
            key="choose-method"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="w-full max-w-2xl"
          >
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold text-foreground mb-2">
                How would you like to add your first items?
              </h2>
              <p className="text-muted-foreground">
                Choose your preferred method to get started
              </p>
            </div>

            <div className="grid gap-3">
              {inputMethods.map((method) => (
                <Card
                  key={method.id}
                  variant="glass"
                  className={`cursor-pointer transition-all hover:scale-[1.02] hover:shadow-lg ${
                    method.recommended ? 'ring-2 ring-primary/50' : ''
                  }`}
                  onClick={() => handleMethodSelect(method.id)}
                >
                  <CardContent className="p-4 flex items-center gap-4">
                    <div className={`p-3 rounded-xl ${
                      method.recommended ? 'bg-primary/20' : 'bg-secondary'
                    }`}>
                      <method.icon className={`w-6 h-6 ${
                        method.recommended ? 'text-primary' : 'text-muted-foreground'
                      }`} />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-foreground">
                          {method.title}
                        </h3>
                        {method.recommended && (
                          <span className="px-2 py-0.5 text-xs font-medium bg-primary/20 text-primary rounded-full">
                            Recommended
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {method.description}
                      </p>
                    </div>
                    <ArrowRight className="w-5 h-5 text-muted-foreground" />
                  </CardContent>
                </Card>
              ))}
            </div>

            <button
              className="flex items-center gap-2 mx-auto mt-6 text-sm text-muted-foreground hover:text-foreground transition-colors"
              onClick={() => setStep('welcome')}
            >
              <ChevronLeft className="w-4 h-4" />
              Back
            </button>
          </motion.div>
        )}

        {step === 'capture' && (
          <motion.div
            key="capture"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="w-full max-w-lg"
          >
            <button
              className="flex items-center gap-2 mb-6 text-sm text-muted-foreground hover:text-foreground transition-colors"
              onClick={handleBack}
            >
              <ChevronLeft className="w-4 h-4" />
              Choose different method
            </button>

            {renderInputMethod()}

            <p className="text-center text-sm text-muted-foreground mt-6">
              After adding items, you'll see your full dashboard
            </p>
          </motion.div>
        )}

        {step === 'complete' && (
          <motion.div
            key="complete"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="text-center max-w-md"
          >
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-fresh/20 mb-6">
              <Sparkles className="w-10 h-10 text-fresh" />
            </div>
            <h2 className="text-2xl font-bold text-foreground mb-3">
              You're all set!
            </h2>
            <p className="text-muted-foreground mb-8">
              Your items have been added. Let's see your pantry dashboard!
            </p>
            <Button size="lg" onClick={onComplete}>
              View Dashboard
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      <AddFoodDialog 
        open={showManualDialog} 
        onOpenChange={(open) => {
          setShowManualDialog(open);
          if (!open && selectedMethod === 'manual') {
            setSelectedMethod(null);
          }
        }}
        onSuccess={() => {
          setShowManualDialog(false);
          setStep('complete');
        }}
      />
    </div>
  );
}
