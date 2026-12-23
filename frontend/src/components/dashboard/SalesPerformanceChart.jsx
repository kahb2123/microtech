import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  Title,
  Filler,
} from "chart.js";
import { useLanguage } from "../../context/LanguageContext";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  Title,
  Filler,
);

const viewOptions = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" },
];

const formatBucketLabel = (value, view) => {
  const date = String(value || "");
  if (view === "yearly") return date.slice(0, 4) || "-";

  const parts = date.split("-");
  if (view === "monthly" && parts.length >= 2) {
    return new Date(Number(parts[0]), Number(parts[1]) - 1, 1)
      .toLocaleDateString(undefined, { month: "short", year: "numeric" });
  }
  if (parts.length >= 3) {
    return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]))
      .toLocaleDateString(undefined, { month: "short", day: "numeric" });
  }
  return date || "-";
};

const SalesPerformanceChart = ({ data = [], view = "daily", onViewChange }) => {
  const { t } = useLanguage();
  const labels = data.map((item) => formatBucketLabel(item.date, view));
  const salesData = data.map((d) => parseFloat(d.sales) || 0);
  const revenueData = data.map((d) => parseFloat(d.revenue) || 0);
  const profitData = data.map((d) => parseFloat(d.profit) || 0);
  const values = [...salesData, ...revenueData, ...profitData];
  const minValue = Math.min(0, ...values);

  const chartData = {
    labels,
    datasets: [
      {
        label: t("Sales"),
        data: salesData,
        borderColor: "#079FE8",
        backgroundColor: "rgba(7, 159, 232, 0.1)",
        borderWidth: 2,
        fill: true,
        tension: 0.4,
        pointRadius: 3,
        pointHoverRadius: 6,
      },
      {
        label: t("Payments Received"),
        data: revenueData,
        borderColor: "#10B981",
        backgroundColor: "rgba(16, 185, 129, 0.1)",
        borderWidth: 2,
        fill: false,
        tension: 0.4,
        pointRadius: 3,
        pointHoverRadius: 6,
      },
      {
        label: t("Profit"),
        data: profitData,
        borderColor: "#F59E0B",
        backgroundColor: "rgba(245, 158, 11, 0.1)",
        borderWidth: 2,
        fill: false,
        tension: 0.4,
        pointRadius: 3,
        pointHoverRadius: 6,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: "top", labels: { usePointStyle: true, padding: 20, font: { size: 12 } } },
      tooltip: {
        mode: "index",
        intersect: false,
        callbacks: {
          label: (ctx) => {
            const value = ctx.parsed.y || 0;
            return `${ctx.dataset.label}: Br ${value.toLocaleString()}`;
          },
        },
      },
    },
    scales: {
      x: {
        display: true,
        title: {
          display: true,
          text: t(view === "weekly" ? "Week starting" : view === "monthly" ? "Month" : view === "yearly" ? "Year" : "Date"),
          font: { size: 12, weight: "600" },
        },
        ticks: { font: { size: 10 }, maxRotation: 0, minRotation: 0, maxTicksLimit: 8 },
        grid: { display: false },
      },
      y: {
        display: true,
        title: { display: true, text: t("Amount (ETB)"), font: { size: 12, weight: "600" } },
        ticks: { font: { size: 10 }, callback: (v) => `Br ${v.toLocaleString()}` },
        grid: { borderColor: "#E5E7EB", color: "#F3F4F6" },
        beginAtZero: minValue >= 0,
        suggestedMin: minValue < 0 ? minValue : undefined,
      },
    },
    animation: { duration: 500, easing: "easeInOutQuart" },
  };

  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h3 className="font-semibold text-dark">{t("Sales Performance")}</h3>
        <div className="flex flex-wrap gap-2" role="group" aria-label={t("Sales chart period")}>
          {viewOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={view === option.value}
              onClick={() => onViewChange?.(option.value)}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${view === option.value ? "bg-primary text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}
            >
              {t(option.label)}
            </button>
          ))}
        </div>
      </div>
      {data.length === 0 ? (
        <div className="flex h-[300px] items-center justify-center text-center text-sm text-gray-500">
          {t("No sales data for this period.")}
        </div>
      ) : (
        <div className="h-[300px]">
          <Line data={chartData} options={options} />
        </div>
      )}
    </div>
  );
};

export default SalesPerformanceChart;
