import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { RecipeForm } from "@/components/RecipeForm";
import { supabase } from "@/supabase/client";
import type { RecipeFormData } from "@/types";
import { toast } from "sonner";

export const Route = createFileRoute("/add")({
  component: AddRecipePage,
});

function AddRecipePage() {
  const navigate = useNavigate();

  async function handleSubmit(data: RecipeFormData) {
    try {
      // 先插入菜谱（不包含 category_id）
      const { data: recipe, error: insertError } = await supabase
        .from("recipes")
        .insert({
          title: data.title,
          description: data.description,
          image_url: data.image_url,
          ingredients: JSON.stringify(data.ingredients),
          steps: JSON.stringify(data.steps),
          video_url: data.video_url,
          prep_time: data.prep_time,
          cook_time: data.cook_time,
          servings: data.servings,
        })
        .select()
        .single();

      if (insertError) throw insertError;
      if (!recipe) throw new Error("创建失败");

      // 如果有选中的分类，插入关联表
      if (data.category_ids && data.category_ids.length > 0) {
        const categoryRelations = data.category_ids.map((categoryId) => ({
          recipe_id: recipe.id,
          category_id: categoryId,
        }));

        const { error: relationError } = await supabase
          .from("recipe_categories")
          .insert(categoryRelations);

        if (relationError) throw relationError;
      }

      toast.success("创建成功");
      navigate({ to: "/" });
    } catch (err) {
      toast.error("创建失败");
      console.error(err);
    }
  }

  return <RecipeForm onSubmit={handleSubmit} onCancel={() => navigate({ to: "/" })} />;
}
