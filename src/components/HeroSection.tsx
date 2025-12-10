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
    <section id="hero" className="relative py-16 md:py-28">
      {/* Subtle background pattern */}
      <div className="absolute inset-0 -z-10 overflow-hidden">
        {/* Soft gradient base */}
        <div className="absolute inset-0 bg-gradient-to-b from-background via-background to-secondary/30" />
        {/* Minimal decorative circles */}
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-primary/[0.03] rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] bg-accent/[0.03] rounded-full blur-3xl" />
        {/* Subtle grid pattern */}
        <div 
          className="absolute inset-0 opacity-[0.015]"
          style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)`,
            backgroundSize: '32px 32px'
          }}
        />
      </div>

      <div className="container px-4">
        <div className="max-w-3xl mx-auto text-center stagger-children">
          <div className="flex items-center justify-center gap-3 mb-8">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/8 text-primary text-sm font-medium border border-primary/10 transition-colors hover:bg-primary/12">
              <Sparkles className="w-4 h-4" />
              AI-Powered Food Tracking
            </div>
            <PrivacyBadge variant="inline" />
          </div>

          <h1 className="text-4xl md:text-6xl lg:text-7xl font-extrabold text-foreground leading-[1.15] tracking-tight mb-6 pt-1">
            Never Waste
            <span className="block text-gradient-fresh mt-1">Food Again</span>
          </h1>

          <p className="text-lg md:text-xl text-muted-foreground max-w-xl mx-auto mb-10 leading-relaxed">
            Snap a photo of your groceries. Our AI identifies every item, predicts freshness, 
            and helps you eat everything before it spoils.
          </p>
          
          <p className="text-base font-semibold text-foreground mb-10 tracking-wide">
            Save money. Reduce waste. Eat better.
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

          {/* Stats - cleaner minimal cards */}
          <div className="flex flex-wrap items-stretch justify-center gap-4 md:gap-6 mb-10">
            <div className="flex items-center gap-3 px-5 py-3 rounded-xl bg-card border border-border/50 shadow-soft transition-all duration-200 hover:shadow-card hover:border-border">
              <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-savings/10">
                <TrendingDown className="w-4 h-4 text-savings" />
              </div>
              <div className="text-left">
                <p className="text-lg font-bold text-foreground">$127</p>
                <p className="text-xs text-muted-foreground">saved/month</p>
              </div>
            </div>
            <div className="flex items-center gap-3 px-5 py-3 rounded-xl bg-card border border-border/50 shadow-soft transition-all duration-200 hover:shadow-card hover:border-border">
              <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-fresh/10">
                <span className="text-lg">🥬</span>
              </div>
              <div className="text-left">
                <p className="text-lg font-bold text-foreground">85%</p>
                <p className="text-xs text-muted-foreground">less waste</p>
              </div>
            </div>
            <div className="flex items-center gap-3 px-5 py-3 rounded-xl bg-card border border-border/50 shadow-soft transition-all duration-200 hover:shadow-card hover:border-border">
              <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-primary/10">
                <span className="text-lg">⚡</span>
              </div>
              <div className="text-left">
                <p className="text-lg font-bold text-foreground">2 sec</p>
                <p className="text-xs text-muted-foreground">to scan</p>
              </div>
            </div>
          </div>

          {/* Privacy Trust Banner - minimal */}
          <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-muted/40 text-sm text-muted-foreground">
            <Shield className="w-4 h-4 text-primary/70" />
            <span>Your data stays private. Always.</span>
          </div>
        </div>
      </div>
    </section>
  );
}
