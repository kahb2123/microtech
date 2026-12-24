import { useEffect, useMemo, useState } from "react";
import LocalizedText from "../components/LocalizedText";
import API from "../services/api";
import { Edit3, Plus, Search, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const emptyCustomer = {
  first_name: "",
  last_name: "",
  phone: "",
  email: "",
  address: "",
  city: "",
  notes: "",
};

const getCustomerList = (response) => response.data.data?.data || response.data.data || response.data || [];

const AdminCustomers = () => {
  const { hasPermission } = useAuth();
  const canManageCustomers = hasPermission("manage_customers");
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyCustomer);

  const loadCustomers = async () => {
    try {
      const response = await API.get("/customers");
      const list = getCustomerList(response);
      setCustomers(Array.isArray(list) ? list : []);
      setLoadError("");
    } catch (err) {
      setLoadError(err.response?.data?.message || "Could not load customers.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers();
  }, []);

  const visibleCustomers = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return customers;
    return customers.filter((customer) =>
      [customer.first_name, customer.last_name, customer.phone, customer.email]
        .some((value) => String(value || "").toLowerCase().includes(term))
    );
  }, [customers, search]);

  const openNewCustomer = () => {
    setEditingId(null);
    setForm({ ...emptyCustomer });
    setModal(true);
  };

  const openEditCustomer = (customer) => {
    setEditingId(customer.id);
    setForm({
      first_name: customer.first_name || "",
      last_name: customer.last_name || "",
      phone: customer.phone || "",
      email: customer.email || "",
      address: customer.address || "",
      city: customer.city || "",
      notes: customer.notes || "",
    });
    setModal(true);
  };

  const saveCustomer = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      if (editingId) await API.put(`/customers/${editingId}`, form);
      else await API.post("/customers", form);
      setModal(false);
      await loadCustomers();
    } catch (err) {
      alert(err.response?.data?.message || "Could not save customer.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-3 sm:p-6">
      <div className="mb-5 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-dark"><LocalizedText>Customers</LocalizedText></h1>
          <p className="text-sm text-gray-500">Register walk-in buyers here so staff can select them in POS sales.</p>
        </div>
        {canManageCustomers && (
          <button type="button" onClick={openNewCustomer} className="btn-primary flex w-full items-center justify-center gap-2 px-4 py-2.5 sm:w-auto">
            <Plus size={18} /> Add Customer
          </button>
        )}
      </div>

      <div className="mb-4 max-w-md">
        <label className="relative block">
          <Search size={16} className="absolute left-3 top-3 text-gray-400" />
          <input className="input pl-10" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by name, phone, or email" />
        </label>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="table min-w-[600px]">
            <thead>
              <tr><th>#</th><th>Name</th><th>Phone</th><th>Email</th>{canManageCustomers && <th className="text-right">Action</th>}</tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={canManageCustomers ? 5 : 4} className="py-8 text-center text-gray-500">Loading customers...</td></tr>
              ) : loadError ? (
                <tr><td colSpan={canManageCustomers ? 5 : 4} className="py-8 text-center text-red-600">{loadError}</td></tr>
              ) : visibleCustomers.length === 0 ? (
                <tr><td colSpan={canManageCustomers ? 5 : 4} className="py-8 text-center text-gray-500">{search ? "No customers match your search." : "No customers registered yet."}</td></tr>
              ) : visibleCustomers.map((customer) => (
                <tr key={customer.id} className="hover:bg-gray-50">
                  <td className="text-sm text-gray-500">{customer.id}</td>
                  <td className="text-sm font-medium text-dark">{customer.first_name} {customer.last_name}</td>
                  <td className="text-sm text-gray-500">{customer.phone}</td>
                  <td className="text-sm text-gray-500">{customer.email || "-"}</td>
                  {canManageCustomers && (
                    <td className="text-right">
                      <button type="button" onClick={() => openEditCustomer(customer)} className="inline-flex items-center gap-1 text-primary hover:underline">
                        <Edit3 size={15} /> Edit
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
          <button type="button" className="fixed inset-0 bg-black/50" onClick={() => setModal(false)} aria-label="Close customer form" />
          <div role="dialog" aria-modal="true" aria-labelledby="customer-form-title" className="relative z-10 max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-5 shadow-xl sm:p-6">
            <div className="mb-5 flex items-center justify-between">
              <h2 id="customer-form-title" className="text-xl font-bold text-dark">{editingId ? "Edit Customer" : "Register Customer"}</h2>
              <button type="button" onClick={() => setModal(false)} aria-label="Close" className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <form onSubmit={saveCustomer} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div><label className="label">First name *</label><input className="input" value={form.first_name} onChange={(event) => setForm({ ...form, first_name: event.target.value })} required /></div>
                <div><label className="label">Last name *</label><input className="input" value={form.last_name} onChange={(event) => setForm({ ...form, last_name: event.target.value })} required /></div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div><label className="label">Phone *</label><input className="input" type="tel" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} required /></div>
                <div><label className="label">Email</label><input className="input" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div><label className="label">Address</label><input className="input" value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} /></div>
                <div><label className="label">City</label><input className="input" value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} /></div>
              </div>
              <div><label className="label">Notes</label><textarea className="input" rows="3" value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></div>
              <div className="flex justify-end gap-3 border-t pt-4">
                <button type="button" onClick={() => setModal(false)} className="rounded-lg px-4 py-2 text-gray-600 hover:bg-gray-100">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary px-6 disabled:opacity-50">{saving ? "Saving..." : editingId ? "Save Changes" : "Register Customer"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminCustomers;
