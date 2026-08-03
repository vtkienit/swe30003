import { useEffect, useState, type ReactNode } from "react";
import {
  AlertCircle,
  CalendarDays,
  Clock3,
  LoaderCircle,
  MapPin,
  Navigation,
  PackageOpen,
  RefreshCw,
  Truck,
  UserRound,
  Weight,
} from "lucide-react";
import { Helmet } from "react-helmet-async";
import { Link, Navigate, useLocation } from "react-router-dom";
import { getMyShipments, type Shipment } from "../api/shipmentApi";
import { useLanguage } from "../contexts/LanguageContext";
import MainLayout from "../layouts/MainLayout";

type ShipmentFilter = "ACTIVE" | "COMPLETED";

// Read the role saved after login
function currentRole() {
  try {
    const user = JSON.parse(localStorage.getItem("user") || "null") as {
      role?: string;
    } | null;
    return user?.role?.toUpperCase();
  } catch {
    return undefined;
  }
}

// Display shipments owned by the current customer
export default function CustomerShipments() {
  const { lang, t } = useLanguage();
  const location = useLocation();
  const token = localStorage.getItem("token");
  const isCustomer = ["CUSTOMER", "USER"].includes(currentRole() || "");
  const [filter, setFilter] = useState<ShipmentFilter>("ACTIVE");
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [requestKey, setRequestKey] = useState(0);
  const [loading, setLoading] = useState(Boolean(token && isCustomer));
  const [error, setError] = useState("");

  // Load active or completed customer shipments
  useEffect(() => {
    if (!token || !isCustomer) return;

    // Allow the shipment request to stop when filters change
    const controller = new AbortController();

    // Request matching shipments and store the returned list
    getMyShipments(token, filter, controller.signal)
      .then(setShipments)
      .catch((requestError: unknown) => {
        // Ignore cancellation and display other API errors
        if (
          !(requestError instanceof DOMException &&
            requestError.name === "AbortError")
        ) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : t("customerShipmentsError"),
          );
        }
      })
      .finally(() => {
        // Stop loading only after an active request completes
        if (!controller.signal.aborted) setLoading(false);
      });

    // Cancel the old request before loading another filter
    return () => controller.abort();
  }, [filter, isCustomer, requestKey, t, token]);

  // Redirect users without customer access
  if (!token) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  if (!isCustomer) {
    return (
      <MainLayout>
        <div className="mx-auto min-h-[520px] max-w-2xl px-4 py-24 text-center">
          <AlertCircle size={38} className="mx-auto text-red-600" />
          <h1 className="mt-5 text-2xl font-semibold text-text">
            {t("customerShipmentsOnly")}
          </h1>
          <Link
            to="/"
            className="mt-7 inline-flex font-semibold text-primary"
          >
            {t("headerHome")}
          </Link>
        </div>
      </MainLayout>
    );
  }

  // Format shipment values for the selected language
  const locale = lang === "vi" ? "vi-VN" : "en-US";
  // Format a backend date for the selected language
  const formatDate = (value: string | null) =>
    value
      ? new Intl.DateTimeFormat(locale, {
          dateStyle: "medium",
          timeStyle: "short",
        }).format(new Date(value))
      : "—";
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const statusLabels: Record<string, string> = {
    PENDING_ASSIGNMENT: t("shipmentPendingAssignment"),
    ASSIGNED: t("shipmentAssigned"),
    PICKED_UP: t("shipmentPickedUp"),
    IN_TRANSIT: t("shipmentInTransit"),
    DELIVERED: t("shipmentDelivered"),
  };
  const steps = [
    "PENDING_ASSIGNMENT",
    "ASSIGNED",
    "PICKED_UP",
    "IN_TRANSIT",
    "DELIVERED",
  ];

  // Reload shipments from the backend
  const reload = () => {
    setLoading(true);
    setError("");
    setRequestKey((value) => value + 1);
  };

  // Change between active and completed shipments
  const changeFilter = (value: ShipmentFilter) => {
    if (value === filter) return;
    setFilter(value);
    setLoading(true);
    setError("");
  };

  return (
    <MainLayout>
      <Helmet>
        <title>{t("customerShipmentsPageTitle")} | SmartFM</title>
        <meta name="description" content={t("customerShipmentsDesc")} />
      </Helmet>

      <section className="bg-[#07162d] py-14 text-white">
        <div className="mx-auto max-w-7xl px-4 lg:px-8">
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-blue-300">
            {t("customerShipmentsEyebrow")}
          </p>
          <h1 className="mt-3 text-4xl font-semibold sm:text-5xl">
            {t("customerShipmentsTitle")}
          </h1>
          <p className="mt-4 max-w-3xl text-lg leading-8 text-slate-300">
            {t("customerShipmentsDesc")}
          </p>
        </div>
      </section>

      <section className="min-h-[580px] bg-bg-subtle py-12">
        <div className="mx-auto max-w-7xl px-4 lg:px-8">
          <div className="mb-8 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => changeFilter("ACTIVE")}
              className={`rounded-full px-4 py-2 text-sm font-semibold ${
                filter === "ACTIVE"
                  ? "bg-primary text-white"
                  : "border border-border bg-bg text-text-secondary"
              }`}
            >
              {t("customerShipmentsActive")}
            </button>
            <button
              type="button"
              onClick={() => changeFilter("COMPLETED")}
              className={`rounded-full px-4 py-2 text-sm font-semibold ${
                filter === "COMPLETED"
                  ? "bg-primary text-white"
                  : "border border-border bg-bg text-text-secondary"
              }`}
            >
              {t("customerShipmentsDelivered")}
            </button>
            <button
              type="button"
              onClick={reload}
              disabled={loading}
              className="ml-auto inline-flex items-center gap-2 rounded-xl border border-border bg-bg px-4 py-2 text-sm font-semibold text-text-secondary hover:border-primary hover:text-primary disabled:opacity-60"
            >
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
              {t("refresh")}
            </button>
            {!loading && (
              <span className="w-full text-right text-sm font-semibold text-text-secondary sm:w-auto">
                {shipments.length} {t("driverShipmentsCount")}
              </span>
            )}
          </div>

          {error && (
            <div className="mb-6 flex gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
              <AlertCircle size={18} className="shrink-0" />
              {error}
            </div>
          )}

          {loading && (
            <div className="flex items-center justify-center gap-3 rounded-2xl border border-border bg-bg p-14 text-text-secondary">
              <LoaderCircle size={22} className="animate-spin" />
              {t("customerShipmentsLoading")}
            </div>
          )}

          {!loading && shipments.length === 0 && (
            <div className="rounded-3xl border border-border bg-bg p-12 text-center">
              <PackageOpen size={44} className="mx-auto text-primary" />
              <h2 className="mt-5 text-2xl font-semibold text-text">
                {filter === "ACTIVE"
                  ? t("customerShipmentsActiveEmptyTitle")
                  : t("customerShipmentsDeliveredEmptyTitle")}
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-text-secondary">
                {filter === "ACTIVE"
                  ? t("customerShipmentsActiveEmptyDesc")
                  : t("customerShipmentsDeliveredEmptyDesc")}
              </p>
              {filter === "ACTIVE" && (
                <Link
                  to="/orders"
                  className="mt-6 inline-flex rounded-xl bg-primary px-5 py-3 font-semibold text-white"
                >
                  {t("headerMyOrders")}
                </Link>
              )}
            </div>
          )}

          {!loading && shipments.length > 0 && (
            <div className="space-y-6">
              {shipments.map((shipment) => {
                // Find how far this shipment has moved through tracking
                const progressIndex = steps.indexOf(shipment.status);

                return (
                  <article
                    key={shipment.id}
                    className="rounded-3xl border border-border bg-bg p-6 shadow-sm"
                  >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex items-start gap-4">
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-primary">
                          <Truck size={23} />
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-primary">
                            Shipment #{shipment.id}
                          </p>
                          <h2 className="mt-1 text-xl font-semibold text-text">
                            Order #{shipment.orderId}
                          </h2>
                        </div>
                      </div>
                      <span
                        className={`w-fit rounded-full px-3 py-1.5 text-xs font-bold ${
                          shipment.status === "DELIVERED"
                            ? "bg-green-100 text-green-700"
                            : shipment.status === "PENDING_ASSIGNMENT"
                              ? "bg-amber-100 text-amber-700"
                              : "bg-blue-100 text-blue-700"
                        }`}
                      >
                        {statusLabels[shipment.status] || shipment.status}
                      </span>
                    </div>

                    <div className="mt-6 grid gap-4 border-y border-border py-5 sm:grid-cols-2 lg:grid-cols-4">
                      <Detail
                        icon={<MapPin size={17} />}
                        label={t("orderPickupAddress")}
                        value={shipment.pickupAddress}
                      />
                      <Detail
                        icon={<MapPin size={17} />}
                        label={t("orderDeliveryAddress")}
                        value={shipment.deliveryAddress}
                      />
                      <Detail
                        icon={<Weight size={17} />}
                        label={t("orderWeight")}
                        value={`${number.format(shipment.weightKg)} kg`}
                      />
                      <Detail
                        icon={<CalendarDays size={17} />}
                        label={t("orderExpectedDelivery")}
                        value={formatDate(shipment.expectedDeliveryAt)}
                      />
                      <Detail
                        icon={<UserRound size={17} />}
                        label={t("assignmentDriver")}
                        value={shipment.driverName || t("customerWaitingDriver")}
                      />
                      <Detail
                        icon={<Truck size={17} />}
                        label={t("driverVehicle")}
                        value={
                          shipment.licensePlate
                            ? `${shipment.vehicleType} · ${shipment.licensePlate}`
                            : t("customerWaitingDriver")
                        }
                      />
                      <Detail
                        icon={<Navigation size={17} />}
                        label={t("driverCurrentLocation")}
                        value={shipment.currentLocation}
                      />
                      <Detail
                        icon={<Clock3 size={17} />}
                        label={t("homeLastUpdate")}
                        value={formatDate(shipment.lastUpdatedAt)}
                      />
                    </div>

                    <div className="mt-6 rounded-2xl bg-bg-subtle p-5">
                      <p className="text-sm font-semibold text-text">
                        {t("shipmentProgress")}
                      </p>
                      <div className="mt-4 grid grid-cols-5 gap-2">
                        {steps.map((step, index) => (
                          <div key={step}>
                            <div
                              className={`h-2 rounded-full ${
                                index <= progressIndex
                                  ? "bg-primary"
                                  : "bg-border"
                              }`}
                            />
                            <p
                              className={`mt-2 text-[11px] sm:text-xs ${
                                index <= progressIndex
                                  ? "font-semibold text-primary"
                                  : "text-text-tertiary"
                              }`}
                            >
                              {statusLabels[step]}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </MainLayout>
  );
}

type DetailProps = {
  icon: ReactNode;
  label: string;
  value: string;
};

// Display one labelled shipment value
function Detail({ icon, label, value }: DetailProps) {
  return (
    <div>
      <p className="flex items-center gap-2 text-xs font-medium text-text-tertiary">
        {icon}
        {label}
      </p>
      <p className="mt-2 text-sm font-semibold leading-6 text-text">{value}</p>
    </div>
  );
}
