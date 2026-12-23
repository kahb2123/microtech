import { useState, useEffect } from "react";
import LocalizedText from "../components/LocalizedText";
import API from "../services/api";
import { Shield, Users, Plus } from "lucide-react";

const AdminRoles = () => {
  const [roles, setRoles] = useState([]);
  const [perms, setPerms] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [assigned, setAssigned] = useState([]);

  useEffect(() => {
    API.get("/roles").then((r) => { setRoles(r.data.data?.data || r.data.data || r.data || []); setLoading(false); });
  }, []);

  const loadPerms = (id) => {
    setSelected(id);
    API.get(`/roles/${id}/permissions`).then((r) => {
      const perms = r.data.data?.data || r.data.data || r.data || [];
      setPerms(perms);
      setAssigned(perms.filter((p) => p.assigned).map((p) => p.id));
    });
  };

  const save = async () => {
    await API.put(`/roles/${selected}/permissions`, { permission_ids: assigned });
    alert("Permissions saved");
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-dark"><LocalizedText>Roles &amp; Permissions</LocalizedText></h1>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <h3 className="font-semibold text-dark mb-4">Roles</h3>
            <div className="space-y-2">
              {roles.map((r) => (
                <button key={r.id} onClick={() => loadPerms(r.id)} className={`w-full text-left p-3 rounded-lg text-sm transition-colors ${selected===r.id?'bg-primary text-white':'bg-gray-50 text-gray-600 hover:bg-gray-100'}`}>{r.name}</button>
              ))}
            </div>
          </div>
        </div>
        <div className="lg:col-span-2">
          {!selected ? (
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-8 text-center text-gray-500">Select a role to manage permissions</div>
          ) : (
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
              <h3 className="font-semibold text-dark mb-4">Permissions for {roles.find((r) => r.id === selected)?.name}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {perms.map((p) => (
                  <label key={p.id} className="flex items-center gap-2 p-3 rounded-lg border border-gray-200 hover:bg-primary/5 cursor-pointer">
                    <input type="checkbox" checked={assigned.includes(p.id)} onChange={(e) => setAssigned(e.target.checked ? [...assigned, p.id] : assigned.filter((x) => x !== p.id))} className="rounded text-primary" />
                    <span className="text-sm text-dark">{p.name}</span>
                    <span className="ml-auto text-xs text-gray-400 capitalize">{p.module}</span>
                  </label>
                ))}
              </div>
              <div className="mt-6 flex justify-end">
                <button onClick={save} className="btn-primary px-6">Save Permissions</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminRoles;

