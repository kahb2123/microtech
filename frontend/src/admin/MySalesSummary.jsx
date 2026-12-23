import { useState, useEffect } from "react";
import LocalizedText from "../components/LocalizedText";
import API from "../services/api";
import { formatCurrency } from "../utils/badge";

const MySalesSummary = () => {
  const [range, setRange] = useState("week");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    API.get(`/pos/my-sales-summary?range=${range}`).then((r) => { setData(r.data.data || r.data); setLoading(false); }).catch(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold text-dark"><LocalizedText>My Sales Summary</LocalizedText></h1>
        <div className="flex items-center gap-2">
          <select className="input w-40" value={range} onChange={(e) => setRange(e.target.value)}>
            <option value="week">Last 7 Days</option>
            <option value="month">This Month</option>
          </select>
          <button onClick={load} className="btn-primary px-4 py-2">Load</button>
        </div>
      </div>

      {loading ? <div className="text-gray-500">Loading...</div> : !data ? <div className="text-gray-500">No data</div> : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
              <div className="text-xs text-gray-500">Sales Count</div>
              <div className="text-2xl font-bold text-dark">{data.sales_count}</div>
            </div>
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
              <div className="text-xs text-gray-500">Total Sales</div>
              <div className="text-2xl font-bold text-dark">{formatCurrency(data.total_sales)}</div>
            </div>
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
              <div className="text-xs text-gray-500">Total Paid</div>
              <div className="text-2xl font-bold text-dark">{formatCurrency(data.total_paid)}</div>
            </div>
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
              <div className="text-xs text-gray-500">Outstanding</div>
              <div className="text-2xl font-bold text-dark">{formatCurrency(data.total_balance)}</div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-gray-100"><h3 className="font-semibold text-dark">Daily Breakdown</h3></div>
            <div className="overflow-x-auto">
              <table className="table">
                <thead><tr><th>Date</th><th className="text-center">Sales</th><th className="text-right">Total Sales</th><th className="text-right">Total Paid</th></tr></thead>
                <tbody>
                  {(data.daily_breakdown || []).length === 0 ? <tr><td colSpan="4" className="text-center py-6 text-gray-500">No sales in this period</td></tr> :
                    (data.daily_breakdown || []).map((d, i) => (
                      <tr key={i}><td className="text-sm">{d.date}</td><td className="text-center text-sm">{d.sales_count}</td><td className="text-right text-sm">{formatCurrency(d.total_sales)}</td><td className="text-right text-sm">{formatCurrency(d.total_paid)}</td></tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default MySalesSummary;
