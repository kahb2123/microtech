import { useState, useEffect } from "react";
import API from "../services/api";
import { FileText, Calendar, Search, TrendingUp, BarChart3, DollarSign } from "lucide-react";
import { formatCurrency } from "../utils/badge";

const AdminReports = () => {
  const [report, setReport] = useState(null);
  const [range, setRange] = useState({ start_date: "", end_date: "" });
  const [type, setType] = useState("sales");
  const [loading, setLoading] = useState(false);

  const generate = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (range.start_date) params.set("start_date", range.start_date);
    if (range.end_date) params.set("end_date", range.end_date);
    try {
      const r = await API.get(`/reports/${type}?${params}`);
      setReport(r.data.data || r.data);
    } catch (e) { alert("Failed to generate report"); }
    setLoading(false);
  };

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold text-dark mb-8">Reports Center</h1>
      <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center mb-6">
          <select className="input" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="sales">Sales Report</option>
            <option value="inventory">Inventory Report</option>
            <option value="expenses">Expense Report</option>
            <option value="profit-loss">Profit & Loss Report</option>
          </select>
          <input className="input" type="date" value={range.start_date} onChange={(e) => setRange({ ...range, start_date: e.target.value })} />
          <input className="input" type="date" value={range.end_date} onChange={(e) => setRange({ ...range, end_date: e.target.value })} />
          <button onClick={generate} disabled={loading} className="btn-primary">Generate Report</button>
        </div>
        {loading && <div className="text-center py-4 text-gray-500">Generating...</div>}
        {report && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="bg-gray-50 rounded-lg p-4">
              <h4 className="font-semibold text-dark mb-2">Summary</h4>
              <pre className="text-sm text-gray-600">{JSON.stringify(report.summary || report, null, 2)}</pre>
            </div>
            <div className="bg-gray-50 rounded-lg p-4">
              <h4 className="font-semibold text-dark mb-2">Export</h4>
              <button className="btn-outline w-full">Export PDF</button>
              <button className="btn-outline w-full mt-2">Export Excel</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminReports;


