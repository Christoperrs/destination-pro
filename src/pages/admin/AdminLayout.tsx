import React from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  Compass,
  FileText,
  LayoutDashboard,
  LogOut,
  MapPin,
  MessageSquare,
  Newspaper,
  Settings,
  Store,
  Users,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const ADMIN_NAV = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/attractions", label: "Attractions", icon: MapPin },
  { to: "/admin/events", label: "Events & RSVPs", icon: Calendar },
  { to: "/admin/bookings", label: "Tour Bookings", icon: Compass },
  { to: "/admin/directory", label: "Directory", icon: Store },
  { to: "/admin/services", label: "Services & Bills", icon: FileText },
  { to: "/admin/news", label: "News & Alerts", icon: Newspaper },
  { to: "/admin/community", label: "Community & Media", icon: MessageSquare },
  { to: "/admin/users", label: "Users", icon: Users },
  { to: "/admin/settings", label: "Settings", icon: Settings },
];

export const AdminLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col lg:flex-row">
      <aside className="lg:w-64 bg-secondary-800 text-white shrink-0 flex flex-col">
        <div className="p-5 border-b border-white/10">
          <Link to="/" className="flex items-center gap-2">
            <span className="font-serif font-bold text-lg text-white">Emerald Valley</span>
          </Link>
          <p className="text-xs text-primary-300 mt-0.5">Village Admin Console</p>
        </div>

        <nav aria-label="Admin sidebar" className="p-3 flex-grow overflow-x-auto lg:overflow-y-auto">
          <ul className="flex lg:flex-col gap-1">
            {ADMIN_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.to} className="shrink-0">
                  <NavLink
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                        isActive
                          ? "bg-primary-500 text-white"
                          : "text-gray-200 hover:bg-white/10 hover:text-white"
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {item.label}
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="p-4 border-t border-white/10 space-y-2 text-xs">
          <p className="text-gray-300 truncate">{user?.email}</p>
          <div className="flex gap-2">
            <Link
              to="/"
              className="flex-1 inline-flex items-center justify-center gap-1 py-2 px-2 rounded bg-white/10 hover:bg-white/20 text-white"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Site
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="flex-1 inline-flex items-center justify-center gap-1 py-2 px-2 rounded bg-red-600/80 hover:bg-red-600 text-white"
            >
              <LogOut className="w-3.5 h-3.5" /> Out
            </button>
          </div>
        </div>
      </aside>

      <div className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 overflow-x-hidden">
        <Outlet />
      </div>
    </div>
  );
};
