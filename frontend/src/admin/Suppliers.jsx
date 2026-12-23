import { useState, useEffect } from "react";
import LocalizedText from "../components/LocalizedText";
import API from "../services/api";
import { Search, Plus } from "lucide-react";
import { formatCurrency } from "../utils/badge";
import { useAuth } from "../context/AuthContext";

const AdminSuppliers = () => {
  const { hasPermission } = useAuth();
  const canManageSuppliers = hasPermission("manage_suppliers");
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    API.get("/suppliers").then((r) => { setSuppliers(r.data.data?.data || r.data.data || r.data || []); setLoading(false); });
  }, []);

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-dark"><LocalizedText>Suppliers</LocalizedText></h1>
        {canManageSuppliers && (
          <button className="btn-primary flex items-center gap-2"><Plus size={18} className="mr-2" /> Add Supplier</button>
        )}
      </div>
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table">
            <thead><tr><th>#</th><th>Name</th><th>Contact</th><th>Phone</th><th>Email</th><th className="text-right">Balance</th><th className="text-center">Status</th></tr></thead>
            <tbody>
              {loading ? <tr><td colSpan="7" className="text-center py-8 text-gray-500">Loading...</td></tr> : suppliers.map((s) => (
                <tr key={s.id} className="hover:bg-gray-50">
                  <td className="text-sm text-gray-500">{s.id}</td>
                  <td className="text-sm font-medium text-dark">{s.name}</td>
                  <td className="text-sm text-gray-500">{s.contact_person || "-"}</td>
                  <td className="text-sm text-gray-500">{s.phone || "-"}</td>
                  <td className="text-sm text-gray-500">{s.email || "-"}</td>
                  <td className="text-sm text-gray-500 text-right">{formatCurrency(s.outstanding_balance)}</td>
                  <td className="text-center text-sm"><span className={`px-2 py-0.5 rounded text-xs font-medium ${s.is_active?'bg-green-100 text-green-600':'bg-red-100 text-red-600'}`}>{s.is_active?'Active':'Inactive'}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminSuppliers;


