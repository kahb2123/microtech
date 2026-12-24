import { NavLink, Outlet } from "react-router-dom";
import LocalizedText from "../../components/LocalizedText";
import { BarChart3, CreditCard, TrendingUp } from "lucide-react";

const tabs = [
  { label: "Income", path: "income", icon: TrendingUp },
  { label: "Expenses", path: "expenses", icon: CreditCard },
  { label: "Financial Reports", path: "reports", icon: BarChart3 },
];

const FinancialManagement = () => (
  <div className="p-3 sm:p-6">
    <div className="mb-6">
      <h1 className="text-2xl font-bold text-dark"><LocalizedText>Financial Management</LocalizedText></h1>
      <p className="mt-1 text-sm text-gray-500">Manage income, expenses, and financial reports.</p>
    </div>

    <nav aria-label="Financial management sections" className="mb-6 overflow-x-auto">
      <div className="flex min-w-max gap-2 border-b border-gray-200 pb-2">
        {tabs.map(({ label, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            className={({ isActive }) => `flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${
              isActive ? "bg-primary text-white shadow-sm" : "text-gray-600 hover:bg-gray-100 hover:text-dark"
            }`}
          >
            <Icon size={16} />
            <LocalizedText>{label}</LocalizedText>
          </NavLink>
        ))}
      </div>
    </nav>

    <Outlet />
  </div>
);

export default FinancialManagement;
