import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
  Bell, User, LogOut, Menu, Calendar, ChevronDown, Search,
} from "lucide-react";

const rangeOptions = [
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "last7", label: "Last 7 Days" },
  { value: "last30", label: "Last 30 Days" },
  { value: "thisMonth", label: "This Month" },
  { value: "lastMonth", label: "Last Month" },
  { value: "thisYear", label: "This Year" },
  { value: "custom", label: "Custom Range" },
];

const DashboardHeader = ({ user, logout, sidebarOpen, setSidebarOpen, location, navigate, onRangeChange, activeRange }) => {
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [customDate, setCustomDate] = useState("");

  const handleRangeSelect = (value) => {
    setProfileOpen(false);
    if (value === "custom") {
      // custom date handled by date picker input
      return;
    }
    onRangeChange(value);
  };

  return (
    <header className="sticky top-0 z-20 bg-white border-b border-[#E2E8F0] h-16 px-6 flex items-center justify-between">
      <div className="flex items-center gap-4">
        <button className="lg:hidden text-gray-600" onClick={() => setSidebarOpen((o) => !o)}>
          <Menu size={22} />
        </button>
        <div className="hidden lg:flex items-center gap-3">
          <Link to="/admin" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center text-white font-bold text-xs">
              MT
            </div>
            <span className="font-bold text-dark text-sm">MicroTech</span>
          </Link>
          <div className="flex items-center gap-2 text-sm">
            <Calendar size={14} className="text-gray-500" />
            <span className="text-gray-600">{new Date().toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}</span>
          </div>
        </div>
      </div>

      <div className="hidden lg:flex items-center gap-6">
        <div className="relative">
          <button onClick={() => setNotificationsOpen(!notificationsOpen)} className="relative p-2 text-gray-500 hover:text-primary transition-colors">
            <Bell size={20} />
            <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
          </button>
          {notificationsOpen && (
            <div className="absolute right-0 mt-2 w-64 bg-white border border-gray-200 rounded-xl shadow-lg py-2">
              <div className="px-4 py-2 border-b border-gray-100">
                <span className="text-xs font-semibold text-dark">Notifications</span>
              </div>
              <div className="px-4 py-3 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-blue-100 rounded flex items-center justify-center text-blue-600"><Bell size={12} /></div>
                  <div>
                    <div className="text-xs font-medium text-dark">New order received</div>
                    <div className="text-[10px] text-gray-500">ORD-5002 from Dawit Assefa</div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-green-100 rounded flex items-center justify-center text-green-600"><ShoppingCartIcon size={12} /></div>
                  <div>
                    <div className="text-xs font-medium text-dark">Payment received</div>
                    <div className="text-[10px] text-gray-500">Br 59,500 from Alemayehu Bekele</div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-yellow-100 rounded flex items-center justify-center text-yellow-600"><AlertIcon size={12} /></div>
                  <div>
                    <div className="text-xs font-medium text-dark">Low stock alert</div>
                    <div className="text-[10px] text-gray-500">RTX 4070 GPU below threshold</div>
                  </div>
                </div>
              </div>
              <div className="px-4 py-2 border-t border-gray-100">
                <button className="w-full text-xs text-primary hover:bg-gray-50 py-2 px-4 rounded-lg">View all notifications</button>
              </div>
            </div>
          )}
        </div>

        <div className="relative group">
          <button onClick={() => setProfileOpen(!profileOpen)} className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors">
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white text-xs font-bold">
              {user?.name?.charAt(0) || "A"}
            </div>
            <div className="text-right hidden sm:block">
              <p className="text-sm font-semibold text-dark">{user?.name || "Admin User"}</p>
              <p className="text-xs text-gray-500 capitalize">{user?.role_id === 1 ? "Super Admin" : "Staff"}</p>
            </div>
            <ChevronDown size={14} className="text-gray-500" />
          </button>
          {profileOpen && (
            <div className="absolute right-0 mt-2 w-48 bg-white border border-gray-200 rounded-xl shadow-lg py-2">
              <div className="px-4 py-2 border-b border-gray-100">
                <span className="text-xs font-semibold text-dark">Account</span>
              </div>
              <button className="w-full text-left px-4 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-primary flex items-center gap-2">
                <User size={16} /> Profile
              </button>
              <button className="w-full text-left px-4 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-primary flex items-center gap-2">
                <Calendar size={16} /> Settings
              </button>
              <button onClick={logout} className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2">
                <LogOut size={16} /> Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

const ShoppingCartIcon = ({ size = 16 }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="1" cy="21" r="1"/><circle cx="5" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M3 11h14.5l-1.13 7A1 1 0 0 0 16.37 21H18a1 1 0 0 0 1-1v-3.57a2 2 0 0 0 .62-1.29l-.87-5.23A2 2 0 0 0 15.84 5H7.18a2 2 0 0 0-1.69 1.06l-.32 1.92"/><path d="M21 21V19a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v2"/></svg>
);

const AlertIcon = ({ size = 16 }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 29v-6a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v6"/><path d="M10 23h4"/><path d="M14 14.5V19"/><circle cx="12" cy="8" r="7"/></svg>
);

export default DashboardHeader;
