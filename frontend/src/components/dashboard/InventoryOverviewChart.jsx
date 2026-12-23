import { Doughnut } from "react-chartjs-2";
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
} from "chart.js";
import { useLanguage } from "../../context/LanguageContext";

ChartJS.register(ArcElement, Tooltip, Legend);

const InventoryOverviewChart = ({ data = [] }) => {
  const { t } = useLanguage();
  if (!data || data.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8 flex flex-col items-center justify-center text-center">
        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center text-gray-400 mb-4">
          <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
        </div>
        <h3 className="font-semibold text-dark mb-1">{t("No Inventory Data")}</h3>
        <p className="text-sm text-gray-500">{t("No inventory data available.")}</p>
      </div>
    );
  }

  const inStock = data.find((d) => d.name === "In Stock");
  const lowStock = data.find((d) => d.name === "Low Stock");
  const outOfStock = data.find((d) => d.name === "Out of Stock");

  const total = (inStock?.value || 0) + (lowStock?.value || 0) + (outOfStock?.value || 0);

  const chartData = {
    labels: ["In Stock", "Low Stock", "Out of Stock"].map(t),
    datasets: [{
      data: [inStock?.value || 0, lowStock?.value || 0, outOfStock?.value || 0],
      backgroundColor: ["#10B981", "#F59E0B", "#EF4444"],
      borderWidth: 2,
      borderColor: "#ffffff",
    }],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: "bottom", labels: { usePointStyle: true, padding: 20, font: { size: 12 } } },
      tooltip: {
        callbacks: {
          label: (ctx) => {
            const value = ctx.parsed || 0;
            const pct = total > 0 ? ((value / total) * 100).toFixed(1) : 0;
            return `${ctx.label}: ${value} products (${pct}%)`;
          },
        },
      },
    },
    animation: { duration: 1500, easing: "easeInOutQuart" },
  };

  const inventoryValue = data.find((d) => d.name === "Inventory Value");

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="font-semibold text-dark">{t("Inventory Overview")}</h3>
        {inventoryValue && (
          <div className="text-right">
            <div className="text-xs text-gray-500 uppercase">{t("Inventory Value")}</div>
            <div className="text-lg font-bold text-dark">Br {(parseFloat(inventoryValue.value) || 0).toLocaleString()}</div>
          </div>
        )}
      </div>
      <div style={{ height: 220 }}>
        <Doughnut data={chartData} options={options} />
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2">
        {[["In Stock", "#10B981"], ["Low Stock", "#F59E0B"], ["Out of Stock", "#EF4444"]].map(([name, color]) => {
          const item = data.find((d) => d.name === name);
          const value = item?.value || 0;
          const pct = total > 0 ? ((value / total) * 100).toFixed(0) : 0;
          return (
            <div key={name} className="flex items-center gap-2 text-xs">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: color }}></span>
              <span className="text-gray-600">{t(name)}</span>
              <span className="ml-auto font-medium text-dark">{value} ({pct}%)</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default InventoryOverviewChart;
