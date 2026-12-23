import { useNavigate } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";

const statusBadge = (status) => {
  const classes = {
    Pending: "bg-yellow-100 text-yellow-700",
    Confirmed: "bg-blue-100 text-blue-700",
    Processing: "bg-indigo-100 text-indigo-700",
    "Ready for Pickup": "bg-cyan-100 text-cyan-700",
    "Out for Delivery": "bg-pink-100 text-pink-700",
    Completed: "bg-green-100 text-green-700",
    Cancelled: "bg-red-100 text-red-700",
  };
  return classes[status] || "bg-gray-100 text-gray-600";
};

const paymentBadge = (status) => {
  const classes = {
    Paid: "bg-green-100 text-green-700",
    "Partially Paid": "bg-yellow-100 text-yellow-700",
    Unpaid: "bg-red-100 text-red-700",
    Refunded: "bg-purple-100 text-purple-700",
  };
  return classes[status] || "bg-gray-100 text-gray-600";
};

const RecentOrdersTable = ({ orders = [], onViewAll }) => {
  const navigate = useNavigate();
  const { t } = useLanguage();

  if (!orders || orders.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8 flex flex-col items-center justify-center text-center">
        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center text-gray-400 mb-4">
          <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M18 19a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h4l12 16v-2.8a2 2 0 0 0-1.118-1.937L16.514 13H21a1 1 0 0 0 1-1V4a1 1 0 0 0-1-1h-6.318"/></svg>
        </div>
        <h3 className="font-semibold text-dark mb-1">{t("No Orders")}</h3>
        <p className="text-sm text-gray-500">{t("No recent orders found.")}</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="p-6 border-b border-gray-100">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-dark">{t("Recent Orders")}</h3>
          <button onClick={onViewAll} className="text-sm text-primary font-medium hover:underline flex items-center gap-1">
            {t("View All Orders")} <ChevronRight size={14} />
          </button>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50">
              <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase">{t("Order #")}</th>
              <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase">{t("Customer")}</th>
              <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase">{t("Phone")}</th>
              <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase">{t("Date")}</th>
              <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase text-right">{t("Total")}</th>
              <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase">{t("Payment")}</th>
              <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase">{t("Status")}</th>
              <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase text-right">{t("Action")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {orders.map((order) => (
              <tr key={order.id} className="hover:bg-gray-50 transition-colors">
                <td className="px-6 py-4 text-sm font-medium text-dark">
                  #{order.order_number || order.id}
                </td>
                <td className="px-6 py-4 text-sm text-gray-700">{order.customer_name || "-"}</td>
                <td className="px-6 py-4 text-sm text-gray-500">{order.customer_phone || "-"}</td>
                <td className="px-6 py-4 text-sm text-gray-500">
                  {order.created_at ? new Date(order.created_at).toLocaleDateString() : "-"}
                </td>
                <td className="px-6 py-4 text-sm font-medium text-dark text-right">
                  Br {(parseFloat(order.total_amount) || 0).toLocaleString()}
                </td>
                <td className="px-6 py-4">
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${paymentBadge(order.payment_status)}`}>
                    {t(order.payment_status || "-")}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${statusBadge(order.status)}`}>
                    {t(order.status || "-")}
                  </span>
                </td>
                <td className="px-6 py-4 text-right">
                  <button onClick={() => navigate(`/admin/orders?search=${encodeURIComponent(order.order_number || order.id)}`)} className="text-primary text-sm hover:underline">{t("View")}</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default RecentOrdersTable;
