import * as FileSystem from "expo-file-system";
import { API_URL } from "../constants/api";

const LOCAL_RECIPES_FILE = `${FileSystem.documentDirectory}community_recipes.json`;
const REQUEST_TIMEOUT_MS = 3000;

const fetchWithTimeout = async (url, options = {}) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timeoutId);
  }
};

const readLocalRecipes = async () => {
  try {
    if (!FileSystem.documentDirectory) return [];
    const info = await FileSystem.getInfoAsync(LOCAL_RECIPES_FILE);
    if (!info.exists) return [];
    const raw = await FileSystem.readAsStringAsync(LOCAL_RECIPES_FILE);
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.warn("Failed to read local community recipes:", error);
    return [];
  }
};

const writeLocalRecipes = async (recipes) => {
  try {
    if (!FileSystem.documentDirectory) return;
    await FileSystem.writeAsStringAsync(LOCAL_RECIPES_FILE, JSON.stringify(recipes));
  } catch (error) {
    console.warn("Failed to write local community recipes:", error);
  }
};

const normalizeRecipe = (recipe) => ({
  ...recipe,
  description:
    recipe.description ||
    (recipe.instructions?.length
      ? recipe.instructions.join(" ").substring(0, 120) + "..."
      : "Resep dari masyarakat umum"),
  cookTime: recipe.cookTime || "30 menit",
  servings: recipe.servings || "4",
  category: recipe.category || "Lainnya",
  isCommunity: true,
});

export const CommunityRecipeAPI = {
  getRecipes: async () => {
    const localRecipes = await readLocalRecipes();
    let remoteRecipes = [];

    try {
      const response = await fetchWithTimeout(`${API_URL}/recipes`);
      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data)) {
          remoteRecipes = data.map(normalizeRecipe);
        }
      }
    } catch {
      // Backend offline or unreachable: fallback to local recipes silently
    }

    const mergedMap = new Map();
    for (const item of [...remoteRecipes, ...localRecipes]) {
      const normalized = normalizeRecipe(item);
      if (!mergedMap.has(String(normalized.id))) {
        mergedMap.set(String(normalized.id), normalized);
      }
    }

    return Array.from(mergedMap.values()).sort((a, b) => {
      const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return timeB - timeA;
    });
  },

  getRecipeById: async (id) => {
    const targetId = String(id);
    const localRecipes = await readLocalRecipes();
    const localMatch = localRecipes.find((item) => String(item.id) === targetId);
    if (localMatch) return normalizeRecipe(localMatch);

    try {
      const response = await fetchWithTimeout(`${API_URL}/recipes/${encodeURIComponent(targetId)}`);
      if (response.ok) {
        const data = await response.json();
        return normalizeRecipe(data);
      }
    } catch {
      // Ignore network errors
    }

    return null;
  },

  createRecipe: async (payload) => {
    const cleanPayload = {
      title: payload.title.trim(),
      image: payload.image.trim(),
      videoUrl: payload.videoUrl?.trim() || null,
      category: payload.category?.trim() || "Lainnya",
      area: payload.area?.trim() || null,
      cookTime: payload.cookTime?.trim() || "30 menit",
      servings: payload.servings ? String(payload.servings).trim() : "4",
      ingredients: payload.ingredients.map((item) => item.trim()).filter(Boolean),
      instructions: payload.instructions.map((item) => item.trim()).filter(Boolean),
      authorName: payload.authorName?.trim() || "Masyarakat Umum",
    };

    try {
      const response = await fetchWithTimeout(`${API_URL}/recipes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cleanPayload),
      });

      if (response.ok) {
        const created = normalizeRecipe(await response.json());
        return { recipe: created, savedTo: "server" };
      }
    } catch {
      // Fallback to local storage when backend is offline
    }

    const localRecipe = normalizeRecipe({
      ...cleanPayload,
      youtubeUrl: cleanPayload.videoUrl,
      id: `local-${Date.now()}`,
      createdAt: new Date().toISOString(),
    });

    const existing = await readLocalRecipes();
    await writeLocalRecipes([localRecipe, ...existing]);

    return { recipe: localRecipe, savedTo: "local" };
  },
};

