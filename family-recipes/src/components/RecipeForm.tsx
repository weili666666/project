import { useState, useEffect } from "react";
import { supabase } from "@/supabase/client";
import type { Recipe, RecipeFormData, Category } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Trash2 } from "lucide-react";
import { decode } from "base64-arraybuffer";
import { toast } from "sonner";

interface RecipeFormProps {
  recipe?: Recipe;
  onSubmit: (data: RecipeFormData) => void;
  onCancel: () => void;
}

export function RecipeForm({ recipe, onSubmit, onCancel }: RecipeFormProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [formData, setFormData] = useState<RecipeFormData>({
    title: "",
    description: "",
    category_ids: [],
    ingredients: [{ name: "", amount: "" }],
    steps: [{ order: 1, content: "" }],
    video_url: "",
    prep_time: null,
    cook_time: null,
    servings: null,
  });
  const [uploading, setUploading] = useState(false);
  const [timeError, setTimeError] = useState<string>("");

  useEffect(() => {
    loadCategories();
    if (recipe) {
      let parsedIngredients = [{ name: "", amount: "" }];
      let parsedSteps = [{ order: 1, content: "" }];

      try {
        if (recipe.ingredients) {
          const ing = typeof recipe.ingredients === "string"
            ? JSON.parse(recipe.ingredients)
            : recipe.ingredients;
          parsedIngredients = Array.isArray(ing) && ing.length > 0 ? ing : [{ name: "", amount: "" }];
        }
      } catch (e) {
        console.warn("解析食材失败:", e);
      }

      try {
        if (recipe.steps) {
          const stp = typeof recipe.steps === "string"
            ? JSON.parse(recipe.steps)
            : recipe.steps;
          parsedSteps = Array.isArray(stp) && stp.length > 0 ? stp : [{ order: 1, content: "" }];
        }
      } catch (e) {
        console.warn("解析步骤失败:", e);
      }

      // 加载该菜谱的多个分类
      loadRecipeCategories(recipe.id).then((categoryIds) => {
        setFormData({
          title: recipe.title,
          description: recipe.description || "",
          category_ids: categoryIds,
          ingredients: parsedIngredients,
          steps: parsedSteps,
          video_url: recipe.video_url || undefined,
          prep_time: recipe.prep_time ?? null,
          cook_time: recipe.cook_time ?? null,
          servings: recipe.servings ?? null,
          image_url: recipe.image_url || undefined,
        });
      });
    }
  }, [recipe]);

  const loadCategories = async () => {
    const { data } = await supabase.from("categories").select("*").order("name");
    if (data) setCategories(data);
  };

  const loadRecipeCategories = async (recipeId: string): Promise<string[]> => {
    const { data } = await supabase
      .from("recipe_categories")
      .select("category_id")
      .eq("recipe_id", recipeId);
    return data?.map((item) => item.category_id) || [];
  };

  const compressImage = (file: File, maxWidth = 800, quality = 0.7): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const reader = new FileReader();

      reader.onload = (e) => {
        img.src = e.target?.result as string;
      };

      img.onload = () => {
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;

        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("无法创建画布上下文"));
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve(blob);
            } else {
              reject(new Error("压缩失败"));
            }
          },
          "image/jpeg",
          quality
        );
      };

      img.onerror = () => reject(new Error("图片加载失败"));
      reader.onerror = () => reject(new Error("文件读取失败"));
      reader.readAsDataURL(file);
    });
  };

  const handleImageUpload = async (file: File) => {
    setUploading(true);
    try {
      const compressedBlob = await compressImage(file, 800, 0.7);
      const compressedFile = new File([compressedBlob], file.name, { type: "image/jpeg" });

      const reader = new FileReader();
      reader.onload = async (e) => {
        const base64 = (e.target?.result as string).split(",")[1];
        const fileName = `${Date.now()}-${file.name.replace(/\.[^/.]+$/, "")}.jpg`;
        const { data, error } = await supabase.storage
          .from("recipe-images")
          .upload(fileName, decode(base64), { contentType: "image/jpeg" });

        if (error) throw error;
        const { data: urlData } = supabase.storage.from("recipe-images").getPublicUrl(fileName);
        setFormData((prev) => ({ ...prev, image_url: urlData.publicUrl }));
        setUploading(false);
      };
      reader.readAsDataURL(compressedFile);
    } catch (err) {
      console.error("上传失败:", err);
      toast.error("图片上传失败");
      setUploading(false);
    }
  };

  const addIngredient = () => {
    setFormData((prev) => ({
      ...prev,
      ingredients: [...prev.ingredients, { name: "", amount: "" }],
    }));
  };

  const removeIngredient = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      ingredients: prev.ingredients.filter((_, i) => i !== index),
    }));
  };

  const updateIngredient = (index: number, field: "name" | "amount", value: string) => {
    setFormData((prev) => {
      const newIngredients = [...prev.ingredients];
      newIngredients[index] = { ...newIngredients[index], [field]: value };
      return { ...prev, ingredients: newIngredients };
    });
  };

  const addStep = () => {
    setFormData((prev) => ({
      ...prev,
      steps: [...prev.steps, { order: prev.steps.length + 1, content: "" }],
    }));
  };

  const removeStep = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      steps: prev.steps.filter((_, i) => i !== index).map((step, i) => ({ ...step, order: i + 1 })),
    }));
  };

  const updateStep = (index: number, content: string) => {
    setFormData((prev) => {
      const newSteps = [...prev.steps];
      newSteps[index] = { ...newSteps[index], content };
      return { ...prev, steps: newSteps };
    });
  };

  const validateTime = (): boolean => {
    if (formData.prep_time != null && formData.prep_time < 0) {
      setTimeError("准备时间不能为负数");
      return false;
    }
    if (formData.cook_time != null && formData.cook_time < 0) {
      setTimeError("烹饪时间不能为负数");
      return false;
    }
    setTimeError("");
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateTime()) {
      return;
    }

    onSubmit(formData);
  };

  const toggleCategory = (categoryId: string) => {
    setFormData((prev) => {
      const currentIds = prev.category_ids || [];
      const newIds = currentIds.includes(categoryId)
        ? currentIds.filter((id) => id !== categoryId)
        : [...currentIds, categoryId];
      return { ...prev, category_ids: newIds };
    });
  };

  return (
    <Card className="max-w-full mx-2">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg">{recipe ? "编辑菜谱" : "新增菜谱"}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>封面图片</Label>
            {formData.image_url && (
              <img src={formData.image_url} alt="预览" className="w-full h-40 object-cover rounded-lg mb-2" />
            )}
            <div className="flex gap-2">
              <Input
                type="file"
                accept="image/*"
                onChange={(e) => e.target.files?.[0] && handleImageUpload(e.target.files[0])}
                disabled={uploading}
                className="text-sm"
              />
              {uploading && <span className="text-xs text-muted-foreground">上传中...</span>}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="title">标题 *</Label>
            <Input
              id="title"
              value={formData.title}
              onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
              required
              className="h-9"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">简介</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
              rows={2}
              className="text-sm"
            />
          </div>

          <div className="space-y-2">
            <Label>分类（可多选）</Label>
            <div className="border rounded-lg p-2 max-h-[150px] overflow-y-auto space-y-1.5">
              {categories.map((cat) => (
                <div key={cat.id} className="flex items-center space-x-2">
                  <Checkbox
                    id={`cat-${cat.id}`}
                    checked={(formData.category_ids || []).includes(cat.id)}
                    onCheckedChange={() => toggleCategory(cat.id)}
                    className="h-4 w-4"
                  />
                  <label htmlFor={`cat-${cat.id}`} className="text-sm cursor-pointer flex-1">
                    {cat.name}
                  </label>
                </div>
              ))}
            </div>
          </div>

          {timeError && (
            <div className="text-xs text-destructive bg-destructive/10 px-2 py-1.5 rounded">
              {timeError}
            </div>
          )}

          <div className="grid grid-cols-3 gap-2">
            <div className="space-y-1.5">
              <Label className="text-xs">准备时间(分)</Label>
              <Input
                type="number"
                min="0"
                value={formData.prep_time ?? ""}
                onChange={(e) => {
                  const val = e.target.value === "" ? null : parseInt(e.target.value);
                  setFormData((prev) => ({ ...prev, prep_time: val }));
                }}
                className="h-8 text-sm"
                placeholder="分钟"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">烹饪时间(分)</Label>
              <Input
                type="number"
                min="0"
                value={formData.cook_time ?? ""}
                onChange={(e) => {
                  const val = e.target.value === "" ? null : parseInt(e.target.value);
                  setFormData((prev) => ({ ...prev, cook_time: val }));
                }}
                className="h-8 text-sm"
                placeholder="分钟"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">份量</Label>
              <Input
                type="number"
                min="1"
                value={formData.servings ?? ""}
                onChange={(e) => {
                  const val = e.target.value === "" ? null : parseInt(e.target.value);
                  setFormData((prev) => ({ ...prev, servings: val }));
                }}
                className="h-8 text-sm"
                placeholder="人份"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-sm">食材</Label>
            {formData.ingredients.map((ing, idx) => (
              <div key={idx} className="flex gap-1.5">
                <Input
                  placeholder="食材名称"
                  value={ing.name}
                  onChange={(e) => updateIngredient(idx, "name", e.target.value)}
                  className="h-8 text-sm flex-1"
                />
                <Input
                  placeholder="用量"
                  value={ing.amount}
                  onChange={(e) => updateIngredient(idx, "amount", e.target.value)}
                  className="w-20 h-8 text-sm"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => removeIngredient(idx)}
                  disabled={formData.ingredients.length === 1}
                  className="h-8 w-8"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={addIngredient} className="h-8 text-xs">
              <Plus className="h-3.5 w-3.5 mr-1" /> 添加食材
            </Button>
          </div>

          <div className="space-y-2">
            <Label className="text-sm">步骤</Label>
            {formData.steps.map((step, idx) => (
              <div key={idx} className="flex gap-1.5">
                <span className="flex items-center text-muted-foreground w-6 text-xs">{step.order}.</span>
                <Textarea
                  placeholder={`步骤 ${step.order}`}
                  value={step.content}
                  onChange={(e) => updateStep(idx, e.target.value)}
                  rows={2}
                  className="flex-1 text-sm min-h-[60px]"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => removeStep(idx)}
                  disabled={formData.steps.length === 1}
                  className="h-8 w-8 shrink-0"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={addStep} className="h-8 text-xs">
              <Plus className="h-3.5 w-3.5 mr-1" /> 添加步骤
            </Button>
          </div>

          <div className="space-y-2">
            <Label htmlFor="video_url" className="text-sm">视频链接</Label>
            <Input
              id="video_url"
              placeholder="https://..."
              value={formData.video_url || ""}
              onChange={(e) => setFormData((prev) => ({ ...prev, video_url: e.target.value }))}
              className="h-8 text-sm"
            />
          </div>

          <div className="flex gap-2 justify-end pt-2">
            <Button type="button" variant="outline" onClick={onCancel} size="sm" className="h-8 text-xs">
              取消
            </Button>
            <Button type="submit" size="sm" className="h-8 text-xs">{recipe ? "保存修改" : "创建菜谱"}</Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
