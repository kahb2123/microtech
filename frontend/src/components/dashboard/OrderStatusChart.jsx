import { Doughnut } from "react-chartjs-2";
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
} from "chart.js";
import { useLanguage } from "../../context/LanguageContext";

ChartJS.register(ArcElement, Tooltip, Legend);

const paymentStatusColors = {
  Paid: "#10B981",
  Unpaid: "#EF4444",
  "Partially Paid": "#F59E0B",
  Refunded: "#9CA3AF",
};

const OrderStatusChart = ({ data = [] }) => {
  const { t } = useLanguage();
  if (!data || data.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8 flex flex-col items-center justify-center text-center">
        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center text-gray-400 mb-4">
          <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
        </div>
        <h3 className="font-semibold text-dark mb-1">{t("No Sales Data")}</h3>
        <p className="text-sm text-gray-500">{t("No sales for the selected period.")}</p>
      </div>
    );
  }

  const total = data.reduce((sum, item) => sum + (parseInt(item.count, 10) || 0), 0);

  const chartData = {
    labels: data.map((d) => t(d.status)),
    datasets: [{
      data: data.map((d) => parseInt(d.count, 10) || 0),
      backgroundColor: data.map((d) => paymentStatusColors[d.status] || "#9CA3AF"),
      borderWidth: 2,
      borderColor: "#ffffff",
    }],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: "right", labels: { usePointStyle: true, padding: 15, font: { size: 12 } } },
      tooltip: {
        callbacks: {
          label: (ctx) => {
            const value = ctx.parsed || 0;
            const pct = total > 0 ? ((value / total) * 100).toFixed(1) : 0;
            return `${ctx.label}: ${value} ${t("Sales")} (${pct}%)`;
          },
        },
      },
    },
    animation: { duration: 1500, easing: "easeInOutQuart" },
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
      <h3 className="font-semibold text-dark mb-6">{t("Payment Status Overview")}</h3>
      <div style={{ height: 280 }}>
        <Doughnut data={chartData} options={options} />
      </div>
      <div className="mt-4 space-y-2">
        {data.map((item) => (
          <div key={item.status} className="flex items-center justify-between">
            <span className="text-xs text-gray-600">{t(item.status)}</span>
            <div className="flex items-center gap-1">
              <span className="text-xs font-medium" style={{ color: paymentStatusColors[item.status] || "#6B7280" }}>{parseInt(item.count, 10) || 0}</span>
              <span className="text-xs text-gray-400">{t("Sales")}</span>
            </div>
          </div>
        ))}
        <div className="mt-2 pt-2 border-t border-gray-100 flex items-center justify-between text-sm">
          <span className="font-semibold text-dark">{t("Total")}</span>
          <span className="font-bold text-dark">{total}</span>
        </div>
      </div>
    </div>
  );
};

export default OrderStatusChart;
