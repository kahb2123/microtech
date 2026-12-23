import { Doughnut } from "react-chartjs-2";
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
} from "chart.js";
import { useLanguage } from "../../context/LanguageContext";

ChartJS.register(ArcElement, Tooltip, Legend);

const categoryColors = [
  "#079FE8", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6",
  "#EC4899", "#06B6D4", "#84CC16", "#F97316", "#6366F1",
];

const SalesCategoryChart = ({ data = [] }) => {
  const { t } = useLanguage();
  const total = data.reduce((sum, item) => sum + (parseFloat(item.total_sales) || 0), 0);

  if (!data.length || total <= 0) {
    return (
      <div className="flex min-h-[360px] flex-col items-center justify-center rounded-2xl border border-gray-100 bg-white p-8 text-center shadow-sm">
        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center text-gray-400 mb-4">
          <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 6a6 6 0 0 1 6 6 6 6 0 0 1-6 6 6 6 0 0 1-6-6 6 6 0 0 1 6-6z"/></svg>
        </div>
        <h3 className="font-semibold text-dark mb-1">{t("No Category Data")}</h3>
        <p className="text-sm text-gray-500">{t("No sales by category for the selected period.")}</p>
      </div>
    );
  }

  const chartData = {
    labels: data.map((d) => d.category),
    datasets: [{
      data: data.map((d) => parseFloat(d.total_sales) || 0),
      backgroundColor: data.map((_, i) => categoryColors[i % categoryColors.length]),
      borderWidth: 2,
      borderColor: "#ffffff",
    }],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx) => {
            const value = ctx.parsed || 0;
            const pct = total > 0 ? ((value / total) * 100).toFixed(1) : 0;
            return `${ctx.label}: Br ${value.toLocaleString()} (${pct}%)`;
          },
        },
      },
    },
    cutout: "68%",
    animation: { duration: 1500, easing: "easeInOutQuart" },
  };

  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6">
      <h3 className="mb-5 font-semibold text-dark">{t("Sales by Category")}</h3>
      <div className="grid items-center gap-5 sm:grid-cols-2">
        <div className="relative mx-auto h-[250px] w-full max-w-[300px]">
          <Doughnut data={chartData} options={options} />
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-xs text-gray-500">{t("Sales")}</span>
            <span className="max-w-[130px] truncate text-center text-sm font-bold text-dark">Br {total.toLocaleString()}</span>
          </div>
        </div>
        <ul className="space-y-3">
          {data.map((item, index) => {
            const value = parseFloat(item.total_sales) || 0;
            const percentage = total > 0 ? ((value / total) * 100).toFixed(1) : "0.0";
            return (
              <li key={item.category} className="flex min-w-0 items-center gap-2 text-sm">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: categoryColors[index % categoryColors.length] }} />
                <span className="min-w-0 flex-1 truncate text-gray-600" title={item.category}>{item.category}</span>
                <span className="shrink-0 text-right">
                  <span className="block font-medium text-dark">Br {value.toLocaleString()}</span>
                  <span className="block text-xs text-gray-400">{percentage}%</span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
};

export default SalesCategoryChart;
