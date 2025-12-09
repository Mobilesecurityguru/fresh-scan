import { useState, useEffect } from 'react';
import { ArrowLeft, Bell, Mail, Clock, Save, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Header } from '@/components/Header';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';

interface NotificationPreferences {
  email_enabled: boolean;
  email_frequency: 'immediate' | 'daily' | 'weekly' | 'never';
  expiration_alerts: boolean;
  meal_reminders: boolean;
  days_before_expiry: number;
}

const defaultPreferences: NotificationPreferences = {
  email_enabled: true,
  email_frequency: 'daily',
  expiration_alerts: true,
  meal_reminders: true,
  days_before_expiry: 3,
};

export default function Settings() {
  const { user } = useAuth();
  const [preferences, setPreferences] = useState<NotificationPreferences>(defaultPreferences);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [originalPreferences, setOriginalPreferences] = useState<NotificationPreferences>(defaultPreferences);

  useEffect(() => {
    if (!user) return;
    fetchPreferences();
  }, [user]);

  const fetchPreferences = async () => {
    try {
      const { data, error } = await supabase
        .from('notification_preferences')
        .select('*')
        .eq('user_id', user!.id)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        const prefs = {
          email_enabled: data.email_enabled,
          email_frequency: data.email_frequency as NotificationPreferences['email_frequency'],
          expiration_alerts: data.expiration_alerts,
          meal_reminders: data.meal_reminders,
          days_before_expiry: data.days_before_expiry,
        };
        setPreferences(prefs);
        setOriginalPreferences(prefs);
      }
    } catch (err) {
      console.error('Error fetching preferences:', err);
      toast.error('Failed to load preferences');
    } finally {
      setLoading(false);
    }
  };

  const updatePreference = <K extends keyof NotificationPreferences>(
    key: K,
    value: NotificationPreferences[K]
  ) => {
    const newPrefs = { ...preferences, [key]: value };
    setPreferences(newPrefs);
    setHasChanges(JSON.stringify(newPrefs) !== JSON.stringify(originalPreferences));
  };

  const savePreferences = async () => {
    if (!user) return;

    setSaving(true);
    try {
      const { error } = await supabase
        .from('notification_preferences')
        .upsert({
          user_id: user.id,
          ...preferences,
        }, { onConflict: 'user_id' });

      if (error) throw error;

      setOriginalPreferences(preferences);
      setHasChanges(false);
      toast.success('Preferences saved!');
    } catch (err) {
      console.error('Error saving preferences:', err);
      toast.error('Failed to save preferences');
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen gradient-hero">
        <Header />
        <main className="container px-4 py-16 text-center">
          <Bell className="w-16 h-16 mx-auto text-muted-foreground/50 mb-4" />
          <h1 className="text-2xl font-bold text-foreground mb-2">Sign in to access settings</h1>
          <p className="text-muted-foreground mb-6">Manage your notification preferences</p>
          <Link to="/auth">
            <Button variant="hero">Sign In</Button>
          </Link>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen gradient-hero">
      <Header />

      <main className="container px-4 py-8 max-w-2xl">
        <Link
          to="/"
          className="inline-flex items-center text-muted-foreground hover:text-foreground mb-4 transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Home
        </Link>

        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Settings</h1>
            <p className="text-muted-foreground">Manage your notification preferences</p>
          </div>
          {hasChanges && (
            <Button onClick={savePreferences} disabled={saving} className="gap-2">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save Changes
            </Button>
          )}
        </div>

        {loading ? (
          <Card>
            <CardContent className="py-12 flex justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {/* Email Notifications */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Mail className="h-5 w-5 text-primary" />
                  Email Notifications
                </CardTitle>
                <CardDescription>
                  Control how and when you receive email alerts
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="email-enabled">Enable email notifications</Label>
                    <p className="text-sm text-muted-foreground">
                      Receive important alerts via email
                    </p>
                  </div>
                  <Switch
                    id="email-enabled"
                    checked={preferences.email_enabled}
                    onCheckedChange={(checked) => updatePreference('email_enabled', checked)}
                  />
                </div>

                {preferences.email_enabled && (
                  <div className="space-y-2">
                    <Label>Email frequency</Label>
                    <Select
                      value={preferences.email_frequency}
                      onValueChange={(value) => 
                        updatePreference('email_frequency', value as NotificationPreferences['email_frequency'])
                      }
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="immediate">Immediate</SelectItem>
                        <SelectItem value="daily">Daily digest</SelectItem>
                        <SelectItem value="weekly">Weekly summary</SelectItem>
                        <SelectItem value="never">Never</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-sm text-muted-foreground">
                      {preferences.email_frequency === 'immediate' && 'Get notified as soon as items are about to expire'}
                      {preferences.email_frequency === 'daily' && 'Receive a daily summary at 8 AM'}
                      {preferences.email_frequency === 'weekly' && 'Get a weekly overview every Monday'}
                      {preferences.email_frequency === 'never' && 'No email notifications'}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Alert Types */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bell className="h-5 w-5 text-primary" />
                  Alert Types
                </CardTitle>
                <CardDescription>
                  Choose which notifications you want to receive
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="expiration-alerts">Expiration alerts</Label>
                    <p className="text-sm text-muted-foreground">
                      Get notified when food items are about to expire
                    </p>
                  </div>
                  <Switch
                    id="expiration-alerts"
                    checked={preferences.expiration_alerts}
                    onCheckedChange={(checked) => updatePreference('expiration_alerts', checked)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="meal-reminders">Meal reminders</Label>
                    <p className="text-sm text-muted-foreground">
                      Receive daily meal suggestions based on your saved recipes
                    </p>
                  </div>
                  <Switch
                    id="meal-reminders"
                    checked={preferences.meal_reminders}
                    onCheckedChange={(checked) => updatePreference('meal_reminders', checked)}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Timing */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5 text-primary" />
                  Alert Timing
                </CardTitle>
                <CardDescription>
                  Configure when you want to be alerted
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label>Days before expiry to alert</Label>
                    <span className="font-semibold text-primary">
                      {preferences.days_before_expiry} day{preferences.days_before_expiry !== 1 ? 's' : ''}
                    </span>
                  </div>
                  <Slider
                    value={[preferences.days_before_expiry]}
                    onValueChange={([value]) => updatePreference('days_before_expiry', value)}
                    min={1}
                    max={7}
                    step={1}
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>1 day</span>
                    <span>7 days</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Save button at bottom for mobile */}
            {hasChanges && (
              <Button 
                onClick={savePreferences} 
                disabled={saving} 
                className="w-full gap-2"
                size="lg"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Save Changes
              </Button>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
