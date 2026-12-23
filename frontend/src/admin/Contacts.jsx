import { useState, useEffect } from "react";
import LocalizedText from "../components/LocalizedText";
import API from "../services/api";
import { Search, Mail, Clock, Phone } from "lucide-react";

const AdminContacts = () => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");

  useEffect(() => {
    const params = new URLSearchParams();
    if (statusFilter) params.set("status", statusFilter);
    API.get(`/contacts?${params}`).then((r) => { setMessages(r.data.data?.data || r.data.data || r.data || []); setLoading(false); });
  }, [statusFilter]);

  const updateStatus = async (id, status) => {
    await API.put(`/contacts/${id}/status`, { status });
    API.get("/contacts").then((r) => setMessages(r.data.data?.data || r.data.data || r.data || []));
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-dark"><LocalizedText>Contact Messages</LocalizedText></h1>
      </div>
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex items-center gap-3">
          <select className="input" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Messages</option>
            <option>New</option><option>Read</option><option>Replied</option><option>Closed</option>
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="table">
            <thead><tr><th>#</th><th>Name</th><th>Phone</th><th>Email</th><th>Subject</th><th className="text-center">Status</th><th className="text-right">Date</th></tr></thead>
            <tbody>
              {loading ? <tr><td colSpan="7" className="text-center py-8 text-gray-500">Loading...</td></tr> : messages.map((m) => (
                <tr key={m.id} className="hover:bg-gray-50">
                  <td className="text-sm text-gray-500">{m.id}</td>
                  <td className="text-sm font-medium text-dark">{m.name}</td>
                  <td className="text-sm text-gray-500">{m.phone}</td>
                  <td className="text-sm text-gray-500">{m.email || "-"}</td>
                  <td className="text-sm text-gray-700 line-clamp-1">{m.subject}</td>
                  <td className="text-center text-sm"><span className={`px-2 py-0.5 rounded text-xs font-medium ${m.status==='New'?'bg-yellow-100 text-yellow-600':'bg-gray-100 text-gray-600'}`}>{m.status}</span></td>
                  <td className="text-sm text-gray-500 text-right">{new Date(m.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminContacts;

