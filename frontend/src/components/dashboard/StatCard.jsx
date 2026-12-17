import { formatCurrency } from "../../utils/badge";

const StatCard = ({ title, value, subtitle, icon: Icon, trend, trendLabel, currency = true, color = "text-primary", bg = "bg-primary/5" }) => {
  const isPositive = trend && trend > 0;
  const isNegative = trend && trend < 0;
  const trendColor = isPositive ? "text-green-600" : isNegative ? "text-red-600" : "text-gray-500";
  const trendIcon = isPositive ? "↑" : isNegative ? "↓" : "→";

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
      <div className="flex items-center justify-between mb-4">
        <div className={`w-12 h-12 ${bg} rounded-xl flex items-center justify-center ${color}`}>
          <Icon size={20} />
        </div>
        {trend !== undefined && (
          <div className={`flex items-center gap-1 px-2 py-1 rounded ${isPositive ? "bg-green-50" : isNegative ? "bg-red-50" : "bg-gray-50"} ${trendColor} text-xs font-medium`}>
            <span>{trendIcon}</span>
            <span>{Math.abs(trend || 0)}% {trendLabel}</span>
          </div>
        )}
      </div>
      <div className="text-2xl font-bold text-dark mb-1">
        {currency ? formatCurrency(value) : Number(value || 0).toLocaleString()}
      </div>
      <div className="text-sm font-medium text-dark">{title}</div>
      {subtitle && <div className="text-xs text-gray-500">{subtitle}</div>}
    </div>
  );
};

export default StatCard;
