import { Truck } from "lucide-react";
import { Link } from "react-router-dom";
import { useLanguage } from "../contexts/LanguageContext";

// Read the current role for role-based footer links
function readRole() {
  try {
    return (
      JSON.parse(localStorage.getItem("user") || "null") as {
        role?: string;
      } | null
    )?.role?.toUpperCase() || "";
  } catch {
    return "";
  }
}

// Display the shared footer and useful page links
export default function Footer() {
  const { t } = useLanguage();
  const role = readRole();

  // Point each role to its main working page
  const ordersLink =
    role === "STAFF"
      ? "/staff/orders"
      : role === "DRIVER"
        ? "/driver/shipments"
        : "/orders";
  const ordersLabel =
    role === "STAFF"
      ? t("headerStaffOrders")
      : role === "DRIVER"
        ? t("headerDriverShipments")
        : t("headerMyOrders");

  return (
    <footer className="border-t border-slate-800 bg-[#07162d] text-white">
      <div className="mx-auto max-w-7xl px-4 py-12 lg:px-8">
        <div className="flex flex-col justify-between gap-10 md:flex-row">
          <div className="max-w-md">
            <Link to="/" className="inline-flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600">
                <Truck size={22} />
              </span>
              <span className="text-xl font-semibold">SmartFM</span>
            </Link>
            <p className="mt-5 leading-7 text-slate-400">
              {t("footerDescription")}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-x-14 gap-y-4 text-sm">
            <Link to="/" className="text-slate-400 hover:text-blue-300">
              {t("headerHome")}
            </Link>
            <Link to="/login" className="text-slate-400 hover:text-blue-300">
              {t("login")}
            </Link>
            <Link
              to="/offerings"
              className="text-slate-400 hover:text-blue-300"
            >
              {t("headerOfferings")}
            </Link>
            <Link to="/register" className="text-slate-400 hover:text-blue-300">
              {t("register")}
            </Link>
            <Link to="/#process" className="text-slate-400 hover:text-blue-300">
              {t("headerProcess")}
            </Link>
            <Link
              to={ordersLink}
              className="text-slate-400 hover:text-blue-300"
            >
              {ordersLabel}
            </Link>
            {["CUSTOMER", "USER"].includes(role) && (
              <>
                <Link
                  to="/shipments"
                  className="text-slate-400 hover:text-blue-300"
                >
                  {t("headerMyShipments")}
                </Link>
                <Link
                  to="/invoices"
                  className="text-slate-400 hover:text-blue-300"
                >
                  {t("headerInvoices")}
                </Link>
              </>
            )}
            {role === "STAFF" && (
              <Link
                to="/staff/assignments"
                className="text-slate-400 hover:text-blue-300"
              >
                {t("headerAssignments")}
              </Link>
            )}
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-white/10 pt-6 text-sm text-slate-500 sm:flex-row sm:justify-between">
          <span>© 2026 SmartFM · ABC-Trans</span>
          <span>{t("footerRights")}</span>
        </div>
      </div>
    </footer>
  );
}
