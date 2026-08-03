import { useState } from "react";
import {
  Building2,
  Languages,
  LogOut,
  Menu,
  Moon,
  Sun,
  Truck,
  X,
} from "lucide-react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useLanguage } from "../contexts/LanguageContext";
import { useTheme } from "../contexts/ThemeContext";

type StoredUser = {
  name: string;
  role: string;
  branchId?: number | null;
  branchName?: string | null;
};

// Read the signed-in user from local storage
function readUser(): StoredUser | null {
  try {
    return JSON.parse(localStorage.getItem("user") || "null") as StoredUser | null;
  } catch {
    return null;
  }
}

// Display navigation and account controls
export default function Header() {
  const { lang, setLang, t } = useLanguage();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const [user, setUser] = useState(readUser);
  const [menuOpen, setMenuOpen] = useState(false);
  const role = user?.role?.toUpperCase();
  const showsBranch =
    ["STAFF", "DRIVER"].includes(role || "") && Boolean(user?.branchName);

  // Build navigation links for the current role
  const navLinks =
    role === "STAFF"
      ? [
          ["/staff/orders", t("headerStaffOrders")],
          ["/staff/assignments", t("headerAssignments")],
        ]
      : role === "DRIVER"
        ? [["/driver/shipments", t("headerDriverShipments")]]
      : [
          ["/", t("headerHome")],
          ["/offerings", t("headerOfferings")],
          ...(["CUSTOMER", "USER"].includes(role || "")
            ? [
                ["/orders", t("headerMyOrders")],
                ["/shipments", t("headerMyShipments")],
                ["/invoices", t("headerInvoices")],
              ]
            : [["/#process", t("headerProcess")]]),
        ];

  // Clear saved login data before returning home
  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    setMenuOpen(false);
    navigate("/", { replace: true });
  };

  // Reuse language and theme controls on desktop and mobile
  const controls = (
    <>
      <button
        type="button"
        onClick={() => setLang(lang === "vi" ? "en" : "vi")}
        className="flex h-10 items-center gap-2 rounded-xl border border-border px-3 text-sm font-semibold text-text-secondary hover:border-primary hover:text-primary"
        aria-label={t("language")}
      >
        <Languages size={17} />
        {lang.toUpperCase()}
      </button>
      <button
        type="button"
        onClick={() => setTheme(theme === "light" ? "dark" : "light")}
        className="flex h-10 w-10 items-center justify-center rounded-xl border border-border text-text-secondary hover:border-primary hover:text-primary"
        aria-label={t("theme")}
      >
        {theme === "light" ? <Moon size={17} /> : <Sun size={17} />}
      </button>
    </>
  );

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-bg/95 backdrop-blur-xl">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-4 lg:px-8">
        <Link to="/" className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-white">
            <Truck size={22} />
          </span>
          <span>
            <strong className="block text-xl leading-none text-text">SmartFM</strong>
            <small className="mt-1 block font-semibold tracking-[0.16em] text-text-tertiary">
              ABC-TRANS
            </small>
          </span>
        </Link>

        <nav className="hidden items-center gap-8 lg:flex">
          {navLinks.map(([to, label]) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              className={({ isActive }) =>
                `text-sm font-semibold transition hover:text-primary ${
                  isActive && to !== "/#process"
                    ? "text-primary"
                    : "text-text-secondary"
                }`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          {controls}
          {user ? (
            <>
              {showsBranch && (
                <div className="ml-2 flex h-11 min-w-40 max-w-52 items-center gap-2 rounded-xl border border-border bg-bg-secondary px-3">
                  <Building2 size={17} className="shrink-0 text-primary" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-text-tertiary">
                      {t("headerBranchName")}
                    </p>
                    <p className="truncate text-xs font-semibold text-text">
                      {user.branchName}
                    </p>
                  </div>
                </div>
              )}
              <div className="ml-2 max-w-32">
                <p className="truncate text-sm font-semibold text-text">
                  {user.name}
                </p>
                <p className="text-[10px] font-bold uppercase text-primary">
                  {user.role}
                </p>
              </div>
              <button
                type="button"
                onClick={logout}
                className="flex h-10 w-10 items-center justify-center rounded-xl text-red-600 hover:bg-red-50"
                aria-label={t("logout")}
              >
                <LogOut size={18} />
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="ml-2 px-3 py-2 text-sm font-semibold text-text-secondary hover:text-primary"
              >
                {t("login")}
              </Link>
              <Link
                to="/register"
                className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
              >
                {t("register")}
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-border text-text lg:hidden"
          aria-label={t("menu")}
        >
          {menuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
      </div>

      {menuOpen && (
        <div className="border-t border-border bg-bg px-4 py-5 shadow-xl lg:hidden">
          <nav className="space-y-1">
            {navLinks.map(([to, label]) => (
              <Link
                key={to}
                to={to}
                onClick={() => setMenuOpen(false)}
                className="block rounded-xl px-4 py-3 font-semibold text-text-secondary hover:bg-bg-secondary hover:text-primary"
              >
                {label}
              </Link>
            ))}
          </nav>
          <div className="my-4 border-t border-border" />
          <div className="flex gap-2">{controls}</div>
          {showsBranch && (
            <div className="mt-4 flex items-center gap-3 rounded-xl border border-border bg-bg-secondary p-3">
              <Building2 size={19} className="shrink-0 text-primary" />
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-text-tertiary">
                  {t("headerBranchName")}
                </p>
                <p className="truncate text-sm font-semibold text-text">
                  {user?.branchName}
                </p>
              </div>
            </div>
          )}
          {user ? (
            <div
              className={`flex items-center justify-between rounded-xl bg-bg-secondary p-3 ${
                showsBranch ? "mt-2" : "mt-4"
              }`}
            >
              <div>
                <p className="font-semibold text-text">{user.name}</p>
                <p className="text-xs font-bold uppercase text-primary">
                  {user.role}
                </p>
              </div>
              <button type="button" onClick={logout} className="text-red-600">
                <LogOut size={19} />
              </button>
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Link
                to="/login"
                className="rounded-xl border border-border p-3 text-center font-semibold text-text"
              >
                {t("login")}
              </Link>
              <Link
                to="/register"
                className="rounded-xl bg-primary p-3 text-center font-semibold text-white"
              >
                {t("register")}
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
