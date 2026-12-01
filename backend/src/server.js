import express from "express";
import cors from "cors";
import { ENV } from "./config/env.js";
import { db } from "./config/db.js";
import { favoritesTable, recipesTable } from "./db/schema.js";
import { and, desc, eq } from "drizzle-orm";
import job from "./config/cron.js";

const app = express();
const PORT = ENV.PORT || 5001;

if (ENV.NODE_ENV === "production") job.start();

app.use(cors());
app.use(express.json({ limit: "10mb" }));

app.get("/api/health", (req, res) => {
  res.status(200).json({ success: true });
});

app.post("/api/favorites", async (req, res) => {
  try {
    const { userId, recipeId, title, image, cookTime, servings } = req.body;

    if (!userId || !recipeId || !title) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const newFavorite = await db
      .insert(favoritesTable)
      .values({
        userId,
        recipeId,
        title,
        image,
        cookTime,
        servings,
      })
      .returning();

    res.status(201).json(newFavorite[0]);
  } catch (error) {
    console.log("Error adding favorite", error);
    res.status(500).json({ error: "Something went wrong" });
  }
});

app.get("/api/favorites/:userId", async (req, res) => {
  try {
    const { userId } = req.params;

    const userFavorites = await db
      .select()
      .from(favoritesTable)
      .where(eq(favoritesTable.userId, userId));

    res.status(200).json(userFavorites);
  } catch (error) {
    console.log("Error fetching the favorites", error);
    res.status(500).json({ error: "Something went wrong" });
  }
});

app.delete("/api/favorites/:userId/:recipeId", async (req, res) => {
  try {
    const { userId, recipeId } = req.params;

    await db
      .delete(favoritesTable)
      .where(
        and(eq(favoritesTable.userId, userId), eq(favoritesTable.recipeId, parseInt(recipeId)))
      );

    res.status(200).json({ message: "Favorite removed successfully" });
  } catch (error) {
    console.log("Error removing a favorite", error);
    res.status(500).json({ error: "Something went wrong" });
  }
});

const formatRecipeRow = (row) => ({
  id: `community-${row.id}`,
  title: row.title,
  image: row.image,
  youtubeUrl: row.videoUrl || null,
  category: row.category || "Lainnya",
  area: row.area || null,
  cookTime: row.cookTime || "30 menit",
  servings: row.servings || "4",
  ingredients: JSON.parse(row.ingredients || "[]"),
  instructions: JSON.parse(row.instructions || "[]"),
  authorName: row.authorName || "Masyarakat Umum",
  isCommunity: true,
  createdAt: row.createdAt,
});

app.get("/api/recipes", async (req, res) => {
  try {
    const rows = await db
      .select()
      .from(recipesTable)
      .orderBy(desc(recipesTable.createdAt));

    res.status(200).json(rows.map(formatRecipeRow));
  } catch (error) {
    console.log("Error fetching recipes", error);
    res.status(500).json({ error: "Something went wrong" });
  }
});

app.get("/api/recipes/:id", async (req, res) => {
  try {
    const numericId = parseInt(req.params.id.replace("community-", ""), 10);
    if (Number.isNaN(numericId)) {
      return res.status(400).json({ error: "Invalid recipe id" });
    }

    const rows = await db
      .select()
      .from(recipesTable)
      .where(eq(recipesTable.id, numericId));

    if (!rows.length) {
      return res.status(404).json({ error: "Recipe not found" });
    }

    res.status(200).json(formatRecipeRow(rows[0]));
  } catch (error) {
    console.log("Error fetching recipe detail", error);
    res.status(500).json({ error: "Something went wrong" });
  }
});

app.post("/api/recipes", async (req, res) => {
  try {
    const {
      title,
      image,
      videoUrl,
      category,
      area,
      cookTime,
      servings,
      ingredients,
      instructions,
      authorName,
    } = req.body;

    if (
      !title?.trim() ||
      !image?.trim() ||
      !Array.isArray(ingredients) ||
      ingredients.length === 0 ||
      !Array.isArray(instructions) ||
      instructions.length === 0
    ) {
      return res.status(400).json({
        error: "Judul, gambar, minimal 1 bahan, dan minimal 1 langkah wajib diisi",
      });
    }

    const cleanIngredients = ingredients.map((item) => String(item).trim()).filter(Boolean);
    const cleanInstructions = instructions.map((item) => String(item).trim()).filter(Boolean);

    if (!cleanIngredients.length || !cleanInstructions.length) {
      return res.status(400).json({
        error: "Bahan dan langkah-langkah tidak boleh kosong",
      });
    }

    const inserted = await db
      .insert(recipesTable)
      .values({
        title: title.trim(),
        image: image.trim(),
        videoUrl: videoUrl?.trim() || null,
        category: category?.trim() || "Lainnya",
        area: area?.trim() || null,
        cookTime: cookTime?.trim() || "30 menit",
        servings: servings ? String(servings).trim() : "4",
        ingredients: JSON.stringify(cleanIngredients),
        instructions: JSON.stringify(cleanInstructions),
        authorName: authorName?.trim() || "Masyarakat Umum",
      })
      .returning();

    res.status(201).json(formatRecipeRow(inserted[0]));
  } catch (error) {
    console.log("Error creating recipe", error);
    res.status(500).json({ error: "Something went wrong" });
  }
});

app.listen(PORT, () => {
  console.log("Server is running on PORT:", PORT);
});
