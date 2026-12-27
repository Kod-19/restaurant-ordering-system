import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Helmet } from "react-helmet-async";
import { adminApi } from "../../api/adminClient";

export function AdminMenuItemFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [priceCedis, setPriceCedis] = useState("");
  const [isAvailable, setIsAvailable] = useState(true);
  const [isPopular, setIsPopular] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const { data: categories } = useQuery({
    queryKey: ["admin-categories"],
    queryFn: adminApi.getCategories,
  });

  const { data: existingItem } = useQuery({
    queryKey: ["admin-menu-item", id],
    queryFn: () => adminApi.getMenuItem(id),
    enabled: isEdit,
  });

  useEffect(() => {
    if (existingItem) {
      setName(existingItem.name || "");
      setCategory(existingItem.category ? String(existingItem.category) : "");
      setDescription(existingItem.description || "");
      setPriceCedis((existingItem.price_pesewas / 100).toFixed(2));
      setIsAvailable(Boolean(existingItem.is_available));
      setIsPopular(Boolean(existingItem.is_popular));
    }
  }, [existingItem]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const parsedPrice = Math.round(Number(priceCedis) * 100);
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setError("Enter a valid price in cedis.");
      return;
    }

    const formData = new FormData();
    formData.append("name", name.trim());
    if (category) formData.append("category", category);
    formData.append("description", description.trim());
    formData.append("price_pesewas", String(parsedPrice));
    formData.append("is_available", String(isAvailable));
    formData.append("is_popular", String(isPopular));
    if (imageFile) {
      formData.append("image", imageFile);
    }

    setSaving(true);
    try {
      if (isEdit) {
        await adminApi.updateMenuItem(id, formData);
      } else {
        await adminApi.createMenuItem(formData);
      }
      queryClient.invalidateQueries({ queryKey: ["admin-menu"] });
      navigate("/admin/menu");
    } catch (err) {
      setError(err.message || "Could not save menu item.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>{`${isEdit ? "Edit Dish" : "New Dish"} — Kitchen Admin`}</title>
      </Helmet>

      <div className="mb-4">
        <Link to="/admin/menu" className="text-sm text-accent hover:underline">
          ← Back to menu
        </Link>
      </div>

      <form
        onSubmit={handleSubmit}
        className="max-w-lg bg-surface border rounded-lg p-4 sm:p-6 space-y-4"
      >
        <h1 className="text-xl font-semibold">
          {isEdit ? "Edit Dish" : "Add New Dish"}
        </h1>

        {error && (
          <div className="p-3 rounded-md bg-surface-muted border text-sm text-danger">
            {error}
          </div>
        )}

        <div>
          <label className="block text-sm font-medium mb-1">Dish name</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 min-h-[44px] border rounded-md bg-surface"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full px-3 min-h-[44px] border rounded-md bg-surface"
          >
            <option value="">Uncategorized</option>
            {(categories || []).map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">
            Price (GH₵)
          </label>
          <input
            type="number"
            step="0.01"
            min="0.50"
            required
            value={priceCedis}
            onChange={(e) => setPriceCedis(e.target.value)}
            placeholder="45.00"
            className="w-full px-3 min-h-[44px] border rounded-md bg-surface"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Description</label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3 py-2 border rounded-md bg-surface"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">
            Photo (optional)
          </label>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setImageFile(e.target.files?.[0] || null)}
            className="text-sm text-text-muted"
          />
        </div>

        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={isAvailable}
            onChange={(e) => setIsAvailable(e.target.checked)}
          />
          <span>Available for ordering</span>
        </label>

        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={isPopular}
            onChange={(e) => setIsPopular(e.target.checked)}
          />
          <span>Show as a popular dish</span>
        </label>

        <button
          type="submit"
          disabled={saving}
          className="w-full min-h-[44px] rounded-md bg-accent text-white font-medium hover:bg-accent-hover disabled:opacity-50 cursor-pointer"
        >
          {saving ? "Saving..." : isEdit ? "Save changes" : "Create dish"}
        </button>
      </form>
    </>
  );
}
