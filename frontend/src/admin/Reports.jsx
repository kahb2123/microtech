import { useState, useEffect } from "react";
import LocalizedText from "../components/LocalizedText";
import API from "../services/api";
import { FileText, Calendar, Search, TrendingUp, BarChart3, DollarSign } from "lucide-react";
import { formatCurrency } from "../utils/badge";

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
}[character]));

const AdminReports = () => {
  const [report, setReport] = useState(null);
  const [range, setRange] = useState({ start_date: "", end_date: "" });
  const [type, setType] = useState("sales");
  const [loading, setLoading] = useState(false);
  const [periodTab, setPeriodTab] = useState("custom"); // custom, daily, weekly, monthly

  const handlePeriodTabChange = (tab) => {
    setPeriodTab(tab);
    const today = new Date();
    const formatDate = (date) => {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    };

    let start_date = "";
    let end_date = "";

    if (tab === "daily") {
      const dateStr = formatDate(today);
      start_date = dateStr;
      end_date = dateStr;
      setRange({ start_date: dateStr, end_date: dateStr });
    } else if (tab === "weekly") {
      const start = new Date(today);
      start.setDate(start.getDate() - 6);
      start_date = formatDate(start);
      end_date = formatDate(today);
      setRange({ start_date, end_date });
    } else if (tab === "monthly") {
      const start = new Date(today.getFullYear(), today.getMonth(), 1);
      start_date = formatDate(start);
      end_date = formatDate(today);
      setRange({ start_date, end_date });
    } else {
      setRange({ start_date: "", end_date: "" });
      return;
    }

    // Auto-generate report on click for daily, weekly, monthly
    generateReportForRange(start_date, end_date);
  };

  const generateReportForRange = async (startDate, endDate) => {
    setLoading(true);
    const params = new URLSearchParams();
    if (startDate) params.set("start_date", startDate);
    if (endDate) params.set("end_date", endDate);
    try {
      const r = await API.get(`/reports/${type}?${params}`);
      setReport(r.data.data || r.data);
    } catch (e) { alert("Failed to generate report"); }
    setLoading(false);
  };

  const generate = () => {
    generateReportForRange(range.start_date, range.end_date);
  };

  const exportPDF = () => {
    if (!report) return;
    const reportData = report.summary || report;
    const reportTitle = `${type.replace(/-/g, " ")} Report`;
    const summaryRows = Object.entries(reportData)
      .map(([key, value]) => {
        const displayValue = typeof value === "object" && value !== null
          ? JSON.stringify(value)
          : value;
        return `<tr><th>${escapeHtml(key.replace(/_/g, " "))}</th><td>${escapeHtml(displayValue)}</td></tr>`;
      })
      .join("");
    const productRows = type === "sales" && Array.isArray(report.items)
      ? report.items.map((item) => `
          <tr>
            <td>${escapeHtml(item.product_name || item.product_type || item.name || "Unknown product")}</td>
            <td class="numeric">${escapeHtml(item.quantity ?? 0)}</td>
            <td class="numeric">${escapeHtml(formatCurrency(Number(item.unit_price) || 0))}</td>
            <td class="numeric">${escapeHtml(formatCurrency(Number(item.total_price) || 0))}</td>
            <td class="numeric">${escapeHtml(formatCurrency(Number(item.cost_of_goods) || 0))}</td>
            <td class="numeric">${escapeHtml(formatCurrency(Number(item.gross_profit) || 0))}</td>
          </tr>
        `).join("")
      : "";

    const container = document.createElement("div");
    container.style.position = "fixed";
    container.style.left = "-9999px";
    container.innerHTML = `
      <div style="color:#172b3a;font-family:Arial,sans-serif;font-size:12px;width:794px;padding:24px;">
        <h1 style="margin:0 0 6px;font-size:20px;text-transform:capitalize;">MicroTech Computers - ${escapeHtml(reportTitle)}</h1>
        <p style="margin:0 0 20px;color:#526579;">Generated: ${escapeHtml(new Date().toLocaleString())}</p>
        <h2 style="margin:20px 0 8px;font-size:15px;">Report Summary</h2>
        <table style="width:100%;border-collapse:collapse;margin-bottom:18px;"><tbody>${summaryRows}</tbody></table>
        ${type === "sales" ? `
          <h2 style="margin:20px 0 8px;font-size:15px;">Products Sold</h2>
          <table style="width:100%;border-collapse:collapse;margin-bottom:18px;">
            <thead><tr><th style="border:1px solid #cbd5e1;padding:8px;background:#e8f9ff;text-transform:capitalize;">Product Name</th><th class="numeric" style="border:1px solid #cbd5e1;padding:8px;background:#e8f9ff;text-align:right;">Quantity</th><th class="numeric" style="border:1px solid #cbd5e1;padding:8px;background:#e8f9ff;text-align:right;">Unit Price</th><th class="numeric" style="border:1px solid #cbd5e1;padding:8px;background:#e8f9ff;text-align:right;">Total Price</th><th class="numeric" style="border:1px solid #cbd5e1;padding:8px;background:#e8f9ff;text-align:right;">Cost of Goods</th><th class="numeric" style="border:1px solid #cbd5e1;padding:8px;background:#e8f9ff;text-align:right;">Gross Profit</th></tr></thead>
            <tbody>${productRows || '<tr><td colspan="6" style="border:1px solid #cbd5e1;padding:8px;">No product detail rows are available for this period.</td></tr>'}</tbody>
          </table>
        ` : ""}
      </div>
    `;
    document.body.appendChild(container);

    import("html2pdf.js").then((mod) => {
      const html2pdf = mod.default || mod;
      html2pdf()
        .set({
          margin: 10,
          filename: `${type}-report-${new Date().toISOString().slice(0, 10)}.pdf`,
          image: { type: "jpeg", quality: 0.98 },
          html2canvas: { scale: 2, useCORS: true },
          jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
        })
        .from(container.firstChild)
        .save()
        .then(() => {
          document.body.removeChild(container);
        })
        .catch(() => {
          document.body.removeChild(container);
        });
    });
  };

  const exportExcel = () => {
    if (!report) return;
    const reportData = report.summary || report;
    let csv = "Metric,Value\n";

    if (typeof reportData === "object" && reportData !== null) {
      Object.entries(reportData).forEach(([key, val]) => {
        const cleanKey = `"${key.replace(/"/g, '""')}"`;
        const cleanVal = `"${String(typeof val === "object" ? JSON.stringify(val) : val).replace(/"/g, '""')}"`;
        csv += `${cleanKey},${cleanVal}\n`;
      });
    } else {
      csv += `"Report Data","${String(reportData).replace(/"/g, '""')}"\n`;
    }

    if (type === "sales" && Array.isArray(report.items)) {
      csv += "\nProduct Name,Quantity,Unit Price,Total Price,Cost of Goods,Gross Profit\n";
      report.items.forEach((item) => {
        const values = [
          item.product_name || item.product_type || item.name || "Unknown product",
          item.quantity ?? 0,
          item.unit_price ?? 0,
          item.total_price ?? 0,
          item.cost_of_goods ?? 0,
          item.gross_profit ?? 0,
        ].map((value) => `"${String(value).replace(/"/g, '""')}"`);
        csv += `${values.join(",")}\n`;
      });
    }

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `${type}-report-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold text-dark mb-8"><LocalizedText>Reports Center</LocalizedText></h1>
      <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm">
        <div className="flex flex-wrap gap-2 mb-6 border-b border-gray-100 pb-4">
          <button
            type="button"
            onClick={() => handlePeriodTabChange("daily")}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${periodTab === "daily" ? "bg-primary text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}
          >
            Daily
          </button>
          <button
            type="button"
            onClick={() => handlePeriodTabChange("weekly")}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${periodTab === "weekly" ? "bg-primary text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}
          >
            Weekly
          </button>
          <button
            type="button"
            onClick={() => handlePeriodTabChange("monthly")}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${periodTab === "monthly" ? "bg-primary text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => handlePeriodTabChange("custom")}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${periodTab === "custom" ? "bg-primary text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}
          >
            Custom Range
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center mb-6">
          <select className="input" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="sales">Sales Report</option>
            <option value="inventory">Inventory Report</option>
            <option value="expenses">Expense Report</option>
            <option value="profit-loss">Profit & Loss Report</option>
          </select>
          <input className="input" type="date" value={range.start_date} onChange={(e) => { setRange({ ...range, start_date: e.target.value }); setPeriodTab("custom"); }} />
          <input className="input" type="date" value={range.end_date} onChange={(e) => { setRange({ ...range, end_date: e.target.value }); setPeriodTab("custom"); }} />
          <button onClick={generate} disabled={loading} className="btn-primary">Generate Report</button>
        </div>
        {loading && <div className="text-center py-4 text-gray-500">Generating...</div>}
        {report && (
          <div className="space-y-6">
            <div className="bg-gray-50 rounded-lg p-6 border border-gray-200">
              <h4 className="font-bold text-dark text-lg mb-4 capitalize">{type.replace("-", " ")} Report Summary</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
                {Object.entries(report.summary || report).map(([key, val]) => {
                  const isCurrency = key.includes("value") || key.includes("revenue") || key.includes("cost") || key.includes("price") || key.includes("profit") || (key.includes("total") && key !== "total_sell_product" && key !== "total_products" && key !== "total_stock" && key !== "total_reserved" && key !== "available_stock");
                  const displayVal = isCurrency && !isNaN(val) ? formatCurrency(Number(val)) : (typeof val === "object" ? JSON.stringify(val) : String(val));
                  
                  let displayKey = key.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());
                  if (key === "count" || key === "total_sales" || key === "sales_count" || key === "total_sell_product") {
                    displayKey = "Total Sales";
                  } else if (key === "total" || key === "total_revenue" || key === "total_amount") {
                    displayKey = "Total Price";
                  }

                  return (
                    <div key={key} className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex flex-col justify-between">
                      <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">{displayKey}</span>
                      <span className="text-xl font-bold text-dark mt-2">{displayVal}</span>
                    </div>
                  );
                })}
              </div>

              {type === "sales" && (
                <div className="mt-6 overflow-x-auto">
                  <h5 className="font-bold text-dark text-base mb-3">Products Sold</h5>
                  <table className="w-full text-left border-collapse bg-white rounded-lg overflow-hidden shadow-sm">
                    <thead>
                      <tr className="bg-gray-100 text-xs font-semibold text-gray-600 uppercase tracking-wider">
                        <th className="p-3 border-b">Product Name</th>
                        <th className="p-3 border-b text-center">Quantity</th>
                        <th className="p-3 border-b text-right">Unit Price</th>
                        <th className="p-3 border-b text-right">Total Price</th>
                        <th className="p-3 border-b text-right">Cost of Goods</th>
                        <th className="p-3 border-b text-right">Gross Profit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 text-sm">
                      {Array.isArray(report.items) && report.items.length > 0 ? report.items.map((item, index) => (
                        <tr key={index} className="hover:bg-gray-50">
                          <td className="p-3 font-medium text-dark">{item.product_name || item.product_type || item.name || "Unknown product"}</td>
                          <td className="p-3 text-center text-gray-700">{item.quantity}</td>
                          <td className="p-3 text-right text-gray-700">{formatCurrency(Number(item.unit_price))}</td>
                          <td className="p-3 text-right font-semibold text-dark">{formatCurrency(Number(item.total_price))}</td>
                          <td className="p-3 text-right text-gray-700">{formatCurrency(Number(item.cost_of_goods))}</td>
                          <td className="p-3 text-right font-semibold text-dark">{formatCurrency(Number(item.gross_profit))}</td>
                        </tr>
                      )) : (
                        <tr>
                          <td colSpan="6" className="p-4 text-center text-gray-500">No product detail rows are available for this period.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
            <div className="bg-gray-50 rounded-lg p-6 border border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <h4 className="font-bold text-dark text-base">Export Report Data</h4>
                <p className="text-sm text-gray-500">Print or save this report as PDF, or download it as Excel (CSV).</p>
              </div>
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <button onClick={exportPDF} className="btn-outline flex-1 sm:flex-none">Export PDF</button>
                <button onClick={exportExcel} className="btn-primary flex-1 sm:flex-none">Export Excel</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminReports;


