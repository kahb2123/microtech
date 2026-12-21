import { useState, useEffect } from "react";
import API from "../services/api";
import { Search, Plus, Trash2, Edit3 } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const AdminCategories = () => {
  const { hasPermission } = useAuth();
  const canManageCategories = hasPermission("manage_categories");
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({ name: "", description: "", slug: "", is_active: true });

  useEffect(() => {
    API.get("/categories").then((r) => { setCategories(r.data.data?.data || r.data.data || r.data || []); setLoading(false); });
  }, []);

  const save = async (e) => {
    e.preventDefault();
    if (editMode) await API.put(`/categories/${selected}`, form);
    else await API.post("/categories", form);
    setModal(false);
    API.get("/categories").then((r) => setCategories(r.data.data?.data || r.data.data || r.data || []));
  };

  const remove = async (id) => {
    if (!confirm("Delete this category?")) return;
    await API.delete(`/categories/${id}`);
    API.get("/categories").then((r) => setCategories(r.data.data?.data || r.data.data || r.data || []));
  };

  return (
    <div className="p-3 sm:p-6">
      <div className="mb-5 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold text-dark">Categories</h1>
        {canManageCategories && (
          <button onClick={() => { setEditMode(false); setForm({ name: "", description: "", slug: "", is_active: true }); setModal(true); }} className="btn-primary w-full gap-2 px-4 py-2.5 sm:w-auto"><Plus size={18} /> Add Category</button>
        )}
      </div>
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="category-table-container overflow-x-auto">
          <table className="table category-table">
            <thead><tr><th>#</th><th>Name</th><th>Slug</th><th>Description</th><th className="text-center">Status</th><th className="text-right">Action</th></tr></thead>
            <tbody>
              {loading ? <tr><td colSpan="6" className="text-center py-8 text-gray-500">Loading...</td></tr> : categories.map((c) => (
                <tr key={c.id} className="hover:bg-gray-50">
                  <td data-label="#" className="text-sm text-gray-500">{c.id}</td>
                  <td data-label="Name" className="text-sm font-medium text-dark">{c.name}</td>
                  <td data-label="Slug" className="text-sm text-gray-500">{c.slug}</td>
                  <td data-label="Description" className="text-sm text-gray-500">{c.description || "-"}</td>
                  <td data-label="Status" className="text-center text-sm"><span className={`px-2 py-0.5 rounded text-xs font-medium ${c.is_active?'bg-green-100 text-green-600':'bg-red-100 text-red-600'}`}>{c.is_active?'Active':'Inactive'}</span></td>
                  <td data-label="Action" className="text-sm text-right">
                    {canManageCategories && (
                      <>
                        <button onClick={() => { setEditMode(true); setForm({ ...c }); setSelected(c.id); setModal(true); }} className="text-primary hover:underline mr-2">Edit</button>
                        <button onClick={() => remove(c.id)} className="text-gray-400 hover:text-red-500">Delete</button>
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
          <h3 className="text-xl font-bold text-dark mb-4">{editMode ? "Edit" : "Add"} Category</h3>
          <form onSubmit={save} className="space-y-3">
            <div><label className="label">Name *</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
            <div><label className="label">Slug *</label><input className="input" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="laptops" required /></div>
            <div><label className="label">Description</label><textarea className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows="2" /></div>
            <div className="flex items-center gap-2"><input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} className="rounded text-primary" /><span className="text-sm text-dark">Active</span></div>
            <div className="flex justify-end gap-3 pt-4 border-t">
              <button type="button" onClick={() => setModal(false)} className="px-4 py-2 rounded-lg text-gray-600 hover:bg-gray-100">Cancel</button>
              <button type="submit" className="btn-primary px-6">Save</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AdminCategories;

