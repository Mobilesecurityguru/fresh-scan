import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Link2, Loader2, ChefHat, Clock, Users, ExternalLink, Heart, Check } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';

interface ParsedRecipe {
  name: string;
  description?: string;
  ingredients: string[];
  instructions: string[];
  cookTime?: string;
  servings?: string;
  sourceUrl: string;
}

export function RecipeImport() {
  const { user } = useAuth();
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [recipe, setRecipe] = useState<ParsedRecipe | null>(null);

  const importRecipe = async () => {
    if (!url.trim()) {
      toast.error('Please enter a recipe URL');
      return;
    }

    // Basic URL validation
    try {
      new URL(url);
    } catch {
      toast.error('Please enter a valid URL');
      return;
    }

    setLoading(true);
    setRecipe(null);

    try {
      const { data, error } = await supabase.functions.invoke('import-recipe', {
        body: { url: url.trim() }
      });

      if (error) throw error;

      if (data.error) {
        throw new Error(data.error);
      }

      setRecipe(data.recipe);
      toast.success('Recipe imported successfully!');
    } catch (err) {
      console.error('Error importing recipe:', err);
      const message = err instanceof Error ? err.message : 'Failed to import recipe';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const saveRecipe = async () => {
    if (!user) {
      toast.error('Please sign in to save recipes');
      return;
    }

    if (!recipe) return;

    setSaving(true);

    try {
      const { error } = await supabase.from('saved_meals').insert({
        user_id: user.id,
        name: recipe.name,
        description: recipe.description || `Imported from ${new URL(recipe.sourceUrl).hostname}`,
        ingredients: recipe.ingredients,
        cook_time: recipe.cookTime || null
      });

      if (error) throw error;

      toast.success('Recipe saved to favorites!');
      setRecipe(null);
      setUrl('');
    } catch (err) {
      console.error('Error saving recipe:', err);
      toast.error('Failed to save recipe');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="border-border/50">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Link2 className="h-5 w-5 text-primary" />
          Import Recipe from URL
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <Input
            type="url"
            placeholder="Paste recipe URL (e.g., allrecipes.com/...)"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !loading && importRecipe()}
            disabled={loading}
            className="flex-1"
          />
          <Button onClick={importRecipe} disabled={loading || !url.trim()}>
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              'Import'
            )}
          </Button>
        </div>

        <p className="text-xs text-muted-foreground">
          Works with most recipe websites like AllRecipes, Food Network, Tasty, etc.
        </p>

        {recipe && (
          <Card className="bg-card/50 border-border/30">
            <CardContent className="p-4 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-lg flex items-center gap-2">
                    <ChefHat className="h-5 w-5 text-primary" />
                    {recipe.name}
                  </h3>
                  {recipe.description && (
                    <p className="text-sm text-muted-foreground mt-1">{recipe.description}</p>
                  )}
                </div>
                <Button
                  onClick={saveRecipe}
                  disabled={saving}
                  size="sm"
                  className="gap-2"
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Heart className="h-4 w-4" />
                  )}
                  Save
                </Button>
              </div>

              <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
                {recipe.cookTime && (
                  <div className="flex items-center gap-1">
                    <Clock className="h-4 w-4" />
                    {recipe.cookTime}
                  </div>
                )}
                {recipe.servings && (
                  <div className="flex items-center gap-1">
                    <Users className="h-4 w-4" />
                    {recipe.servings}
                  </div>
                )}
                <a
                  href={recipe.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-primary hover:underline"
                >
                  <ExternalLink className="h-4 w-4" />
                  View Original
                </a>
              </div>

              <div>
                <h4 className="font-medium text-sm mb-2">Ingredients ({recipe.ingredients.length})</h4>
                <ScrollArea className="h-32">
                  <div className="flex flex-wrap gap-1.5">
                    {recipe.ingredients.map((ingredient, idx) => (
                      <Badge key={idx} variant="outline" className="text-xs bg-background/50">
                        {ingredient}
                      </Badge>
                    ))}
                  </div>
                </ScrollArea>
              </div>

              <div>
                <h4 className="font-medium text-sm mb-2">Instructions ({recipe.instructions.length} steps)</h4>
                <ScrollArea className="h-40">
                  <ol className="space-y-2 text-sm pr-4">
                    {recipe.instructions.map((step, idx) => (
                      <li key={idx} className="flex gap-3">
                        <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 text-primary text-xs flex items-center justify-center font-medium">
                          {idx + 1}
                        </span>
                        <span className="text-muted-foreground">{step}</span>
                      </li>
                    ))}
                  </ol>
                </ScrollArea>
              </div>
            </CardContent>
          </Card>
        )}
      </CardContent>
    </Card>
  );
}
