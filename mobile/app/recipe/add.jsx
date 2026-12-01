import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  Alert,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { LinearGradient } from "expo-linear-gradient";
import { COLORS } from "../../constants/colors";
import { CommunityRecipeAPI } from "../../services/communityRecipeAPI";

const CATEGORIES = ["Beef", "Chicken", "Pork", "Lainnya"];

const AddRecipeScreen = () => {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [authorName, setAuthorName] = useState("");
  const [image, setImage] = useState("");
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [category, setCategory] = useState("Beef");
  const [area, setArea] = useState("Indonesia");
  const [cookTime, setCookTime] = useState("30 menit");
  const [servings, setServings] = useState("4");
  const [ingredients, setIngredients] = useState([""]);
  const [instructions, setInstructions] = useState([""]);
  const [submitting, setSubmitting] = useState(false);

  const pickImageFromLibrary = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Izin Diperlukan", "Izinkan akses galeri untuk memilih foto resep.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [16, 10],
      quality: 0.5,
      base64: true,
    });

    if (!result.canceled && result.assets?.[0]) {
      const asset = result.assets[0];
      const uri = asset.base64
        ? `data:${asset.mimeType || "image/jpeg"};base64,${asset.base64}`
        : asset.uri;
      setImage(uri);
      setImageUrlInput("");
    }
  };

  const pickImageFromCamera = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Izin Diperlukan", "Izinkan akses kamera untuk mengambil foto resep.");
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [16, 10],
      quality: 0.5,
      base64: true,
    });

    if (!result.canceled && result.assets?.[0]) {
      const asset = result.assets[0];
      const uri = asset.base64
        ? `data:${asset.mimeType || "image/jpeg"};base64,${asset.base64}`
        : asset.uri;
      setImage(uri);
      setImageUrlInput("");
    }
  };

  const handleImageUrlChange = (text) => {
    setImageUrlInput(text);
    if (text.trim()) {
      setImage(text.trim());
    } else if (!image.startsWith("data:") && !image.startsWith("file:")) {
      setImage("");
    }
  };

  const updateIngredient = (index, value) => {
    setIngredients((prev) => prev.map((item, i) => (i === index ? value : item)));
  };

  const addIngredient = () => {
    setIngredients((prev) => [...prev, ""]);
  };

  const removeIngredient = (index) => {
    if (ingredients.length <= 1) return;
    setIngredients((prev) => prev.filter((_, i) => i !== index));
  };

  const updateInstruction = (index, value) => {
    setInstructions((prev) => prev.map((item, i) => (i === index ? value : item)));
  };

  const addInstruction = () => {
    setInstructions((prev) => [...prev, ""]);
  };

  const removeInstruction = (index) => {
    if (instructions.length <= 1) return;
    setInstructions((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    const cleanIngredients = ingredients.map((i) => i.trim()).filter(Boolean);
    const cleanInstructions = instructions.map((s) => s.trim()).filter(Boolean);

    if (!title.trim()) {
      Alert.alert("Data Belum Lengkap", "Judul resep wajib diisi.");
      return;
    }
    if (!image.trim()) {
      Alert.alert("Data Belum Lengkap", "Silakan pilih gambar atau masukkan URL gambar resep.");
      return;
    }
    if (cleanIngredients.length === 0) {
      Alert.alert("Data Belum Lengkap", "Minimal isi 1 bahan resep.");
      return;
    }
    if (cleanInstructions.length === 0) {
      Alert.alert("Data Belum Lengkap", "Minimal isi 1 langkah memasak.");
      return;
    }

    setSubmitting(true);
    try {
      const { recipe } = await CommunityRecipeAPI.createRecipe({
        title,
        authorName,
        image,
        videoUrl,
        category,
        area,
        cookTime,
        servings,
        ingredients: cleanIngredients,
        instructions: cleanInstructions,
      });

      Alert.alert("Berhasil!", "Resep kamu berhasil ditambahkan dan dapat dilihat masyarakat.", [
        {
          text: "Lihat Resep",
          onPress: () => router.replace(`/recipe/${recipe.id}`),
        },
        {
          text: "Kembali ke Beranda",
          onPress: () => router.back(),
        },
      ]);
    } catch (error) {
      console.error("Error submitting recipe:", error);
      Alert.alert("Gagal", "Terjadi kesalahan saat menyimpan resep. Silakan coba lagi.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Tambah Resep Masyarakat</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* GAMBAR RESEP */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <LinearGradient colors={[COLORS.primary, COLORS.primary + "80"]} style={styles.sectionIcon}>
              <Ionicons name="image" size={16} color={COLORS.white} />
            </LinearGradient>
            <Text style={styles.sectionTitle}>Gambar Resep *</Text>
          </View>

          {image ? (
            <View style={styles.imagePreviewWrapper}>
              <Image source={{ uri: image }} style={styles.imagePreview} contentFit="cover" />
              <TouchableOpacity
                style={styles.removeImageBtn}
                onPress={() => {
                  setImage("");
                  setImageUrlInput("");
                }}
              >
                <Ionicons name="close" size={18} color={COLORS.white} />
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.imagePlaceholder}>
              <Ionicons name="camera-outline" size={40} color={COLORS.textLight} />
              <Text style={styles.imagePlaceholderText}>Belum ada gambar dipilih</Text>
            </View>
          )}

          <View style={styles.imageActionRow}>
            <TouchableOpacity style={styles.imagePickerBtn} onPress={pickImageFromLibrary}>
              <Ionicons name="images-outline" size={18} color={COLORS.primary} />
              <Text style={styles.imagePickerText}>Pilih dari Galeri</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.imagePickerBtn} onPress={pickImageFromCamera}>
              <Ionicons name="camera-outline" size={18} color={COLORS.primary} />
              <Text style={styles.imagePickerText}>Ambil Foto</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.inputLabel}>Atau tempel URL Gambar</Text>
          <TextInput
            style={styles.input}
            placeholder="https://contoh.com/gambar-makanan.jpg"
            placeholderTextColor="#999"
            value={imageUrlInput}
            onChangeText={handleImageUrlChange}
            autoCapitalize="none"
            keyboardType="url"
          />
        </View>

        {/* INFORMASI RESEP */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <LinearGradient colors={["#FF6B6B", "#FF8E53"]} style={styles.sectionIcon}>
              <Ionicons name="restaurant" size={16} color={COLORS.white} />
            </LinearGradient>
            <Text style={styles.sectionTitle}>Informasi Resep</Text>
          </View>

          <Text style={styles.inputLabel}>Nama Resep *</Text>
          <TextInput
            style={styles.input}
            placeholder="Contoh: Rendang Daging Sapi Empuk"
            placeholderTextColor="#999"
            value={title}
            onChangeText={setTitle}
          />

          <Text style={styles.inputLabel}>Nama Pembuat (Opsional)</Text>
          <TextInput
            style={styles.input}
            placeholder="Default: Masyarakat Umum"
            placeholderTextColor="#999"
            value={authorName}
            onChangeText={setAuthorName}
          />

          <Text style={styles.inputLabel}>Kategori</Text>
          <View style={styles.categoryRow}>
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <TouchableOpacity
                  key={cat}
                  style={[styles.categoryChip, active && styles.categoryChipActive]}
                  onPress={() => setCategory(cat)}
                >
                  <Text style={[styles.categoryChipText, active && styles.categoryChipTextActive]}>
                    {cat}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.twoColRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.inputLabel}>Waktu Masak</Text>
              <TextInput
                style={styles.input}
                placeholder="30 menit"
                placeholderTextColor="#999"
                value={cookTime}
                onChangeText={setCookTime}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.inputLabel}>Porsi</Text>
              <TextInput
                style={styles.input}
                placeholder="4"
                placeholderTextColor="#999"
                value={servings}
                onChangeText={setServings}
              />
            </View>
          </View>

          <Text style={styles.inputLabel}>Asal Masakan (Opsional)</Text>
          <TextInput
            style={styles.input}
            placeholder="Contoh: Indonesia"
            placeholderTextColor="#999"
            value={area}
            onChangeText={setArea}
          />
        </View>

        {/* LINK VIDEO (OPSIONAL) */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <LinearGradient colors={["#FF0000", "#CC0000"]} style={styles.sectionIcon}>
              <Ionicons name="play" size={16} color={COLORS.white} />
            </LinearGradient>
            <Text style={styles.sectionTitle}>Link Video Tutorial (Opsional)</Text>
          </View>

          <TextInput
            style={styles.input}
            placeholder="https://www.youtube.com/watch?v=..."
            placeholderTextColor="#999"
            value={videoUrl}
            onChangeText={setVideoUrl}
            autoCapitalize="none"
            keyboardType="url"
          />
          <Text style={styles.helperText}>
            Kosongkan jika tidak ada video. Mendukung link YouTube.
          </Text>
        </View>

        {/* BAHAN-BAHAN */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <LinearGradient colors={[COLORS.primary, COLORS.primary + "80"]} style={styles.sectionIcon}>
              <Ionicons name="list" size={16} color={COLORS.white} />
            </LinearGradient>
            <Text style={styles.sectionTitle}>Bahan-Bahan *</Text>
            <View style={styles.countBadge}>
              <Text style={styles.countText}>{ingredients.length}</Text>
            </View>
          </View>

          {ingredients.map((ingredient, index) => (
            <View key={index} style={styles.dynamicRow}>
              <View style={styles.numberBadge}>
                <Text style={styles.numberBadgeText}>{index + 1}</Text>
              </View>
              <TextInput
                style={[styles.input, styles.dynamicInput]}
                placeholder={`Bahan ${index + 1} (misal: 500g daging sapi)`}
                placeholderTextColor="#999"
                value={ingredient}
                onChangeText={(text) => updateIngredient(index, text)}
              />
              {ingredients.length > 1 && (
                <TouchableOpacity style={styles.deleteBtn} onPress={() => removeIngredient(index)}>
                  <Ionicons name="trash-outline" size={18} color="#E53935" />
                </TouchableOpacity>
              )}
            </View>
          ))}

          <TouchableOpacity style={styles.addRowBtn} onPress={addIngredient}>
            <Ionicons name="add-circle-outline" size={20} color={COLORS.primary} />
            <Text style={styles.addRowText}>Tambah Bahan</Text>
          </TouchableOpacity>
        </View>

        {/* LANGKAH-LANGKAH */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <LinearGradient colors={["#9C27B0", "#673AB7"]} style={styles.sectionIcon}>
              <Ionicons name="book" size={16} color={COLORS.white} />
            </LinearGradient>
            <Text style={styles.sectionTitle}>Langkah-Langkah *</Text>
            <View style={styles.countBadge}>
              <Text style={styles.countText}>{instructions.length}</Text>
            </View>
          </View>

          {instructions.map((step, index) => (
            <View key={index} style={styles.stepCard}>
              <View style={styles.stepTopRow}>
                <View style={styles.stepBadge}>
                  <Text style={styles.stepBadgeText}>Langkah {index + 1}</Text>
                </View>
                {instructions.length > 1 && (
                  <TouchableOpacity onPress={() => removeInstruction(index)}>
                    <Ionicons name="trash-outline" size={18} color="#E53935" />
                  </TouchableOpacity>
                )}
              </View>
              <TextInput
                style={[styles.input, styles.multilineInput]}
                placeholder={`Jelaskan langkah ke-${index + 1}...`}
                placeholderTextColor="#999"
                value={step}
                onChangeText={(text) => updateInstruction(index, text)}
                multiline
                textAlignVertical="top"
              />
            </View>
          ))}

          <TouchableOpacity style={styles.addRowBtn} onPress={addInstruction}>
            <Ionicons name="add-circle-outline" size={20} color={COLORS.primary} />
            <Text style={styles.addRowText}>Tambah Langkah</Text>
          </TouchableOpacity>
        </View>

        {/* SUBMIT BUTTON */}
        <TouchableOpacity
          style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
          onPress={handleSubmit}
          disabled={submitting}
          activeOpacity={0.85}
        >
          <LinearGradient
            colors={[COLORS.primary, COLORS.primary + "CC"]}
            style={styles.submitGradient}
          >
            {submitting ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <>
                <Ionicons name="checkmark-circle" size={22} color={COLORS.white} />
                <Text style={styles.submitText}>Publikasikan Resep</Text>
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default AddRecipeScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.background,
    alignItems: "center",
    justifyContent: "center",
  },
  topBarTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.text,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
    gap: 16,
  },
  sectionCard: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 16,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 14,
  },
  sectionIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: COLORS.text,
    flex: 1,
  },
  countBadge: {
    backgroundColor: COLORS.primary + "1A",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  countText: {
    color: COLORS.primary,
    fontWeight: "700",
    fontSize: 12,
  },
  imagePreviewWrapper: {
    position: "relative",
    borderRadius: 14,
    overflow: "hidden",
    marginBottom: 12,
  },
  imagePreview: {
    width: "100%",
    height: 190,
  },
  removeImageBtn: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(0,0,0,0.6)",
    alignItems: "center",
    justifyContent: "center",
  },
  imagePlaceholder: {
    height: 150,
    borderRadius: 14,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
    gap: 8,
  },
  imagePlaceholderText: {
    fontSize: 13,
    color: "#777",
  },
  imageActionRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 14,
  },
  imagePickerBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary + "10",
  },
  imagePickerText: {
    color: COLORS.primary,
    fontWeight: "600",
    fontSize: 13,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.text,
    marginBottom: 6,
    marginTop: 6,
  },
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: COLORS.text,
  },
  helperText: {
    fontSize: 12,
    color: "#777",
    marginTop: 6,
  },
  categoryRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 6,
  },
  categoryChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  categoryChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  categoryChipText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.text,
  },
  categoryChipTextActive: {
    color: COLORS.white,
  },
  twoColRow: {
    flexDirection: "row",
    gap: 12,
  },
  dynamicRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 10,
  },
  numberBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  numberBadgeText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: "700",
  },
  dynamicInput: {
    flex: 1,
  },
  deleteBtn: {
    padding: 8,
  },
  stepCard: {
    backgroundColor: COLORS.background,
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  stepTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  stepBadge: {
    backgroundColor: COLORS.primary + "1A",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  stepBadgeText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: "700",
  },
  multilineInput: {
    minHeight: 74,
    backgroundColor: COLORS.card,
  },
  addRowBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: COLORS.primary,
    marginTop: 4,
  },
  addRowText: {
    color: COLORS.primary,
    fontWeight: "600",
    fontSize: 14,
  },
  submitBtn: {
    borderRadius: 16,
    overflow: "hidden",
    marginTop: 4,
  },
  submitGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
  },
  submitText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: "700",
  },
});

