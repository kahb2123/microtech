import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend,
  Title,
} from "chart.js";
import { useLanguage } from "../../context/LanguageContext";

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend, Title);

const RevenueExpenseChart = ({ data = [] }) => {
  const { t } = useLanguage();
  if (!data || data.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8 flex flex-col items-center justify-center text-center">
        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center text-gray-400 mb-4">
          <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="4"/><line x1="10" y1="20" x2="10" y2="4"/><line x1="6" y1="20" x2="6" y2="4"/></svg>
        </div>
        <h3 className="font-semibold text-dark mb-1">{t("No Data Available")}</h3>
        <p className="text-sm text-gray-500">{t("No financial data for the selected period.")}</p>
      </div>
    );
  }

  const chartData = {
    labels: data.map((d) => d.name),
    datasets: [{
      label: t("Amount (ETB)"),
      data: data.map((d) => parseFloat(d.value) || 0),
      backgroundColor: ["#079FE8", "#10B981", "#F59E0B", "#EF4444"],
      borderRadius: 6,
    }],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx) => `Br ${ctx.parsed.y.toLocaleString()}`,
        },
      },
    },
    scales: {
      x: { grid: { display: false }, ticks: { font: { size: 12 } } },
      y: {
        beginAtZero: true,
        ticks: { font: { size: 11 }, callback: (v) => `Br ${v.toLocaleString()}` },
        grid: { borderColor: "#E5E7EB", color: "#F3F4F6" },
      },
    },
    animation: { duration: 1500, easing: "easeInOutQuart" },
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
      <h3 className="font-semibold text-dark mb-6">{t("Revenue vs Expenses")}</h3>
      <div style={{ height: 280 }}>
        <Bar data={chartData} options={options} />
      </div>
      <div className="mt-6 grid grid-cols-2 gap-4">
        {data.map((item) => (
          <div key={item.name} className="bg-gray-50 rounded-xl p-4">
            <div className="text-xs text-gray-500 uppercase tracking-wider">{item.name}</div>
            <div className="text-lg font-bold text-dark">Br {(parseFloat(item.value) || 0).toLocaleString()}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default RevenueExpenseChart;
