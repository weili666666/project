import type { Tables } from '@/supabase/types';

export type Recipe = Tables<'recipes'>;
export type Category = Tables<'categories'>;

export interface Ingredient {
  name: string;
  amount: string;
}

export interface Step {
  order: number;
  content: string;
}

export interface RecipeFormData {
  title: string;
  description?: string;
  image_url?: string;
  category_ids?: string[];
  ingredients: Ingredient[];
  steps: Step[];
  video_url?: string | null;
  prep_time?: number | null;
  cook_time?: number | null;
  servings?: number | null;
}
