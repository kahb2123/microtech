import { useState, useEffect } from "react";
import LocalizedText from "../components/LocalizedText";
import API from "../services/api";
import { Search, Plus, Trash2, Edit3 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import ProductImage from "../components/ProductImage";
import { useLanguage } from "../context/LanguageContext";
import { getImageUrl } from "../utils/imageUrl";

const AdminCategories = () => {
  const { t } = useLanguage();
  const { hasPermission } = useAuth();
  const canManageCategories = hasPermission("manage_categories");
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modal, setModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({ name: "", description: "", slug: "", is_active: true });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");

  useEffect(() => {
    if (!imageFile) {
      setImagePreview("");
      return undefined;
    }
    const previewUrl = URL.createObjectURL(imageFile);
    setImagePreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [imageFile]);

  const loadCategories = async () => {
    try {
      const response = await API.get("/categories");
      setCategories(response.data.data?.data || response.data.data || response.data || []);
    } catch (err) {
      alert(err.response?.data?.message || t("Could not load categories"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    const formData = new FormData();
    Object.entries(form).forEach(([key, value]) => {
      if (key !== "image_url") formData.append(key, value === undefined || value === null ? "" : value);
    });
    if (imageFile) formData.append("image", imageFile);

    try {
      const uploadConfig = { headers: { "Content-Type": "multipart/form-data" } };
      if (editMode) await API.put(`/categories/${selected}`, formData, uploadConfig);
      else await API.post("/categories", formData, uploadConfig);
      setModal(false);
      setImageFile(null);
      await loadCategories();
    } catch (err) {
      alert(err.response?.data?.message || t("Could not save category"));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id) => {
    if (!confirm(t("Delete this category?"))) return;
    try {
      await API.delete(`/categories/${id}`);
      await loadCategories();
    } catch (err) {
      alert(err.response?.data?.message || t("Could not delete category"));
    }
  };

  return (
    <div className="p-3 sm:p-6">
      <div className="mb-5 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold text-dark"><LocalizedText>Categories</LocalizedText></h1>
        {canManageCategories && (
          <button onClick={() => { setEditMode(false); setSelected(null); setForm({ name: "", description: "", slug: "", is_active: true }); setImageFile(null); setModal(true); }} className="btn-primary w-full gap-2 px-4 py-2.5 sm:w-auto"><Plus size={18} /> {t("Add Category")}</button>
        )}
      </div>
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="category-table-container overflow-x-auto">
          <table className="table category-table">
            <thead><tr><th>#</th><th>{t("Image")}</th><th>{t("Name")}</th><th>{t("Slug")}</th><th>{t("Description")}</th><th className="text-center">{t("Status")}</th><th className="text-right">{t("Action")}</th></tr></thead>
            <tbody>
              {loading ? <tr><td colSpan="7" className="text-center py-8 text-gray-500">{t("Loading...")}</td></tr> : categories.map((c) => (
                <tr key={c.id} className="hover:bg-gray-50">
                  <td data-label="#" className="text-sm text-gray-500">{c.id}</td>
                  <td data-label={t("Image")}><ProductImage src={c.image_url} alt={c.name} className="h-10 w-10 rounded object-cover" /></td>
                  <td data-label={t("Name")} className="text-sm font-medium text-dark">{c.name}</td>
                  <td data-label={t("Slug")} className="text-sm text-gray-500">{c.slug}</td>
                  <td data-label={t("Description")} className="text-sm text-gray-500">{c.description || "-"}</td>
                  <td data-label={t("Status")} className="text-center text-sm"><span className={`px-2 py-0.5 rounded text-xs font-medium ${c.is_active?'bg-green-100 text-green-600':'bg-red-100 text-red-600'}`}>{c.is_active ? t("Active") : t("Inactive")}</span></td>
                  <td data-label={t("Action")} className="text-sm text-right">
                    {canManageCategories && (
                      <>
                        <button onClick={() => { setEditMode(true); setForm({ name: c.name || "", description: c.description || "", slug: c.slug || "", is_active: Boolean(c.is_active), image_url: c.image_url || "" }); setImageFile(null); setSelected(c.id); setModal(true); }} className="text-primary hover:underline mr-2">{t("Edit")}</button>
                        <button onClick={() => remove(c.id)} className="text-gray-400 hover:text-red-500">{t("Delete")}</button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className={`fixed inset-0 z-50 ${modal ? 'flex items-center justify-center p-4' : 'hidden'}`}>
        <div className="fixed inset-0 bg-black/50" onClick={() => setModal(false)} />
        <div role="dialog" aria-modal="true" className="relative z-10 max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-xl bg-white p-4 shadow-xl sm:p-6">
          <h3 className="text-xl font-bold text-dark mb-4">{t(editMode ? "Edit Category" : "Add Category")}</h3>
          <form onSubmit={save} className="space-y-3">
            <div><label className="label">{t("Name")} *</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
            <div><label className="label">{t("Slug")} *</label><input className="input" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="laptops" required /></div>
            <div><label className="label">{t("Description")}</label><textarea className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows="2" /></div>
            <div>
              <label className="label">{t("Category Image")}</label>
              <input type="file" accept="image/*" onChange={(e) => setImageFile(e.target.files?.[0] || null)} className="mt-2 block w-full text-sm text-gray-500" />
              {(imagePreview || form.image_url) && (
                <img src={getImageUrl(imagePreview || form.image_url)} alt={t("Category preview")} className="mt-3 h-24 w-24 rounded-lg border border-gray-200 object-cover" />
              )}
            </div>
            <div className="flex items-center gap-2"><input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} className="rounded text-primary" /><span className="text-sm text-dark">{t("Active")}</span></div>
            <div className="flex justify-end gap-3 pt-4 border-t">
              <button type="button" onClick={() => setModal(false)} className="px-4 py-2 rounded-lg text-gray-600 hover:bg-gray-100">{t("Cancel")}</button>
              <button type="submit" disabled={saving} className="btn-primary px-6 disabled:opacity-50">{saving ? t("Saving...") : t("Save")}</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AdminCategories;

