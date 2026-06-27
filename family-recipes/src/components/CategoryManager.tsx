import { useState } from "react";
import { supabase } from "@/supabase/client";
import type { Category } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog";
import { Plus, Trash2, Settings, AlertCircle } from "lucide-react";
import { toast } from "sonner";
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

interface CategoryManagerProps {
  categories: Category[];
  onCategoriesChange: (categories: Category[]) => void;
}

export function CategoryManager({ categories, onCategoriesChange }: CategoryManagerProps) {
  const [open, setOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [adding, setAdding] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function handleAddCategory() {
    const trimmedName = newCategoryName.trim();
    if (!trimmedName) {
      toast.error("请输入分类名称");
      return;
    }

    if (trimmedName.length > 20) {
      toast.error("分类名称不能超过20个字符");
      return;
    }

    setAdding(true);
    try {
      const { data, error } = await supabase
        .from("categories")
        .insert({ name: trimmedName })
        .select()
        .single();

      if (error) {
        if (error.code === "23505") {
          toast.error("该分类已存在");
        } else {
          throw error;
        }
        return;
      }

      if (data) {
        onCategoriesChange([...categories, data].sort((a, b) => a.name.localeCompare(b.name)));
        setNewCategoryName("");
        toast.success("添加成功");
      }
    } catch (err) {
      toast.error("添加失败");
      console.error(err);
    } finally {
      setAdding(false);
    }
  }

  async function confirmDeleteCategory(categoryId: string) {
    setDeletingId(categoryId);
  }

  async function handleDeleteCategory() {
    if (!deletingId) return;

    try {
      const { error } = await supabase
        .from("categories")
        .delete()
        .eq("id", deletingId);

      if (error) throw error;

      onCategoriesChange(categories.filter((c) => c.id !== deletingId));
      toast.success("删除成功");
      setDeletingId(null);
    } catch (err) {
      toast.error("删除失败");
      console.error(err);
    }
  }

  const sortedCategories = [...categories].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" size="icon" className="shrink-0 h-8 w-8" title="管理分类">
            <Settings className="h-3.5 w-3.5" />
          </Button>
        </DialogTrigger>
        <DialogContent className="w-[95vw] max-w-sm sm:max-w-md max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base">管理分类</DialogTitle>
            <DialogDescription className="text-xs">
              添加或删除菜谱分类，最多20个字符
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 mt-3">
            <div className="flex gap-2">
              <Input
                placeholder="输入新分类名称"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAddCategory()}
                maxLength={20}
                className="h-8 text-sm"
              />
              <Button onClick={handleAddCategory} disabled={adding || !newCategoryName.trim()} size="sm" className="h-8 text-xs">
                <Plus className="h-3.5 w-3.5 mr-1" />
                添加
              </Button>
            </div>

            <div className="border rounded-lg divide-y max-h-[250px] overflow-y-auto">
              {sortedCategories.length === 0 ? (
                <div className="text-center text-muted-foreground py-6">
                  <AlertCircle className="h-6 w-6 mx-auto mb-1.5 opacity-50" />
                  <p className="text-sm">暂无分类</p>
                </div>
              ) : (
                sortedCategories.map((category) => (
                  <div
                    key={category.id}
                    className="flex items-center justify-between p-2.5 hover:bg-muted/50 transition-colors"
                  >
                    <span className="flex-1 font-medium text-sm pr-2">{category.name}</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => confirmDeleteCategory(category.id)}
                      className="h-7 w-7 text-destructive shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))
              )}
            </div>

            <div className="text-xs text-muted-foreground text-center">
              共 {sortedCategories.length} 个分类
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deletingId} onOpenChange={(open) => !open && setDeletingId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除</AlertDialogTitle>
            <AlertDialogDescription>
              确定要删除此分类吗？关联的菜谱将变为未分类状态，此操作不可恢复。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteCategory} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
