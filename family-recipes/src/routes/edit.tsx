import { createFileRoute, useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { RecipeForm } from "@/components/RecipeForm";
import { supabase } from "@/supabase/client";
import type { Recipe, RecipeFormData } from "@/types";
import { toast } from "sonner";

export const Route = createFileRoute("/edit")({
  component: EditRecipePage,
  validateSearch: (search: Record<string, unknown>) => ({
    id: search.id as string,
  }),
});

function EditRecipePage() {
  const navigate = useNavigate();
  const { id } = useSearch({ from: "/edit" });
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      fetchRecipe(id);
    }
  }, [id]);

  async function fetchRecipe(recipeId: string) {
    try {
      const { data, error } = await supabase
        .from("recipes")
        .select("*")
        .eq("id", recipeId)
        .single();

      if (error) throw error;
      setRecipe(data);
    } catch (err) {
      toast.error("加载失败");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(data: RecipeFormData) {
    try {
      // 更新菜谱基本信息
      const { error: updateError } = await supabase
        .from("recipes")
        .update({
          title: data.title,
          description: data.description,
          image_url: data.image_url,
          ingredients: JSON.stringify(data.ingredients),
          steps: JSON.stringify(data.steps),
          video_url: data.video_url,
          prep_time: data.prep_time,
          cook_time: data.cook_time,
          servings: data.servings,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id);

      if (updateError) throw updateError;

      // 删除旧的分类关联
      await supabase.from("recipe_categories").delete().eq("recipe_id", id);

      // 插入新的分类关联
      if (data.category_ids && data.category_ids.length > 0) {
        const categoryRelations = data.category_ids.map((categoryId) => ({
          recipe_id: id,
          category_id: categoryId,
        }));

        const { error: relationError } = await supabase
          .from("recipe_categories")
          .insert(categoryRelations);

        if (relationError) throw relationError;
      }

      toast.success("保存成功");
      navigate({ to: "/" });
    } catch (err) {
      toast.error("保存失败");
      console.error(err);
    }
  }

  if (loading) return <div className="p-8 text-center">加载中...</div>;

  return (
    <RecipeForm
      recipe={recipe || undefined}
      onSubmit={handleSubmit}
      onCancel={() => navigate({ to: "/" })}
    />
  );
}
