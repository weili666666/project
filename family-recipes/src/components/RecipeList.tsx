import { useState, useEffect } from "react";
import { useNavigate, Link } from "@tanstack/react-router";
import { Search, Heart, Plus, Edit, Trash2, Filter } from "lucide-react";
import { supabase } from "@/supabase/client";
import type { Recipe, Category } from "@/types";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { CategoryManager } from "@/components/CategoryManager";
import { toast } from "sonner";

export function RecipeList() {
  const navigate = useNavigate();
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [showFavorites, setShowFavorites] = useState(false);
  const [tempSelectedCategories, setTempSelectedCategories] = useState<string[]>([]);
  const [tempShowFavorites, setTempShowFavorites] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    loadCategories();
    loadRecipes();
  }, []);

  async function loadCategories() {
    try {
      const { data: existingCategories, error } = await supabase
        .from("categories")
        .select("*")
        .order("name");

      if (error) throw error;

      // 如果数据库中没有分类,预加载常见分类
      if (!existingCategories || existingCategories.length === 0) {
        const commonCategories = [
          "家常菜",
          "川菜",
          "粤菜",
          "湘菜",
          "鲁菜",
          "苏菜",
          "浙菜",
          "闽菜",
          "徽菜",
          "早餐",
          "午餐",
          "晚餐",
          "甜品",
          "汤品",
          "主食",
          "小吃",
          "烘焙",
          "凉菜",
          "火锅",
          "烧烤"
        ];

        const inserts = commonCategories.map((name) => ({ name }));
        // 使用upsert避免唯一约束冲突(409错误)
        const { error: insertError } = await supabase
          .from("categories")
          .upsert(inserts, { onConflict: "name" });

        if (insertError) {
          console.warn("分类初始化警告:", insertError.message);
          // 不阻断流程,继续查询最新数据
        }

        const { data: newCategories } = await supabase
          .from("categories")
          .select("*")
          .order("name");

        setCategories(newCategories || []);
      } else {
        setCategories(existingCategories);
      }
    } catch (error) {
      toast.error("加载分类失败");
      console.error(error);
    }
  }

  async function loadRecipes() {
    try {
      const { data, error } = await supabase
        .from("recipes")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setRecipes(data || []);
    } catch (error) {
      toast.error("加载菜谱失败");
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  function handleCategoriesChange(newCategories: Category[]) {
    setCategories(newCategories);
  }

  async function handleDeleteRecipe() {
    if (!deletingId) return;

    try {
      const { error } = await supabase
        .from("recipes")
        .delete()
        .eq("id", deletingId);

      if (error) throw error;

      setRecipes((prev) => prev.filter((r) => r.id !== deletingId));
      toast.success("删除成功");
      setDeletingId(null);
    } catch (err) {
      toast.error("删除失败");
      console.error(err);
    }
  }

  async function toggleFavorite(recipeId: string, currentStatus: boolean) {
    try {
      const { data, error } = await supabase
        .from("recipes")
        .update({ is_favorite: !currentStatus })
        .eq("id", recipeId)
        .select();

      if (error) throw error;
      if (!data || data.length === 0) throw new Error("更新失败");

      setRecipes((prev) =>
        prev.map((r) => (r.id === recipeId ? { ...r, is_favorite: !currentStatus } : r))
      );
      toast.success(currentStatus ? "已取消收藏" : "已收藏");
    } catch (error) {
      toast.error("操作失败");
      console.error(error);
    }
  }

  const filteredRecipes = recipes.filter((recipe) => {
    const matchesSearch = recipe.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      recipe.description?.toLowerCase().includes(searchQuery.toLowerCase());

    let matchesCategory = true;
    if (selectedCategories.length > 0) {
      matchesCategory = selectedCategories.includes(recipe.category_id || "");
    }

    let matchesFavorite = true;
    if (showFavorites) {
      matchesFavorite = recipe.is_favorite;
    }

    return matchesSearch && matchesCategory && matchesFavorite;
  });

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">加载中...</div>;
  }

  return (
    <>
      <div className="container mx-auto px-2 py-3 max-w-full">
      <div className="mb-3 space-y-2">
        <h1 className="text-xl font-bold text-center mb-2">我的食谱</h1>

        <div className="flex gap-2 items-stretch">
          <div className="relative flex-1 min-w-0">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder="搜索菜谱..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-8 text-sm"
            />
          </div>

          <Dialog open={filterOpen} onOpenChange={(open) => {
            setFilterOpen(open);
            if (!open) {
              setTempSelectedCategories(selectedCategories);
              setTempShowFavorites(showFavorites);
            }
          }}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" className="shrink-0 h-8 text-xs gap-1 px-2">
                <Filter className="h-3 w-3" />
                <span className="hidden sm:inline">筛选</span>
                {(selectedCategories.length > 0 || showFavorites) && (
                  <span className="ml-0.5 px-1 py-0.5 bg-primary text-primary-foreground rounded-full text-[9px]">
                    {selectedCategories.length + (showFavorites ? 1 : 0)}
                  </span>
                )}
              </Button>
            </DialogTrigger>
            <DialogContent className="w-[95vw] max-w-sm sm:max-w-md max-h-[85vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="text-base">筛选条件</DialogTitle>
              </DialogHeader>
              <div className="space-y-3 mt-3">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="favorites"
                    checked={tempShowFavorites}
                    onCheckedChange={(checked) => setTempShowFavorites(!!checked)}
                    className="h-4 w-4"
                  />
                  <label htmlFor="favorites" className="text-sm font-medium cursor-pointer">
                    ⭐ 仅显示收藏
                  </label>
                </div>

                <div className="border-t pt-3">
                  <p className="text-sm font-medium mb-2">分类筛选</p>
                  <div className="max-h-[200px] overflow-y-auto space-y-1.5">
                    {categories.map((cat) => (
                      <div key={cat.id} className="flex items-center space-x-2">
                        <Checkbox
                          id={`cat-${cat.id}`}
                          checked={tempSelectedCategories.includes(cat.id)}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              setTempSelectedCategories([...tempSelectedCategories, cat.id]);
                            } else {
                              setTempSelectedCategories(tempSelectedCategories.filter((id) => id !== cat.id));
                            }
                          }}
                          className="h-4 w-4"
                        />
                        <label htmlFor={`cat-${cat.id}`} className="text-sm cursor-pointer flex-1">
                          {cat.name}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex gap-2 pt-2 border-t">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setTempSelectedCategories([]);
                      setTempShowFavorites(false);
                    }}
                    className="flex-1 h-8 text-xs"
                  >
                    清除
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => {
                      setSelectedCategories(tempSelectedCategories);
                      setShowFavorites(tempShowFavorites);
                      setFilterOpen(false);
                    }}
                    className="flex-1 h-8 text-xs"
                  >
                    确定
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          <CategoryManager categories={categories} onCategoriesChange={handleCategoriesChange} />

          <Button onClick={() => navigate({ to: "/add" })} size="sm" className="shrink-0 h-8 text-xs">
            <Plus className="mr-1 h-3.5 w-3.5" />
            <span className="hidden sm:inline">新增</span>
          </Button>
        </div>
      </div>

      {filteredRecipes.length === 0 ? (
        <div className="text-center py-6 text-muted-foreground text-sm">
          暂无菜谱，点击"新增"开始添加
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          {filteredRecipes.map((recipe) => (
            <div key={recipe.id} onClick={() => navigate({ to: "/recipe/$recipeId", params: { recipeId: String(recipe.id) } })}>
              <Card className="overflow-hidden cursor-pointer hover:shadow-md transition-shadow animate-fade-in-up">
                <div className="aspect-square bg-muted relative group">
                  {recipe.image_url ? (
                    <img
                      src={recipe.image_url}
                      alt={recipe.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs">
                      暂无图片
                    </div>
                  )}
                  <div className="absolute top-1 right-1 flex gap-0.5">
                    <Button
                      size="icon"
                      variant="ghost"
                      className="bg-background/90 hover:bg-background h-7 w-7 shadow-sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate({ to: "/edit", search: { id: recipe.id } });
                      }}
                      title="编辑"
                    >
                      <Edit className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="bg-background/90 hover:bg-background h-7 w-7 shadow-sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeletingId(recipe.id);
                      }}
                      title="删除"
                    >
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="bg-background/90 hover:bg-background h-7 w-7 shadow-sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFavorite(recipe.id, recipe.is_favorite);
                      }}
                      title={recipe.is_favorite ? "取消收藏" : "收藏"}
                    >
                      <Heart
                        className={`h-3.5 w-3.5 ${recipe.is_favorite ? "fill-red-500 text-red-500" : ""}`}
                      />
                    </Button>
                  </div>
                </div>

                <CardContent className="p-2">
                  <h3 className="font-semibold text-sm mb-1 line-clamp-1">{recipe.title}</h3>
                  {recipe.category_id && (
                    <span className="inline-block px-1.5 py-0.5 text-[10px] bg-accent rounded-full">
                      {categories.find((c) => c.id === recipe.category_id)?.name || "未分类"}
                    </span>
                  )}
                </CardContent>
              </Card>
            </div>
          ))}
        </div>
      )}
    </div>

    <AlertDialog open={!!deletingId} onOpenChange={(open) => !open && setDeletingId(null)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>确认删除</AlertDialogTitle>
          <AlertDialogDescription>
            确定要删除此菜谱吗？此操作不可恢复。
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>取消</AlertDialogCancel>
          <AlertDialogAction onClick={handleDeleteRecipe} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
            删除
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    </>
  );
}
