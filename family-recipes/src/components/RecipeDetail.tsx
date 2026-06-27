import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/supabase/client";
import type { Recipe } from "@/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft, Edit, Trash2, Heart, Clock, Users, PlayCircle } from "lucide-react";
import { toast } from "sonner";

interface RecipeDetailProps {
  recipeId: string;
}

export function RecipeDetail({ recipeId }: RecipeDetailProps) {
  const navigate = useNavigate();
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRecipe();
  }, [recipeId]);

  async function fetchRecipe() {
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

  async function handleDelete() {
    if (!confirm("确定删除此菜谱?")) return;
    try {
      const { error } = await supabase.from("recipes").delete().eq("id", recipeId);
      if (error) throw error;
      toast.success("已删除");
      navigate({ to: "/" });
    } catch (err) {
      toast.error("删除失败");
      console.error(err);
    }
  }

  async function toggleFavorite() {
    if (!recipe) return;
    try {
      const { error } = await supabase
        .from("recipes")
        .update({ is_favorite: !recipe.is_favorite })
        .eq("id", recipeId);
      if (error) throw error;
      setRecipe({ ...recipe, is_favorite: !recipe.is_favorite });
      toast.success(recipe.is_favorite ? "已取消收藏" : "已收藏");
    } catch (err) {
      toast.error("操作失败");
      console.error(err);
    }
  }

  if (loading) return <div className="p-8 text-center">加载中...</div>;
  if (!recipe) return <div className="p-8 text-center">菜谱不存在</div>;

  // 解析JSONB字段(可能是字符串或已解析的对象)
  let ingredients: any[] = [];
  let steps: any[] = [];

  try {
    if (recipe.ingredients) {
      const ing = typeof recipe.ingredients === "string"
        ? JSON.parse(recipe.ingredients)
        : recipe.ingredients;
      ingredients = Array.isArray(ing) ? ing : [];
    }
  } catch (e) {
    console.warn("解析食材失败:", e);
  }

  try {
    if (recipe.steps) {
      const stp = typeof recipe.steps === "string"
        ? JSON.parse(recipe.steps)
        : recipe.steps;
      steps = Array.isArray(stp) ? stp : [];
    }
  } catch (e) {
    console.warn("解析步骤失败:", e);
  }

  return (
    <div className="max-w-full mx-auto p-3 animate-fade-in-up">
      <div className="flex items-center gap-1.5 mb-4 flex-wrap">
        <Button variant="ghost" size="sm" onClick={() => navigate({ to: "/" })} className="h-8 px-2 text-xs">
          <ArrowLeft className="w-3.5 h-3.5 mr-0.5" />
          返回
        </Button>
        <div className="flex-1" />
        <Button variant="ghost" size="sm" onClick={toggleFavorite} className="h-8 px-2 text-xs">
          <Heart className={`w-3.5 h-3.5 mr-0.5 ${recipe.is_favorite ? "fill-red-500 text-red-500" : ""}`} />
          <span className="hidden sm:inline">{recipe.is_favorite ? "已收藏" : "收藏"}</span>
        </Button>
        <Button variant="ghost" size="sm" onClick={() => navigate({ to: "/edit", search: { id: recipeId } })} className="h-8 px-2 text-xs">
          <Edit className="w-3.5 h-3.5 mr-0.5" />
          <span className="hidden sm:inline">编辑</span>
        </Button>
        <Button variant="ghost" size="sm" onClick={handleDelete} className="h-8 px-2 text-xs">
          <Trash2 className="w-3.5 h-3.5 mr-0.5 text-destructive" />
          <span className="hidden sm:inline">删除</span>
        </Button>
      </div>

      {recipe.image_url && (
        <img
          src={recipe.image_url}
          alt={recipe.title}
          className="w-full h-48 sm:h-64 md:h-96 object-cover rounded-lg mb-4"
        />
      )}

      <h1 className="text-xl sm:text-2xl font-bold mb-1.5">{recipe.title}</h1>
      {recipe.description && <p className="text-muted-foreground text-sm mb-3">{recipe.description}</p>}

      <div className="flex flex-wrap gap-2 mb-4">
        {recipe.prep_time && (
          <Badge variant="secondary" className="flex items-center gap-1 text-xs">
            <Clock className="w-3 h-3" />
            准备 {recipe.prep_time}分钟
          </Badge>
        )}
        {recipe.cook_time && (
          <Badge variant="secondary" className="flex items-center gap-1 text-xs">
            <Clock className="w-3 h-3" />
            烹饪 {recipe.cook_time}分钟
          </Badge>
        )}
        {recipe.servings && (
          <Badge variant="secondary" className="flex items-center gap-1 text-xs">
            <Users className="w-3 h-3" />
            {recipe.servings}人份
          </Badge>
        )}
      </div>

      <Separator className="mb-4" />

      <Card className="mb-4">
        <CardContent className="pt-4">
          <h2 className="text-base sm:text-lg font-semibold mb-3">食材</h2>
          {ingredients.length > 0 ? (
            <ul className="space-y-1.5">
              {ingredients.map((item: any, idx: number) => (
                <li key={idx} className="flex justify-between py-1.5 border-b last:border-0 text-sm">
                  <span>{item.name}</span>
                  <span className="text-muted-foreground ml-2">{item.amount}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground text-sm">暂无食材信息</p>
          )}
        </CardContent>
      </Card>

      <Card className="mb-4">
        <CardContent className="pt-4">
          <h2 className="text-base sm:text-lg font-semibold mb-3">步骤</h2>
          {steps.length > 0 ? (
            <ol className="space-y-3">
              {steps
                .sort((a: any, b: any) => a.order - b.order)
                .map((step: any) => (
                  <li key={step.order} className="flex gap-3">
                    <Badge className="shrink-0 w-6 h-6 flex items-center justify-center rounded-full text-xs">
                      {step.order}
                    </Badge>
                    <p className="flex-1 pt-0.5 text-sm">{step.content}</p>
                  </li>
                ))}
            </ol>
          ) : (
            <p className="text-muted-foreground text-sm">暂无步骤信息</p>
          )}
        </CardContent>
      </Card>

      {recipe.video_url && (
        <Card>
          <CardContent className="pt-4">
            <h2 className="text-base sm:text-lg font-semibold mb-3">视频教程</h2>
            <a
              href={recipe.video_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-primary hover:underline text-sm"
            >
              <PlayCircle className="w-4 h-4" />
              观看视频
            </a>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
