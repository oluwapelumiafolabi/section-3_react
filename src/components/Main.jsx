import React, { useEffect, useRef } from "react";
import ClaudeRecipe from "./ClaudeRecipe";
import IngredientsList from "./IngredientsList";
import { getRecipeFromChefClaude } from "../ai";
import { Behavior } from "@google/genai";

export default function Main() {
  const [ingredients, setIngredients] = React.useState([]);
  const [recipe, setRecipe] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");
  const recipeSection = useRef(null);

  function addIngredient(formData) {
    const newIngredient = formData.get("ingredient").trim();
    if (!newIngredient) return; // ignore empty input
    setIngredients((prevIngredients) => [...prevIngredients, newIngredient]);
  }

  useEffect(() => {
    if (recipe && recipeSection) {
      recipeSection.current.scrollIntoView({Behavior:"smooth"});
    }
  }, [recipe]);

  async function getRecipe() {
    setLoading(true);
    setError("");
    setRecipe("");
    try {
      const recipeMarkdown = await getRecipeFromChefClaude(ingredients);
      setRecipe(recipeMarkdown);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main>
      <form action={addIngredient} className="add-ingredient-form">
        <input
          type="text"
          placeholder="e.g. oregano"
          aria-label="Add ingredient"
          name="ingredient"
        />
        <button>Add ingredient</button>
      </form>

      {ingredients.length > 0 && (
        <IngredientsList
          ref={recipeSection}
          ingredients={ingredients}
          getRecipe={getRecipe}
        />
      )}

      {loading && <p>Generating your recipe...</p>}
      {error && <p className="error">{error}</p>}
      {recipe && <ClaudeRecipe recipe={recipe} />}
    </main>
  );
}
