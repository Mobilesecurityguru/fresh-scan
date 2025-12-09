import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowRight, Sparkles, TrendingDown, Shield } from 'lucide-react';
import { PrivacyBadge } from './PrivacyBadge';
import { useAuth } from '@/hooks/useAuth';

interface HeroSectionProps {
  onGetStarted: () => void;
}

export function HeroSection({ onGetStarted }: HeroSectionProps) {
  const { user } = useAuth();
  return (
    <section id="hero" className="relative overflow-hidden py-12 md:py-20">
      {/* Background decoration */}
      <div className="absolute inset-0 -z-10">
        <div className="absolute top-20 left-10 w-72 h-72 bg-fresh/20 rounded-full blur-3xl" />
        <div className="absolute bottom-10 right-10 w-96 h-96 bg-savings/10 rounded-full blur-3xl" />
      </div>

      <div className="container px-4">
        <div className="max-w-3xl mx-auto text-center stagger-children">
          <div className="flex items-center justify-center gap-3 mb-6">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium">
              <Sparkles className="w-4 h-4" />
              AI-Powered Food Tracking
            </div>
            <PrivacyBadge variant="inline" />
          </div>

          <h1 className="text-4xl md:text-6xl font-extrabold text-foreground leading-tight mb-6">
            Never Waste
            <span className="block text-gradient-fresh">Food Again</span>
          </h1>

          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-8">
            Snap a photo of your groceries. Our AI identifies every item, predicts freshness, 
            and helps you eat everything before it spoils. 
            <span className="font-semibold text-foreground"> Save money. Reduce waste. Eat better.</span>
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12">
            {user ? (
              <Button variant="hero" onClick={onGetStarted}>
                Go to Dashboard
                <ArrowRight className="w-5 h-5" />
              </Button>
            ) : (
              <>
                <Button variant="hero" asChild>
                  <Link to="/auth">
                    Start Tracking Free
                    <ArrowRight className="w-5 h-5" />
                  </Link>
                </Button>
                <Button variant="outline" size="xl" className="rounded-xl" asChild>
                  <Link to="/auth">Sign In</Link>
                </Button>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6 text-sm text-muted-foreground mb-8">
            <div className="flex items-center gap-2">
              <TrendingDown className="w-4 h-4 text-savings" />
              <span>Avg. <strong className="text-foreground">$127</strong> saved/month</span>
            </div>
            <div className="w-px h-4 bg-border hidden sm:block" />
            <div className="flex items-center gap-2">
              <span>🥬</span>
              <span><strong className="text-foreground">85%</strong> less food waste</span>
            </div>
            <div className="w-px h-4 bg-border hidden sm:block" />
            <div className="flex items-center gap-2">
              <span>⚡</span>
              <span><strong className="text-foreground">2 seconds</strong> to scan</span>
            </div>
          </div>

          {/* Privacy Trust Banner */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-muted/50 border border-border text-sm text-muted-foreground">
            <Shield className="w-4 h-4 text-primary" />
            <span>Your data stays private. Always.</span>
          </div>
        </div>
      </div>
    </section>
  );
}
