import { useEffect, useState } from "react";
import LocalizedText from "../components/LocalizedText";
import API from "../services/api";
import { Edit3, Plus, Trash2, X } from "lucide-react";
import { formatCurrency } from "../utils/badge";
import { useAuth } from "../context/AuthContext";

const emptyForm = {
  name: "",
  contact_person: "",
  phone: "",
  email: "",
  address: "",
  notes: "",
  is_active: true,
};

const getSupplierList = (response) => response.data.data?.data || response.data.data || response.data || [];

const AdminSuppliers = () => {
  const { hasPermission } = useAuth();
  const canManageSuppliers = hasPermission("manage_suppliers");
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [modal, setModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [loadError, setLoadError] = useState("");

  const loadSuppliers = async () => {
    try {
      const response = await API.get("/suppliers");
      setSuppliers(getSupplierList(response));
      setLoadError("");
    } catch (err) {
      setLoadError(err.response?.data?.message || "Could not load suppliers.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSuppliers();
  }, []);

  const openCreate = () => {
    setEditMode(false);
    setSelected(null);
    setForm({ ...emptyForm });
    setModal(true);
  };

  const openEdit = (supplier) => {
    setEditMode(true);
    setSelected(supplier.id);
    setForm({
      name: supplier.name || "",
      contact_person: supplier.contact_person || "",
      phone: supplier.phone || "",
      email: supplier.email || "",
      address: supplier.address || "",
      notes: supplier.notes || "",
      is_active: Boolean(supplier.is_active),
    });
    setModal(true);
  };

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      if (editMode) await API.put(`/suppliers/${selected}`, form);
      else await API.post("/suppliers", form);
      setModal(false);
      await loadSuppliers();
    } catch (err) {
      alert(err.response?.data?.message || "Could not save supplier.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (supplier) => {
    if (!window.confirm(`Delete supplier ${supplier.name}? This cannot be undone.`)) return;
    setDeleting(supplier.id);
    try {
      await API.delete(`/suppliers/${supplier.id}`);
      await loadSuppliers();
    } catch (err) {
      alert(err.response?.data?.message || "Could not delete supplier.");
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="p-3 sm:p-6">
      <div className="mb-5 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold text-dark"><LocalizedText>Suppliers</LocalizedText></h1>
        {canManageSuppliers && (
          <button type="button" onClick={openCreate} className="btn-primary flex w-full items-center justify-center gap-2 px-4 py-2.5 sm:w-auto">
            <Plus size={18} /> Add Supplier
          </button>
        )}
      </div>
      <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr><th>#</th><th>Name</th><th>Contact</th><th>Phone</th><th>Email</th><th className="text-right">Balance</th><th className="text-center">Status</th>{canManageSuppliers && <th className="text-right">Actions</th>}</tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={canManageSuppliers ? 8 : 7} className="py-8 text-center text-gray-500">Loading...</td></tr>
              ) : loadError ? (
                <tr><td colSpan={canManageSuppliers ? 8 : 7} className="py-8 text-center text-red-600">{loadError}</td></tr>
              ) : suppliers.length === 0 ? (
                <tr><td colSpan={canManageSuppliers ? 8 : 7} className="py-8 text-center text-gray-500">No suppliers found.</td></tr>
              ) : suppliers.map((supplier) => (
                <tr key={supplier.id} className="hover:bg-gray-50">
                  <td className="text-sm text-gray-500">{supplier.id}</td>
                  <td className="text-sm font-medium text-dark">{supplier.name}</td>
                  <td className="text-sm text-gray-500">{supplier.contact_person || "-"}</td>
                  <td className="text-sm text-gray-500">{supplier.phone || "-"}</td>
                  <td className="text-sm text-gray-500">{supplier.email || "-"}</td>
                  <td className="text-right text-sm text-gray-500">{formatCurrency(supplier.outstanding_balance)}</td>
                  <td className="text-center text-sm">
                    <span className={`rounded px-2 py-0.5 text-xs font-medium ${supplier.is_active ? "bg-green-100 text-green-600" : "bg-red-100 text-red-600"}`}>
                      {supplier.is_active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  {canManageSuppliers && (
                    <td className="text-right text-sm">
                      <button type="button" onClick={() => openEdit(supplier)} className="mr-3 inline-flex items-center gap-1 text-primary hover:underline">
                        <Edit3 size={15} /> Edit
                      </button>
                      <button type="button" onClick={() => remove(supplier)} disabled={deleting === supplier.id} className="inline-flex items-center gap-1 text-red-600 hover:underline disabled:opacity-50">
                        <Trash2 size={15} /> {deleting === supplier.id ? "Deleting..." : "Delete"}
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button type="button" aria-label="Close supplier form" className="fixed inset-0 bg-black/50" onClick={() => setModal(false)} />
          <div role="dialog" aria-modal="true" aria-labelledby="supplier-form-title" className="relative z-10 max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-5 shadow-xl sm:p-6">
            <div className="mb-5 flex items-center justify-between">
              <h2 id="supplier-form-title" className="text-xl font-bold text-dark">{editMode ? "Edit Supplier" : "Add Supplier"}</h2>
              <button type="button" onClick={() => setModal(false)} aria-label="Close" className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <form onSubmit={save} className="space-y-3">
              <div><label className="label">Supplier name *</label><input className="input" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required /></div>
              <div><label className="label">Contact person</label><input className="input" value={form.contact_person} onChange={(event) => setForm({ ...form, contact_person: event.target.value })} /></div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div><label className="label">Phone</label><input className="input" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></div>
                <div><label className="label">Email</label><input className="input" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></div>
              </div>
              <div><label className="label">Address</label><input className="input" value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} /></div>
              <div><label className="label">Notes</label><textarea className="input" rows="3" value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></div>
              {editMode && (
                <label className="flex items-center gap-2 text-sm text-dark">
                  <input type="checkbox" checked={form.is_active} onChange={(event) => setForm({ ...form, is_active: event.target.checked })} className="rounded text-primary" />
                  Active
                </label>
              )}
              <div className="flex justify-end gap-3 border-t pt-4">
                <button type="button" onClick={() => setModal(false)} className="rounded-lg px-4 py-2 text-gray-600 hover:bg-gray-100">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary px-6 disabled:opacity-50">{saving ? "Saving..." : "Save Supplier"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminSuppliers;
