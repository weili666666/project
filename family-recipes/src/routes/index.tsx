import { createFileRoute } from "@tanstack/react-router";
import { RecipeList } from "@/components/RecipeList";

export const Route = createFileRoute("/")({
  component: Index,
});

function Index() {
  return (
    <div className="min-h-screen">
      <RecipeList />
    </div>
  );
}
