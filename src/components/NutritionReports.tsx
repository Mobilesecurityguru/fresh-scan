import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Loader2, TrendingUp, Flame, Beef, Wheat, Droplet } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Legend,
} from 'recharts';
import { format, subDays, startOfWeek, endOfWeek, eachDayOfInterval, parseISO } from 'date-fns';

interface NutritionLog {
  id: string;
  food_name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  servings: number;
  logged_at: string;
}

interface DailyData {
  date: string;
  displayDate: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export function NutritionReports() {
  const { user } = useAuth();
  const [logs, setLogs] = useState<NutritionLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<'week' | 'month'>('week');

  useEffect(() => {
    if (!user) return;
    fetchLogs();
  }, [user, period]);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const daysBack = period === 'week' ? 7 : 30;
      const startDate = subDays(new Date(), daysBack).toISOString();

      const { data, error } = await supabase
        .from('nutrition_logs')
        .select('*')
        .gte('logged_at', startDate)
        .order('logged_at', { ascending: true });

      if (error) throw error;
      setLogs(data || []);
    } catch (err) {
      console.error('Error fetching nutrition logs:', err);
    } finally {
      setLoading(false);
    }
  };

  const chartData = useMemo(() => {
    const daysBack = period === 'week' ? 7 : 30;
    const days = eachDayOfInterval({
      start: subDays(new Date(), daysBack - 1),
      end: new Date(),
    });

    return days.map((day) => {
      const dateStr = format(day, 'yyyy-MM-dd');
      const dayLogs = logs.filter(
        (log) => format(parseISO(log.logged_at), 'yyyy-MM-dd') === dateStr
      );

      const totals = dayLogs.reduce(
        (acc, log) => ({
          calories: acc.calories + log.calories * log.servings,
          protein: acc.protein + log.protein * log.servings,
          carbs: acc.carbs + log.carbs * log.servings,
          fat: acc.fat + log.fat * log.servings,
        }),
        { calories: 0, protein: 0, carbs: 0, fat: 0 }
      );

      return {
        date: dateStr,
        displayDate: period === 'week' ? format(day, 'EEE') : format(day, 'MMM d'),
        ...totals,
      };
    });
  }, [logs, period]);

  const averages = useMemo(() => {
    const daysWithData = chartData.filter((d) => d.calories > 0);
    if (daysWithData.length === 0) return { calories: 0, protein: 0, carbs: 0, fat: 0 };

    return {
      calories: Math.round(
        daysWithData.reduce((sum, d) => sum + d.calories, 0) / daysWithData.length
      ),
      protein: Math.round(
        daysWithData.reduce((sum, d) => sum + d.protein, 0) / daysWithData.length
      ),
      carbs: Math.round(
        daysWithData.reduce((sum, d) => sum + d.carbs, 0) / daysWithData.length
      ),
      fat: Math.round(
        daysWithData.reduce((sum, d) => sum + d.fat, 0) / daysWithData.length
      ),
    };
  }, [chartData]);

  if (!user) return null;

  if (loading) {
    return (
      <Card variant="glass">
        <CardContent className="py-12 flex justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  const statCards = [
    { label: 'Avg Calories', value: averages.calories, unit: 'kcal', icon: Flame, color: 'text-orange-500', bg: 'bg-orange-500/10' },
    { label: 'Avg Protein', value: averages.protein, unit: 'g', icon: Beef, color: 'text-blue-500', bg: 'bg-blue-500/10' },
    { label: 'Avg Carbs', value: averages.carbs, unit: 'g', icon: Wheat, color: 'text-amber-500', bg: 'bg-amber-500/10' },
    { label: 'Avg Fat', value: averages.fat, unit: 'g', icon: Droplet, color: 'text-purple-500', bg: 'bg-purple-500/10' },
  ];

  return (
    <Card variant="glass">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5" />
            Nutrition Trends
          </CardTitle>
          <Tabs value={period} onValueChange={(v) => setPeriod(v as 'week' | 'month')}>
            <TabsList className="h-8">
              <TabsTrigger value="week" className="text-xs px-3">Week</TabsTrigger>
              <TabsTrigger value="month" className="text-xs px-3">Month</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Summary Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {statCards.map((stat) => (
            <div
              key={stat.label}
              className="flex items-center gap-2 p-3 rounded-lg bg-background/50 border border-border/50"
            >
              <div className={`p-2 rounded-lg ${stat.bg}`}>
                <stat.icon className={`w-4 h-4 ${stat.color}`} />
              </div>
              <div>
                <p className="text-lg font-bold text-foreground">
                  {stat.value}<span className="text-xs font-normal text-muted-foreground ml-1">{stat.unit}</span>
                </p>
                <p className="text-xs text-muted-foreground">{stat.label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Calories Chart */}
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-foreground">Daily Calories</h4>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border/30" />
                <XAxis 
                  dataKey="displayDate" 
                  tick={{ fontSize: 11 }}
                  className="text-muted-foreground"
                />
                <YAxis 
                  tick={{ fontSize: 11 }}
                  className="text-muted-foreground"
                  width={45}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px',
                  }}
                  labelStyle={{ color: 'hsl(var(--foreground))' }}
                />
                <Bar 
                  dataKey="calories" 
                  fill="hsl(var(--primary))" 
                  radius={[4, 4, 0, 0]}
                  name="Calories"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Macros Chart */}
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-foreground">Macronutrients</h4>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border/30" />
                <XAxis 
                  dataKey="displayDate" 
                  tick={{ fontSize: 11 }}
                  className="text-muted-foreground"
                />
                <YAxis 
                  tick={{ fontSize: 11 }}
                  className="text-muted-foreground"
                  width={45}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px',
                  }}
                  labelStyle={{ color: 'hsl(var(--foreground))' }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line
                  type="monotone"
                  dataKey="protein"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  name="Protein (g)"
                />
                <Line
                  type="monotone"
                  dataKey="carbs"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  name="Carbs (g)"
                />
                <Line
                  type="monotone"
                  dataKey="fat"
                  stroke="#a855f7"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  name="Fat (g)"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {logs.length === 0 && (
          <p className="text-center text-sm text-muted-foreground py-4">
            No nutrition data for this period. Start logging meals to see trends.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
