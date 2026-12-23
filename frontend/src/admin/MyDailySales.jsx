import { useState, useEffect } from "react";
import LocalizedText from "../components/LocalizedText";
import API from "../services/api";
import { DollarSign, ShoppingCart, CreditCard, TrendingUp } from "lucide-react";
import { formatCurrency } from "../utils/badge";

const MyDailySales = () => {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    API.get(`/pos/my-daily-sales?date=${date}`).then((r) => { setData(r.data.data || r.data); setLoading(false); }).catch(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold text-dark"><LocalizedText>My Daily Sales</LocalizedText></h1>
        <div className="flex items-center gap-2">
          <input type="date" className="input w-44" value={date} onChange={(e) => setDate(e.target.value)} />
          <button onClick={load} className="btn-primary px-4 py-2">Load</button>
        </div>
      </div>

      {loading ? <div className="text-gray-500">Loading...</div> : !data ? <div className="text-gray-500">No data</div> : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary"><ShoppingCart size={20} /></div>
              <div><div className="text-xs text-gray-500">Sales Today</div><div className="text-xl font-bold text-dark">{data.sales_count}</div></div>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center text-green-600"><DollarSign size={20} /></div>
              <div><div className="text-xs text-gray-500">Total Sales</div><div className="text-xl font-bold text-dark">{formatCurrency(data.total_sales)}</div></div>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600"><CreditCard size={20} /></div>
              <div><div className="text-xs text-gray-500">Total Paid</div><div className="text-xl font-bold text-dark">{formatCurrency(data.total_paid)}</div></div>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-yellow-100 flex items-center justify-center text-yellow-600"><TrendingUp size={20} /></div>
              <div><div className="text-xs text-gray-500">Outstanding Balance</div><div className="text-xl font-bold text-dark">{formatCurrency(data.total_balance)}</div></div>
            </div>
          </div>
        </div>
      )}

      {data && data.by_payment_method && data.by_payment_method.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 mt-6">
          <h3 className="font-semibold text-dark mb-3">By Payment Method</h3>
          <table className="table">
            <thead><tr><th>Method</th><th className="text-center">Count</th><th className="text-right">Total Paid</th></tr></thead>
            <tbody>
              {data.by_payment_method.map((m, i) => (
                <tr key={i}><td className="text-sm">{m.payment_method || "—"}</td><td className="text-center text-sm">{m.count}</td><td className="text-right text-sm">{formatCurrency(m.total)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 mt-6">
          <div className="flex gap-4 text-sm">
            <div>Discounts: <span className="font-medium">{formatCurrency(data.total_discount)}</span></div>
            <div>Payments: Cash/Bank/Telebirr/Card/Other breakdown above.</div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyDailySales;
