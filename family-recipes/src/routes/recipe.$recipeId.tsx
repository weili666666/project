import { createFileRoute } from "@tanstack/react-router";
import { RecipeDetail } from "@/components/RecipeDetail";

export const Route = createFileRoute("/recipe/$recipeId")({
  component: RecipeDetailPage,
});

function RecipeDetailPage() {
  const { recipeId } = Route.useParams();
  return <RecipeDetail recipeId={recipeId} />;
}
