import { useEffect, useState, type ReactNode } from "react";
import {
  AlertCircle,
  CalendarDays,
  Check,
  Clock3,
  LoaderCircle,
  MapPin,
  Navigation,
  PackageCheck,
  PackageOpen,
  RefreshCw,
  Truck,
  UserRound,
  Weight,
} from "lucide-react";
import { Helmet } from "react-helmet-async";
import { Link, Navigate, useLocation } from "react-router-dom";
import {
  getMyShipments,
  updateShipmentTracking,
  type Shipment,
} from "../api/shipmentApi";
import { useLanguage } from "../contexts/LanguageContext";
import MainLayout from "../layouts/MainLayout";

type NextStatus = "PICKED_UP" | "IN_TRANSIT" | "DELIVERED";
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

// Display assigned shipments and tracking controls
export default function DriverShipments() {
  const { lang, t } = useLanguage();
  const location = useLocation();
  const token = localStorage.getItem("token");
  const isDriver = currentRole() === "DRIVER";
  const [filter, setFilter] = useState<ShipmentFilter>("ACTIVE");
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [requestKey, setRequestKey] = useState(0);
  const [locations, setLocations] = useState<Record<number, string>>({});
  const [workingId, setWorkingId] = useState<number | null>(null);
  const [workingStatus, setWorkingStatus] = useState<NextStatus | null>(null);
  const [loading, setLoading] = useState(Boolean(token && isDriver));
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Load shipments assigned to the current driver
  useEffect(() => {
    if (!token || !isDriver) return;

    // Allow the shipment request to stop when filters change
    const controller = new AbortController();

    // Request shipments assigned to the signed-in driver
    getMyShipments(token, filter, controller.signal)
      .then((data) => {
        // Store shipments and prepare editable location values
        setShipments(data);
        setLocations(
          Object.fromEntries(
            data.map((shipment) => [
              shipment.id,
              shipment.currentLocation || "",
            ]),
          ),
        );
      })
      .catch((requestError: unknown) => {
        // Ignore cancellation and display other API errors
        if (
          !(requestError instanceof DOMException &&
            requestError.name === "AbortError")
        ) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : t("driverError"),
          );
        }
      })
      .finally(() => {
        // Stop loading only after an active request completes
        if (!controller.signal.aborted) setLoading(false);
      });

    // Cancel the old request before loading another filter
    return () => controller.abort();
  }, [filter, isDriver, requestKey, t, token]);

  // Redirect users without driver access
  if (!token) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  if (!isDriver) {
    return (
      <MainLayout>
        <div className="mx-auto min-h-[520px] max-w-2xl px-4 py-24 text-center">
          <AlertCircle size={38} className="mx-auto text-red-600" />
          <h1 className="mt-5 text-2xl font-semibold text-text">
            {t("driverOnly")}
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
    ASSIGNED: t("shipmentAssigned"),
    PICKED_UP: t("shipmentPickedUp"),
    IN_TRANSIT: t("shipmentInTransit"),
    DELIVERED: t("shipmentDelivered"),
  };
  const actionLabels: Record<NextStatus, string> = {
    PICKED_UP: t("driverUpdatePickup"),
    IN_TRANSIT: t("driverUpdateTransit"),
    DELIVERED: t("driverUpdateDelivered"),
  };
  const nextStatuses: Record<string, NextStatus> = {
    ASSIGNED: "PICKED_UP",
    PICKED_UP: "IN_TRANSIT",
    IN_TRANSIT: "DELIVERED",
  };
  const steps = ["ASSIGNED", "PICKED_UP", "IN_TRANSIT", "DELIVERED"];

  // Reload assigned shipments from the backend
  const reload = () => {
    setLoading(true);
    setError("");
    setNotice("");
    setRequestKey((value) => value + 1);
  };

  // Save the next status and current shipment location
  const updateTracking = async (shipment: Shipment, targetStatus?: NextStatus) => {
    const nextStatus = targetStatus || nextStatuses[shipment.status];
    const currentLocation = locations[shipment.id]?.trim();

    if (!nextStatus || !currentLocation) return;

    setWorkingId(shipment.id);
    setWorkingStatus(nextStatus);
    setError("");
    setNotice("");

    try {
      // Send the next status and latest location to the backend
      const updated = await updateShipmentTracking(
        shipment.id,
        nextStatus,
        currentLocation,
        token,
      );

      if (nextStatus === "DELIVERED") {
        // Move delivered shipments to the completed view
        setNotice(t("driverDelivered"));
        setFilter("COMPLETED");
        setLoading(true);
      } else {
        // Replace only the shipment returned by the tracking request
        setShipments((current) =>
          current.map((item) => (item.id === updated.id ? updated : item)),
        );
        setNotice(
          shipment.status === "IN_TRANSIT" && nextStatus === "IN_TRANSIT"
            ? t("driverLocationUpdated")
            : t("driverUpdated"),
        );
      }
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : t("driverError"),
      );
    } finally {
      setWorkingId(null);
      setWorkingStatus(null);
    }
  };

  return (
    <MainLayout>
      <Helmet>
        <title>{t("driverPageTitle")} | SmartFM</title>
        <meta name="description" content={t("driverDesc")} />
      </Helmet>

      <section className="bg-[#07162d] py-14 text-white">
        <div className="mx-auto max-w-7xl px-4 lg:px-8">
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-blue-300">
            {t("driverEyebrow")}
          </p>
          <h1 className="mt-3 text-4xl font-semibold sm:text-5xl">
            {t("driverTitle")}
          </h1>
          <p className="mt-4 max-w-3xl text-lg leading-8 text-slate-300">
            {t("driverDesc")}
          </p>
        </div>
      </section>

      <section className="min-h-[580px] bg-bg-subtle py-12">
        <div className="mx-auto max-w-7xl px-4 lg:px-8">
          <div className="mb-8 flex flex-wrap items-center gap-2">
            {(
              [
                ["ACTIVE", t("driverActiveTab")],
                ["COMPLETED", t("driverCompletedTab")],
              ] as [ShipmentFilter, string][]
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => {
                  if (value === filter) return;
                  setFilter(value);
                  setLoading(true);
                  setError("");
                  setNotice("");
                }}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                  filter === value
                    ? "bg-primary text-white"
                    : "border border-border bg-bg text-text-secondary hover:border-primary"
                }`}
              >
                {label}
              </button>
            ))}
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
            <Message type="error">
              <AlertCircle size={18} />
              {error}
            </Message>
          )}
          {notice && (
            <Message type="success">
              <Check size={18} />
              {notice}
            </Message>
          )}

          {loading && (
            <div className="flex items-center justify-center gap-3 rounded-2xl border border-border bg-bg p-14 text-text-secondary">
              <LoaderCircle size={22} className="animate-spin" />
              {t("driverLoading")}
            </div>
          )}

          {!loading && shipments.length === 0 && (
            <div className="rounded-3xl border border-border bg-bg p-12 text-center">
              <PackageOpen size={44} className="mx-auto text-primary" />
              <h2 className="mt-5 text-2xl font-semibold text-text">
                {filter === "ACTIVE"
                  ? t("driverEmptyTitle")
                  : t("driverCompletedEmptyTitle")}
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-text-secondary">
                {filter === "ACTIVE"
                  ? t("driverEmptyDesc")
                  : t("driverCompletedEmptyDesc")}
              </p>
            </div>
          )}

          {!loading && shipments.length > 0 && (
            <div className="space-y-6">
              {shipments.map((shipment) => {
                const nextStatus = nextStatuses[shipment.status];
                const progressIndex = steps.indexOf(shipment.status);
                const isWorking = workingId === shipment.id;
                const inTransit = shipment.status === "IN_TRANSIT";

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
                          <p className="mt-1 text-sm text-text-secondary">
                            {shipment.customerName}
                          </p>
                        </div>
                      </div>
                      <span className="w-fit rounded-full bg-blue-100 px-3 py-1.5 text-xs font-bold text-blue-700">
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
                        value={shipment.driverName || "—"}
                      />
                      <Detail
                        icon={<Truck size={17} />}
                        label={t("driverVehicle")}
                        value={
                          shipment.licensePlate
                            ? `${shipment.vehicleType} · ${shipment.licensePlate}`
                            : "—"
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
                      <div className="mt-4 grid grid-cols-4 gap-2">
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
                              className={`mt-2 text-xs ${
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

                    {nextStatus && (
                      <form
                        onSubmit={(event) => {
                          event.preventDefault();
                          updateTracking(shipment);
                        }}
                        className="mt-5 flex flex-col gap-3 sm:flex-row"
                      >
                        <label className="relative flex-1">
                          <Navigation
                            size={18}
                            className="absolute left-4 top-1/2 -translate-y-1/2 text-text-tertiary"
                          />
                          <input
                            value={locations[shipment.id] || ""}
                            onChange={(event) =>
                              setLocations((current) => ({
                                ...current,
                                [shipment.id]: event.target.value,
                              }))
                            }
                            placeholder={t("driverLocationPlaceholder")}
                            maxLength={200}
                            required
                            className="h-12 w-full rounded-xl border border-border bg-bg pl-11 pr-4 text-text outline-none focus:border-primary focus:ring-2 focus:ring-blue-500/10"
                          />
                        </label>
                        {inTransit && (
                          <button
                            type="button"
                            onClick={() =>
                              updateTracking(shipment, "IN_TRANSIT")
                            }
                            disabled={isWorking}
                            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-primary px-5 font-semibold text-primary disabled:opacity-60"
                          >
                            {isWorking &&
                            workingStatus === "IN_TRANSIT" ? (
                              <LoaderCircle
                                size={18}
                                className="animate-spin"
                              />
                            ) : (
                              <Navigation size={18} />
                            )}
                            {isWorking &&
                            workingStatus === "IN_TRANSIT"
                              ? t("driverUpdating")
                              : t("driverUpdateLocation")}
                          </button>
                        )}
                        <button
                          type="submit"
                          disabled={isWorking}
                          className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-5 font-semibold text-white disabled:opacity-60"
                        >
                          {isWorking && workingStatus === nextStatus ? (
                            <LoaderCircle size={18} className="animate-spin" />
                          ) : (
                            <PackageCheck size={18} />
                          )}
                          {isWorking && workingStatus === nextStatus
                            ? t("driverUpdating")
                            : actionLabels[nextStatus]}
                        </button>
                      </form>
                    )}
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
      <p className="flex items-center gap-2 text-xs text-text-tertiary">
        {icon}
        {label}
      </p>
      <p className="mt-2 text-sm font-semibold leading-6 text-text">{value}</p>
    </div>
  );
}

type MessageProps = {
  type: "error" | "success";
  children: ReactNode;
};

// Display an error or success message
function Message({ type, children }: MessageProps) {
  return (
    <div
      className={`mb-6 flex items-start gap-3 rounded-xl border p-4 text-sm font-medium ${
        type === "error"
          ? "border-red-200 bg-red-50 text-red-700"
          : "border-green-200 bg-green-50 text-green-700"
      }`}
    >
      {children}
    </div>
  );
}
