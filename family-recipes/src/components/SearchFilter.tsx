import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import type { Category } from "@/types";

interface SearchFilterProps {
  onSearch: (query: string) => void;
  onCategoryFilter: (categoryId: string | null) => void;
  categories: Category[];
}

export function SearchFilter({ onSearch, onCategoryFilter, categories }: SearchFilterProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [showFavorites, setShowFavorites] = useState(false);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchQuery(value);
    onSearch(value);
  };

  const handleCategoryChange = (value: string) => {
    setSelectedCategory(value);
    onCategoryFilter(value === "all" ? null : value);
  };

  const handleFavoriteToggle = (checked: boolean) => {
    setShowFavorites(checked);
    if (checked) {
      onCategoryFilter("favorites");
    } else {
      onCategoryFilter(selectedCategory === "all" ? null : selectedCategory);
    }
  };

  return (
    <div className="flex flex-col gap-4 p-4 bg-card rounded-lg shadow-sm">
      <div className="flex flex-col sm:flex-row gap-3">
        <Input
          placeholder="搜索菜谱..."
          value={searchQuery}
          onChange={handleSearchChange}
          className="flex-1"
        />
        
        <Select value={selectedCategory} onValueChange={handleCategoryChange}>
          <SelectTrigger className="w-full sm:w-[180px]">
            <SelectValue placeholder="选择分类" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">全部分类</SelectItem>
            {categories?.map((category) => (
              <SelectItem key={category.id} value={category.id}>
                {category.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      
      <div className="flex items-center space-x-2">
        <Switch
          id="favorites"
          checked={showFavorites}
          onCheckedChange={handleFavoriteToggle}
        />
        <Label htmlFor="favorites">仅显示收藏</Label>
      </div>
    </div>
  );
}
