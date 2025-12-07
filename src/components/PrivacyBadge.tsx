import { Shield, Lock, Eye } from 'lucide-react';

interface PrivacyBadgeProps {
  variant?: 'inline' | 'full';
}

export function PrivacyBadge({ variant = 'inline' }: PrivacyBadgeProps) {
  if (variant === 'inline') {
    return (
      <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-medium">
        <Shield className="w-3.5 h-3.5" />
        <span>Privacy-First</span>
      </div>
    );
  }

  return (
    <div className="p-4 rounded-xl bg-card border border-border">
      <div className="flex items-center gap-3 mb-3">
        <div className="p-2 rounded-lg bg-primary/10">
          <Shield className="w-5 h-5 text-primary" />
        </div>
        <h3 className="font-semibold text-foreground">Your Data, Your Control</h3>
      </div>
      
      <div className="space-y-2.5 text-sm text-muted-foreground">
        <div className="flex items-start gap-2">
          <Lock className="w-4 h-4 text-fresh mt-0.5 shrink-0" />
          <span>All food data stays on your device by default</span>
        </div>
        <div className="flex items-start gap-2">
          <Eye className="w-4 h-4 text-fresh mt-0.5 shrink-0" />
          <span>Anonymous aggregate insights — never tied to you</span>
        </div>
        <div className="flex items-start gap-2">
          <Shield className="w-4 h-4 text-fresh mt-0.5 shrink-0" />
          <span>Partner deals without sharing personal info</span>
        </div>
      </div>
    </div>
  );
}
