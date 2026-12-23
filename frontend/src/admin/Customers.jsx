import { useState, useEffect } from "react";
import LocalizedText from "../components/LocalizedText";
import API from "../services/api";
import { Search, Plus } from "lucide-react";
import { formatCurrency } from "../utils/badge";
import { useAuth } from "../context/AuthContext";

const AdminCustomers = () => {
  const { hasPermission } = useAuth();
  const canManageCustomers = hasPermission("manage_customers");
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    API.get("/customers").then((r) => { setCustomers(r.data.data?.data || r.data.data || r.data || []); setLoading(false); });
  }, []);

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-dark"><LocalizedText>Customers</LocalizedText></h1>
        {canManageCustomers && (
          <button className="btn-primary flex items-center gap-2"><Plus size={18} className="mr-2" /> Add Customer</button>
        )}
      </div>
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table">
            <thead><tr><th>#</th><th>Name</th><th>Phone</th><th>Email</th><th className="text-right">Total Spent</th><th className="text-right">Balance</th></tr></thead>
            <tbody>
              {loading ? <tr><td colSpan="6" className="text-center py-8 text-gray-500">Loading...</td></tr> : customers.map((c) => (
                <tr key={c.id} className="hover:bg-gray-50">
                  <td className="text-sm text-gray-500">{c.id}</td>
                  <td className="text-sm font-medium text-dark">{c.first_name} {c.last_name}</td>
                  <td className="text-sm text-gray-500">{c.phone}</td>
                  <td className="text-sm text-gray-500">{c.email || "-"}</td>
                  <td className="text-sm text-gray-500 text-right">{formatCurrency(c.total_spent)}</td>
                  <td className="text-sm text-gray-500 text-right">{formatCurrency(c.outstanding_balance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminCustomers;


