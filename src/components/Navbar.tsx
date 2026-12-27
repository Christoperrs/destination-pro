import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  LogOut,
  MapPin,
  Menu,
  Phone,
  ShieldCheck,
  User as UserIcon,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useSettings } from "../context/SettingsContext";

const NAV_LINKS = [
  { label: "Home", to: "/" },
  { label: "Tourism", to: "/tourism" },
  { label: "Events", to: "/events" },
  { label: "Directory", to: "/directory" },
  { label: "Services", to: "/services" },
  { label: "News", to: "/news" },
  { label: "Gallery", to: "/gallery" },
  { label: "Track", to: "/track" },
];

export const Navbar: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [dismissedAlert, setDismissedAlert] = useState<number | null>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { settings, alerts } = useSettings();

  const isHomeTop = location.pathname === "/" && !scrolled;
  const solid = !isHomeTop;

  const activeAlert = alerts.find((a) => a.id !== dismissedAlert);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll);
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <div className="fixed top-0 left-0 right-0 z-50">
      {activeAlert && !location.pathname.startsWith("/admin") && (
        <div
          role="status"
          aria-live="polite"
          className="bg-red-700 text-white text-xs sm:text-sm py-2 px-4 flex items-center justify-between gap-3 shadow-sm"
        >
          <div className="container-custom flex items-center justify-between gap-3 px-0">
            <div className="flex items-center gap-2 min-w-0">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-300" />
              <span className="truncate font-medium">
                {activeAlert.title}:{" "}
                <span className="font-normal opacity-95">{activeAlert.summary}</span>
              </span>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <Link
                to="/news"
                className="underline font-medium hover:text-amber-200 whitespace-nowrap"
              >
                Details
              </Link>
              <button
                type="button"
                onClick={() => setDismissedAlert(activeAlert.id)}
                aria-label="Dismiss alert"
                className="p-0.5 hover:bg-red-800 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      <header
        className={`w-full transition-all duration-300 ${
          solid ? "bg-white/95 backdrop-blur-md shadow-md py-2.5" : "bg-transparent py-4"
        }`}
      >
        <div className="container-custom">
          <div className="flex items-center justify-between gap-4">
            <Link to="/" className="flex items-center shrink-0">
              <svg
                className={`w-8 h-8 ${solid ? "text-primary-600" : "text-primary-300"}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z"
                />
              </svg>
              <div className="ml-2 leading-tight">
                <span
                  className={`font-serif font-bold text-lg sm:text-xl ${
                    solid ? "text-primary-700" : "text-white"
                  }`}
                >
                  Emerald Valley
                </span>
                <span
                  className={`block text-[11px] ${
                    solid ? "text-gray-600" : "text-gray-200"
                  }`}
                >
                  {settings.tagline || "Village Tourism"}
                </span>
              </div>
            </Link>

            <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-5">
              <ul className="flex items-center gap-5">
                {NAV_LINKS.map((item) => {
                  const active =
                    item.to === "/"
                      ? location.pathname === "/"
                      : location.pathname.startsWith(item.to);
                  return (
                    <li key={item.to}>
                      <Link
                        to={item.to}
                        className={`text-sm font-medium transition-colors hover:text-primary-500 ${
                          active
                            ? solid
                              ? "text-primary-600 font-semibold"
                              : "text-primary-300 font-semibold"
                            : solid
                            ? "text-gray-800"
                            : "text-white"
                        }`}
                      >
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>

              <div className="h-5 w-px bg-gray-300/60" aria-hidden="true" />

              {user ? (
                <div className="flex items-center gap-2">
                  {user.role === "admin" && (
                    <Link
                      to="/admin"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-secondary-700 text-white text-xs font-medium hover:bg-secondary-800 transition-colors"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Admin
                    </Link>
                  )}
                  <Link
                    to="/account"
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                      solid
                        ? "bg-primary-50 text-primary-700 hover:bg-primary-100"
                        : "bg-white/15 text-white hover:bg-white/25"
                    }`}
                  >
                    <UserIcon className="w-3.5 h-3.5" />
                    {user.fullName.split(" ")[0]}
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    aria-label="Log out"
                    className={`p-1.5 rounded-md transition-colors ${
                      solid
                        ? "text-gray-600 hover:bg-gray-100 hover:text-red-600"
                        : "text-white/90 hover:bg-white/15"
                    }`}
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Link
                    to="/login"
                    className={`text-sm font-medium px-3 py-1.5 rounded-md transition-colors ${
                      solid
                        ? "text-gray-800 hover:bg-gray-100"
                        : "text-white hover:bg-white/15"
                    }`}
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    className="text-sm font-medium px-3.5 py-1.5 rounded-md bg-primary-500 text-white hover:bg-primary-600 transition-colors"
                  >
                    Join
                  </Link>
                </div>
              )}
            </nav>

            <button
              type="button"
              className="lg:hidden p-2 rounded-md focus-visible:outline-primary-500"
              onClick={() => setOpen((v) => !v)}
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
            >
              {open ? (
                <X className={`w-6 h-6 ${solid ? "text-gray-800" : "text-white"}`} />
              ) : (
                <Menu className={`w-6 h-6 ${solid ? "text-gray-800" : "text-white"}`} />
              )}
            </button>
          </div>
        </div>
      </header>

      {open && (
        <div className="lg:hidden fixed inset-0 top-[60px] z-40 bg-white overflow-y-auto shadow-xl">
          <nav aria-label="Mobile navigation" className="container-custom py-6">
            <ul className="space-y-2">
              {NAV_LINKS.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className={`block px-3 py-2.5 rounded-lg text-base font-medium ${
                      location.pathname === item.to
                        ? "bg-primary-50 text-primary-700"
                        : "text-gray-800 hover:bg-gray-50"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>

            <div className="mt-6 pt-6 border-t border-gray-200 space-y-3">
              {user ? (
                <>
                  <Link
                    to="/account"
                    className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-primary-50 text-primary-800 font-medium"
                  >
                    <UserIcon className="w-5 h-5" />
                    My Account ({user.fullName})
                  </Link>
                  {user.role === "admin" && (
                    <Link
                      to="/admin"
                      className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-secondary-700 text-white font-medium"
                    >
                      <ShieldCheck className="w-5 h-5" />
                      Admin Dashboard
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-red-700 hover:bg-red-50 font-medium"
                  >
                    <LogOut className="w-5 h-5" />
                    Sign Out
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <Link
                    to="/login"
                    className="btn btn-outline py-2.5 text-center"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    className="btn btn-primary py-2.5 text-center"
                  >
                    Register
                  </Link>
                </div>
              )}
            </div>

            <div className="mt-6 pt-6 border-t border-gray-200 space-y-2 text-sm text-gray-600">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-primary-600" />
                <span>{settings.location_short}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-primary-600" />
                <span>{settings.phone}</span>
              </div>
            </div>
          </nav>
        </div>
      )}
    </div>
  );
};
