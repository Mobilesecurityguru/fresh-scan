import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  TrendingUp, 
  Award, 
  Store,
  Leaf,
  BarChart3,
  Info
} from 'lucide-react';

interface BrandFreshnessData {
  brand: string;
  category: string;
  avgFreshnessDays: number;
  rating: number;
  trend: 'up' | 'stable' | 'down';
  verified: boolean;
}

const freshnessData: BrandFreshnessData[] = [
  { brand: 'Organic Valley', category: 'Dairy', avgFreshnessDays: 14, rating: 95, trend: 'up', verified: true },
  { brand: 'Driscoll\'s', category: 'Berries', avgFreshnessDays: 7, rating: 92, trend: 'stable', verified: true },
  { brand: 'Earthbound Farm', category: 'Greens', avgFreshnessDays: 10, rating: 90, trend: 'up', verified: true },
  { brand: 'Trader Joe\'s', category: 'Produce', avgFreshnessDays: 8, rating: 88, trend: 'stable', verified: true },
  { brand: 'Whole Foods 365', category: 'Mixed', avgFreshnessDays: 9, rating: 87, trend: 'up', verified: true },
];

const storeRankings = [
  { name: 'Whole Foods', score: 94, emoji: '🏆' },
  { name: 'Trader Joe\'s', score: 91, emoji: '🥈' },
  { name: 'Sprouts', score: 89, emoji: '🥉' },
  { name: 'Costco', score: 86, emoji: '📦' },
];

export function FreshnessInsights() {
  return (
    <section className="py-16">
      <div className="container px-4">
        <div className="max-w-3xl mx-auto text-center mb-12">
          <Badge variant="fresh" className="mb-4">
            <BarChart3 className="w-3.5 h-3.5 mr-1.5" />
            Community Insights
          </Badge>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            Which Brands Stay Fresh Longest?
          </h2>
          <p className="text-lg text-muted-foreground">
            Real data from thousands of users tracking their groceries. 
            <span className="block mt-1 text-sm">
              <Info className="w-4 h-4 inline mr-1" />
              100% anonymous aggregate data
            </span>
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {/* Brand Rankings */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-primary" />
                  Top Freshness Performers
                </CardTitle>
                <CardDescription>
                  Brands ranked by average freshness duration
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {freshnessData.map((item, index) => (
                  <div 
                    key={item.brand}
                    className="flex items-center gap-4 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                  >
                    <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary font-bold text-sm">
                      {index + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-foreground truncate">{item.brand}</span>
                        {item.verified && (
                          <Badge variant="outline" className="text-xs">
                            <Leaf className="w-3 h-3 mr-1" />
                            Verified
                          </Badge>
                        )}
                      </div>
                      <span className="text-sm text-muted-foreground">{item.category}</span>
                    </div>
                    <div className="text-right">
                      <div className="flex items-center gap-1">
                        <span className="font-bold text-foreground">{item.rating}</span>
                        <span className="text-xs text-muted-foreground">/100</span>
                        {item.trend === 'up' && (
                          <TrendingUp className="w-4 h-4 text-fresh" />
                        )}
                      </div>
                      <span className="text-xs text-muted-foreground">
                        ~{item.avgFreshnessDays} days fresh
                      </span>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* Store Rankings Sidebar */}
          <div className="space-y-6">
            <Card variant="fresh">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Store className="w-5 h-5 text-fresh" />
                  Top Stores
                </CardTitle>
                <CardDescription>
                  Overall freshness scores
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {storeRankings.map((store) => (
                  <div key={store.name} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2">
                        <span>{store.emoji}</span>
                        <span className="font-medium text-foreground">{store.name}</span>
                      </span>
                      <span className="text-muted-foreground">{store.score}%</span>
                    </div>
                    <Progress value={store.score} variant="fresh" className="h-2" />
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Privacy Note */}
            <Card className="bg-muted/50">
              <CardContent className="pt-6">
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-primary/10 shrink-0">
                    <Info className="w-4 h-4 text-primary" />
                  </div>
                  <div className="text-sm">
                    <p className="font-medium text-foreground mb-1">How we calculate this</p>
                    <p className="text-muted-foreground text-xs leading-relaxed">
                      Scores based on anonymous, aggregated data from our community. 
                      Your personal shopping data is never shared.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </section>
  );
}
