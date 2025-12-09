import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Download, FileSpreadsheet, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { convertToCSV, downloadCSV } from '@/lib/exportData';
import { toast } from 'sonner';

export function DataExport() {
  const [exporting, setExporting] = useState<string | null>(null);

  const exportInventory = async () => {
    setExporting('inventory');
    try {
      const { data, error } = await supabase
        .from('food_inventory')
        .select('*')
        .order('expiration_date', { ascending: true });

      if (error) throw error;

      const headers = [
        { key: 'name' as const, label: 'Name' },
        { key: 'category' as const, label: 'Category' },
        { key: 'quantity' as const, label: 'Quantity' },
        { key: 'unit' as const, label: 'Unit' },
        { key: 'purchase_date' as const, label: 'Purchase Date' },
        { key: 'expiration_date' as const, label: 'Expiration Date' },
        { key: 'is_consumed' as const, label: 'Consumed' },
        { key: 'calories' as const, label: 'Calories' },
        { key: 'protein' as const, label: 'Protein (g)' },
        { key: 'carbs' as const, label: 'Carbs (g)' },
        { key: 'fat' as const, label: 'Fat (g)' },
        { key: 'fiber' as const, label: 'Fiber (g)' },
        { key: 'notes' as const, label: 'Notes' },
      ];

      const csv = convertToCSV(data || [], headers);
      downloadCSV(csv, `food-inventory-${new Date().toISOString().split('T')[0]}.csv`);
      toast.success('Inventory exported successfully');
    } catch (error) {
      console.error('Export error:', error);
      toast.error('Failed to export inventory');
    } finally {
      setExporting(null);
    }
  };

  const exportNutritionLogs = async () => {
    setExporting('nutrition');
    try {
      const { data, error } = await supabase
        .from('nutrition_logs')
        .select('*')
        .order('logged_at', { ascending: false });

      if (error) throw error;

      const headers = [
        { key: 'food_name' as const, label: 'Food Name' },
        { key: 'servings' as const, label: 'Servings' },
        { key: 'calories' as const, label: 'Calories' },
        { key: 'protein' as const, label: 'Protein (g)' },
        { key: 'carbs' as const, label: 'Carbs (g)' },
        { key: 'fat' as const, label: 'Fat (g)' },
        { key: 'logged_at' as const, label: 'Logged At' },
      ];

      const csv = convertToCSV(data || [], headers);
      downloadCSV(csv, `nutrition-logs-${new Date().toISOString().split('T')[0]}.csv`);
      toast.success('Nutrition logs exported successfully');
    } catch (error) {
      console.error('Export error:', error);
      toast.error('Failed to export nutrition logs');
    } finally {
      setExporting(null);
    }
  };

  const exportWasteStats = async () => {
    setExporting('waste');
    try {
      const { data, error } = await supabase
        .from('food_inventory')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      const items = data || [];
      const today = new Date();
      
      const consumed = items.filter(i => i.is_consumed);
      const expired = items.filter(i => !i.is_consumed && new Date(i.expiration_date) < today);
      const active = items.filter(i => !i.is_consumed && new Date(i.expiration_date) >= today);

      const wasteReport = [
        { metric: 'Total Items Tracked', value: items.length, details: '' },
        { metric: 'Items Consumed', value: consumed.length, details: `${((consumed.length / items.length) * 100 || 0).toFixed(1)}%` },
        { metric: 'Items Expired (Wasted)', value: expired.length, details: `${((expired.length / items.length) * 100 || 0).toFixed(1)}%` },
        { metric: 'Active Items', value: active.length, details: '' },
        { metric: 'Waste Reduction Rate', value: '', details: `${(100 - (expired.length / items.length) * 100 || 100).toFixed(1)}%` },
      ];

      const headers = [
        { key: 'metric' as const, label: 'Metric' },
        { key: 'value' as const, label: 'Value' },
        { key: 'details' as const, label: 'Details' },
      ];

      const csv = convertToCSV(wasteReport, headers);
      downloadCSV(csv, `waste-statistics-${new Date().toISOString().split('T')[0]}.csv`);
      toast.success('Waste statistics exported successfully');
    } catch (error) {
      console.error('Export error:', error);
      toast.error('Failed to export waste statistics');
    } finally {
      setExporting(null);
    }
  };

  const exports = [
    {
      id: 'inventory',
      title: 'Food Inventory',
      description: 'All items with nutrition info, dates, and status',
      action: exportInventory,
    },
    {
      id: 'nutrition',
      title: 'Nutrition Logs',
      description: 'Daily meal logs with calorie and macro data',
      action: exportNutritionLogs,
    },
    {
      id: 'waste',
      title: 'Waste Statistics',
      description: 'Summary of consumption vs waste rates',
      action: exportWasteStats,
    },
  ];

  return (
    <Card variant="glass">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileSpreadsheet className="w-5 h-5" />
          Export Data
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {exports.map(exp => (
          <div
            key={exp.id}
            className="flex items-center justify-between p-4 rounded-lg bg-background/50 border border-border/50"
          >
            <div>
              <p className="font-medium text-foreground">{exp.title}</p>
              <p className="text-sm text-muted-foreground">{exp.description}</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={exp.action}
              disabled={exporting !== null}
            >
              {exporting === exp.id ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span className="ml-2">CSV</span>
            </Button>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
