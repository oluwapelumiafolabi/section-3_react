// Asks YOUR server for a recipe. No API key here.
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

export async function getRecipeFromChefClaude(ingredientsArr) {
  const res = await fetch(`${API_URL}/api/recipe`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ingredients: ingredientsArr }),
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error || "Something went wrong.");
  }

  return data.recipe;
}
