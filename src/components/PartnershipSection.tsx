import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Store, 
  Bell, 
  AlertTriangle, 
  TrendingUp, 
  Users, 
  ShieldCheck,
  ArrowRight,
  Handshake
} from 'lucide-react';
import { Link } from 'react-router-dom';

const partnerBenefits = [
  {
    icon: Bell,
    title: 'Sale Notifications',
    description: 'Alert users when items they own are on sale nearby — drive traffic when it matters most.',
  },
  {
    icon: AlertTriangle,
    title: 'Recall Alerts',
    description: 'Instantly notify affected customers about product recalls. Protect consumers, build trust.',
  },
  {
    icon: TrendingUp,
    title: 'Freshness Analytics',
    description: 'See how your products perform vs competitors. Aggregate data shows which brands stay fresh longest.',
  },
  {
    icon: Users,
    title: 'Reach Health-Conscious Consumers',
    description: 'Connect with users actively reducing waste and eating fresher. Premium, engaged audience.',
  },
];

const potentialPartners = [
  { name: 'Grocery Chains', emoji: '🏪' },
  { name: 'Organic Brands', emoji: '🌱' },
  { name: 'Health Orgs', emoji: '🏥' },
  { name: 'Gov Programs', emoji: '🏛️' },
];

export function PartnershipSection() {
  return (
    <section className="py-16 bg-muted/30">
      <div className="container px-4">
        <div className="max-w-3xl mx-auto text-center mb-12">
          <Badge variant="outline" className="mb-4">
            <Handshake className="w-3.5 h-3.5 mr-1.5" />
            For Partners
          </Badge>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            Join the Fresh Food Movement
          </h2>
          <p className="text-lg text-muted-foreground">
            Connect with millions of consumers who care about freshness, sustainability, and smart spending.
            <span className="block mt-2 text-foreground font-medium">
              Privacy-first integration — no personal data shared.
            </span>
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto mb-12">
          {partnerBenefits.map((benefit) => (
            <Card key={benefit.title} variant="default" className="hover:shadow-md transition-shadow">
              <CardContent className="pt-6">
                <div className="flex items-start gap-4">
                  <div className="p-2.5 rounded-lg bg-primary/10 shrink-0">
                    <benefit.icon className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground mb-1">{benefit.title}</h3>
                    <p className="text-sm text-muted-foreground">{benefit.description}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Privacy Highlight */}
        <div className="max-w-2xl mx-auto mb-12 p-6 rounded-2xl bg-gradient-to-br from-primary/5 to-fresh/5 border border-primary/10">
          <div className="flex items-center gap-3 mb-3">
            <ShieldCheck className="w-6 h-6 text-primary" />
            <h3 className="font-bold text-foreground">Privacy-First Partnership Model</h3>
          </div>
          <p className="text-muted-foreground text-sm leading-relaxed">
            We act as a trusted middle layer. Partners receive <strong>anonymous, aggregate insights</strong> — 
            never individual user data. Users control what's shared. This builds trust and ensures compliance 
            with privacy regulations worldwide.
          </p>
        </div>

        {/* Partner Types */}
        <div className="flex flex-wrap items-center justify-center gap-4 mb-8">
          {potentialPartners.map((partner) => (
            <div 
              key={partner.name}
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-card border border-border text-sm"
            >
              <span>{partner.emoji}</span>
              <span className="text-muted-foreground">{partner.name}</span>
            </div>
          ))}
        </div>

        <div className="text-center">
          <Link to="/partners">
            <Button variant="hero" size="lg">
              Become a Partner
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}
