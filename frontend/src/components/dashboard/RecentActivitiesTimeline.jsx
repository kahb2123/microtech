import { Package, Users, ShoppingCart, CreditCard, Truck, RefreshCw, AlertCircle } from "lucide-react";

const TrashIcon = ({ size = 16 }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
);

const activityIcons = {
  create: Package,
  update: RefreshCw,
  delete: TrashIcon,
  "update_status": Truck,
  default: ShoppingCart,
};

const entityLabels = {
  orders: "Order",
  products: "Product",
  users: "User",
  sales: "Sale",
  purchases: "Purchase",
  categories: "Category",
  inventory: "Inventory",
  "contact_messages": "Contact",
  expense_records: "Expense",
};

const actionLabels = {
  create: "created",
  update: "updated",
  delete: "deleted",
  "update_status": "status changed",
  default: "modified",
};

const RecentActivitiesTimeline = ({ activities = [] }) => {
  if (!activities || activities.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8 flex flex-col items-center justify-center text-center">
        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center text-gray-400 mb-4">
          <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 0 1 9 9c9 0 9-9 9-9a9 9 0 0 1-9-9"/><circle cx="12" cy="12" r="2"/></svg>
        </div>
        <h3 className="font-semibold text-dark mb-1">No Activities</h3>
        <p className="text-sm text-gray-500">No recent activities found.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="p-6 border-b border-gray-100">
        <h3 className="font-semibold text-dark">Recent Activities</h3>
      </div>
      <div className="divide-y divide-gray-100">
        {activities.map((activity, index) => {
          const action = activity.action || "default";
          const entity = activity.entity_type || "item";
          const Icon = activityIcons[action] || activityIcons.default;
          const isLast = index === activities.length - 1;

          return (
            <div key={activity.id} className="p-6 flex gap-4">
              <div className="relative">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${index === 0 ? "bg-primary text-white" : "bg-gray-100 text-gray-500"}`}>
                  <Icon size={16} />
                </div>
                {!isLast && (
                  <div className="absolute -left-3 top-6 bottom-6 w-0.5 bg-gray-200" />
                )}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 text-sm">
                  <span className="font-medium text-dark">{activity.first_name || "System"} {activity.last_name || ""}</span>
                  <span className="text-gray-500">{actionLabels[action] || action}</span>
                  <span className="text-gray-500">{entityLabels[entity] || entity}</span>
                  <span className="text-gray-400">#{activity.entity_id}</span>
                </div>
                <div className="text-xs text-gray-500 mt-1">
                  {activity.created_at ? new Date(activity.created_at).toLocaleString() : "-"}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default RecentActivitiesTimeline;
