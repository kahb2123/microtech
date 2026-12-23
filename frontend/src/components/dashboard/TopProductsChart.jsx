import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend,
} from "chart.js";
import { useLanguage } from "../../context/LanguageContext";

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

const TopProductsChart = ({ data = [] }) => {
  const { t } = useLanguage();
  if (!data || data.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8 flex flex-col items-center justify-center text-center">
        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center text-gray-400 mb-4">
          <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 4l9 16"/><path d="M5 4l11 16"/><path d="M10 20H4l4.4-8.778A2 2 0 0 0 9.442 15H15"/></svg>
        </div>
        <h3 className="font-semibold text-dark mb-1">{t("No Product Data")}</h3>
        <p className="text-sm text-gray-500">{t("No top-selling products for the selected period.")}</p>
      </div>
    );
  }

  const sorted = data
    .map((item) => {
      const brandAndModel = [item.brand, item.model].filter(Boolean).join(" ").trim();
      return {
        ...item,
        product_name: item.product_name?.trim() || brandAndModel || item.sku?.trim() || "Unnamed product",
      };
    })
    .sort((a, b) => (parseFloat(b.units_sold) || 0) - (parseFloat(a.units_sold) || 0))
    .slice(0, 5)
    .reverse();

  const chartData = {
    labels: sorted.map((d) => d.product_name),
    datasets: [{
      label: t("Units Sold"),
      data: sorted.map((d) => parseInt(d.units_sold) || 0),
      backgroundColor: "#079FE8",
      borderRadius: 4,
    }],
  };

  const options = {
    indexAxis: "y",
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx) => {
            const item = sorted[ctx.dataIndex];
            return `${item.product_name}: ${ctx.parsed.x} units · Br ${(parseFloat(item.total_sales) || 0).toLocaleString()}`;
          },
        },
      },
    },
    scales: {
      x: { beginAtZero: true, ticks: { precision: 0, font: { size: 11 } }, grid: { display: false } },
      y: {
        ticks: {
          font: { size: 11 },
          callback: (value) => {
            const label = String(sorted[value]?.product_name || "");
            return label.length > 20 ? `${label.slice(0, 18)}...` : label;
          },
        },
        grid: { display: false },
      },
    },
    animation: { duration: 500, easing: "easeInOutQuart" },
  };

  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6">
      <h3 className="mb-5 font-semibold text-dark">{t("Top-Selling Products")}</h3>
      <div className="h-[240px]">
        <Bar data={chartData} options={options} />
      </div>
      <div className="mt-4 space-y-2 border-t border-gray-100 pt-3">
        {sorted.map((item, i) => (
          <div key={`${item.product_name}-${i}`} className="flex items-center gap-3 py-1 text-sm">
            <span className="w-5 shrink-0 text-xs font-semibold text-gray-400">{i + 1}</span>
            <span className="min-w-0 flex-1 truncate text-gray-600" title={item.product_name}>{item.product_name}</span>
            <span className="shrink-0 text-right">
              <span className="block font-medium text-dark">{parseInt(item.units_sold, 10) || 0} {t("units")}</span>
              <span className="block text-xs text-gray-400">Br {(parseFloat(item.total_sales) || 0).toLocaleString()}</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default TopProductsChart;
