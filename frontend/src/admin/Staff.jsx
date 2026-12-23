import { useState, useEffect } from "react";
import LocalizedText from "../components/LocalizedText";
import API from "../services/api";
import { Plus, Trash2, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const AdminStaff = () => {
  const { hasPermission } = useAuth();
  const canManageUsers = hasPermission("manage_users");
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({ first_name: "", last_name: "", email: "", phone: "", role_id: "", password: "", is_active: true });

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = () => {
    setLoading(true);
    API.get("/staff").then((r) => { setUsers(r.data.data?.data || r.data.data || r.data || []); setLoading(false); })
      .catch((err) => {
        setLoading(false);
        alert(err.response?.data?.message || "Failed to load staff list");
      });
  };

  const openCreate = () => {
    setEditMode(false);
    setForm({ first_name: "", last_name: "", email: "", phone: "", role_id: "", password: "", is_active: true });
    setSelected(null);
    setModal(true);
  };

  const openEdit = (u) => {
    setEditMode(true);
    setForm({ ...u, password: "" });
    setSelected(u.id);
    setModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.first_name || !form.last_name || !form.email || !form.role_id) { alert("Please fill all required fields"); return; }
    if (!editMode && !form.password) { alert("Password is required"); return; }
    const payload = { ...form };
    if (!payload.password) delete payload.password;
    try {
      if (editMode) await API.put(`/staff/${selected}`, payload);
      else await API.post("/staff", payload);
      setModal(false);
      loadUsers();
    } catch (err) { alert("Save failed"); }
  };

  const deleteUser = async (user) => {
    if (!window.confirm(`Delete staff member ${user.first_name} ${user.last_name}? This cannot be undone.`)) return;
    try {
      await API.delete(`/staff/${user.id}`);
      loadUsers();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to delete staff member");
    }
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-dark"><LocalizedText>Staff</LocalizedText></h1>
        {canManageUsers && (
          <button onClick={openCreate} className="btn-primary flex items-center gap-2"><Plus size={18} className="mr-2" /> Add Staff</button>
        )}
      </div>
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table">
            <thead><tr><th>#</th><th>Name</th><th>Email</th><th>Phone</th><th>Role</th><th className="text-center">Status</th><th className="text-right">Action</th></tr></thead>
            <tbody>
              {loading ? <tr><td colSpan="7" className="text-center py-8 text-gray-500">Loading...</td></tr> : users.map((u, index) => (
                <tr key={u.id} className="hover:bg-gray-50">
                  <td className="text-sm text-gray-500">{index + 1}</td>
                  <td className="text-sm font-medium text-dark">{u.first_name} {u.last_name}</td>
                  <td className="text-sm text-gray-500">{u.email}</td>
                  <td className="text-sm text-gray-500">{u.phone || "-"}</td>
                  <td className="text-sm text-gray-500">{u.role_name}</td>
                  <td className="text-center text-sm"><span className={`px-2 py-0.5 rounded text-xs font-medium ${u.is_active?'bg-green-100 text-green-600':'bg-red-100 text-red-600'}`}>{u.is_active?'Active':'Inactive'}</span></td>
                  <td className="text-sm text-right">
                    {canManageUsers && (
                      <>
                        <button onClick={() => openEdit(u)} className="text-primary hover:underline mr-2">Edit</button>
                        <button onClick={() => deleteUser(u)} className="inline-flex items-center gap-1 text-red-500 hover:text-red-700"><Trash2 size={14} /> Delete</button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className={`fixed inset-0 z-50 ${modal ? 'flex' : 'hidden'}`}>
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setModal(false)} />
        <div className="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-full max-w-md bg-white rounded-xl shadow-xl p-6 max-h-[90vh] overflow-y-auto">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-dark">{editMode ? "Edit Staff" : "Add Staff"}</h3>
            <button onClick={() => setModal(false)} className="text-gray-400 hover:text-gray-600"><X size={24} /></button>
          </div>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div><label className="label">First Name *</label><input className="input" value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} required /></div>
              <div><label className="label">Last Name *</label><input className="input" value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} required /></div>
              <div><label className="label">Email *</label><input className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></div>
              <div><label className="label">Phone</label><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
              <div><label className="label">Role *</label><select className="input" value={form.role_id} onChange={(e) => setForm({ ...form, role_id: e.target.value })} required>
                <option value="">Select role</option>
                <option value="1">Super Admin</option>
                <option value="2">Administrator</option>
                <option value="3">Inventory Manager</option>
                <option value="4">Sales Manager</option>
                <option value="5">Accountant</option>
              </select></div>
                <div className="sm:col-span-2"><label className="label">Password{!editMode ? " *" : ""} (leave blank to keep current)</label><input className="input" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required={!editMode} /></div>
            </div>
            <div className="flex items-center gap-2">
              <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} className="rounded text-primary" />
              <span className="text-sm text-dark">Active</span>
            </div>
            <div className="flex justify-end gap-3 pt-6 border-t">
              <button type="button" onClick={() => setModal(false)} className="px-4 py-2 rounded-lg text-gray-600 hover:bg-gray-100">Cancel</button>
              <button type="submit" className="btn-primary px-6">Save Staff</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AdminStaff;
