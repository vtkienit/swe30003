import { useEffect, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  CircleDollarSign,
  Clock3,
  LoaderCircle,
  MapPin,
  MapPinned,
  PackageOpen,
  RefreshCw,
  Ruler,
  Send,
  Trash2,
  Truck,
  UserRound,
  Weight,
} from "lucide-react";
import { Helmet } from "react-helmet-async";
import { Link, Navigate, useLocation } from "react-router-dom";
import {
  getStaffShipmentOrders,
  priceShipmentOrder,
  updateShipmentOrderStatus,
  type ShipmentOrder,
} from "../api/shipmentOrderApi";
import Popup from "../components/Popup";
import { useLanguage } from "../contexts/LanguageContext";
import MainLayout from "../layouts/MainLayout";

type PricingForm = {
  distanceKm: string;
  estimatedAmount: string;
  expectedDeliveryAt: string;
};

const inputClass =
  "mt-2 w-full rounded-xl border border-border bg-bg px-3 py-2.5 text-sm text-text outline-none focus:border-primary focus:ring-2 focus:ring-blue-500/10";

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

// Find the earliest delivery time allowed by the form
function minimumDeliveryTime(pickupAt: string) {
  const date = new Date(new Date(pickupAt).getTime() + 60_000);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
}

// Calculate the default price from distance and price per kilometre
function suggestedAmount(distanceKm: string, pricePerKm: number) {
  if (!distanceKm.trim()) return "";

  const distance = Number(distanceKm);
  if (!Number.isFinite(distance)) return "";

  return String(Math.round((distance * pricePerKm + Number.EPSILON) * 100) / 100);
}

// Display and manage orders from the staff branch
export default function StaffOrders() {
  const { lang, t } = useLanguage();
  const location = useLocation();
  const token = localStorage.getItem("token");
  const isStaff = currentRole() === "STAFF";
  const [orders, setOrders] = useState<ShipmentOrder[]>([]);
  const [requestKey, setRequestKey] = useState(0);
  const [filter, setFilter] = useState("PENDING_PRICE");
  const [pricingId, setPricingId] = useState<number | null>(null);
  const [pricing, setPricing] = useState<PricingForm>({
    distanceKm: "",
    estimatedAmount: "",
    expectedDeliveryAt: "",
  });
  const [workingId, setWorkingId] = useState<number | null>(null);
  const [rejectingOrder, setRejectingOrder] =
    useState<ShipmentOrder | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [loading, setLoading] = useState(Boolean(token && isStaff));
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Load orders from the current staff branch
  useEffect(() => {
    if (!token || !isStaff) return;

    // Allow the branch order request to stop when filters change
    const controller = new AbortController();

    // Request branch orders and store the returned list
    getStaffShipmentOrders(token, filter, controller.signal)
      .then(setOrders)
      .catch((requestError: unknown) => {
        // Ignore cancellation and display other API errors
        if (
          !(requestError instanceof DOMException &&
            requestError.name === "AbortError")
        ) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : t("staffOrdersError"),
          );
        }
      })
      .finally(() => {
        // Stop loading only after an active request completes
        if (!controller.signal.aborted) setLoading(false);
      });

    // Cancel the old request before loading another filter
    return () => controller.abort();
  }, [filter, isStaff, requestKey, t, token]);

  // Redirect users without staff access
  if (!token) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  if (!isStaff) {
    return (
      <MainLayout>
        <div className="mx-auto min-h-[520px] max-w-2xl px-4 py-24 text-center">
          <AlertCircle size={38} className="mx-auto text-red-600" />
          <h1 className="mt-5 text-2xl font-semibold text-text">
            {t("staffOnly")}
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

  const locale = lang === "vi" ? "vi-VN" : "en-US";
  // Format a backend date for the selected language
  const formatDate = (value: string | null) =>
    value
      ? new Intl.DateTimeFormat(locale, {
          dateStyle: "medium",
          timeStyle: "short",
        }).format(new Date(value))
      : "—";
  // Format a number for the selected language
  const formatNumber = (value: number) =>
    new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(value);
  const statusLabels: Record<string, string> = {
    PENDING_PRICE: t("statusPendingPrice"),
    PRICE_READY: t("statusPriceReady"),
    CONFIRMED: t("statusConfirmed"),
    REJECTED: t("statusRejected"),
  };
  const filters = [
    ["PENDING_PRICE", t("statusPendingPrice")],
    ["PRICE_READY", t("statusPriceReady")],
    ["CONFIRMED", t("statusConfirmed")],
    ["REJECTED", t("statusRejected")],
    ["ALL", t("myOrdersAll")],
  ];

  // Reload branch orders from the backend
  const reload = () => {
    setLoading(true);
    setError("");
    setNotice("");
    setPricingId(null);
    setRequestKey((value) => value + 1);
  };

  // Change the visible order status
  const changeFilter = (status: string) => {
    if (status === filter) return;

    setFilter(status);
    setLoading(true);
    setError("");
    setNotice("");
    setPricingId(null);
  };

  // Send the editable suggested price to the customer
  const sendPricing = async (event: React.FormEvent<HTMLFormElement>, order: ShipmentOrder) => {
    event.preventDefault();
    setWorkingId(order.id);
    setError("");
    setNotice("");

    try {
      const expectedDeliveryAt =
        pricing.expectedDeliveryAt.length === 16
          ? `${pricing.expectedDeliveryAt}:00`
          : pricing.expectedDeliveryAt;

      // Submit distance, editable price and delivery time to the backend
      const updated = await priceShipmentOrder(
        order.id,
        Number(pricing.distanceKm),
        Number(pricing.estimatedAmount),
        expectedDeliveryAt,
        token,
      );

      // Remove or replace the order based on the current filter
      setOrders((current) =>
        filter === "PENDING_PRICE"
          ? current.filter((item) => item.id !== order.id)
          : current.map((item) => (item.id === updated.id ? updated : item)),
      );
      setPricingId(null);
      setPricing({
        distanceKm: "",
        estimatedAmount: "",
        expectedDeliveryAt: "",
      });
      setNotice(t("staffPriceSent"));
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : t("staffOrdersError"),
      );
    } finally {
      setWorkingId(null);
    }
  };

  // Reject an order with a staff reason
  const rejectOrder = async () => {
    if (!rejectingOrder || !rejectionReason.trim()) return;

    setWorkingId(rejectingOrder.id);
    setError("");
    setNotice("");
    try {
      // Send the rejection status and staff reason to the backend
      const updated = await updateShipmentOrderStatus(
        rejectingOrder.id,
        "REJECTED",
        token,
        rejectionReason.trim(),
      );

      // Remove or replace the rejected order in the current view
      setOrders((current) =>
        filter === "PENDING_PRICE"
          ? current.filter((item) => item.id !== rejectingOrder.id)
          : current.map((item) => (item.id === updated.id ? updated : item)),
      );
      setRejectingOrder(null);
      setRejectionReason("");
      setNotice(t("staffOrderRejected"));
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : t("staffOrdersError"),
      );
    } finally {
      setWorkingId(null);
    }
  };

  return (
    <MainLayout>
      <Helmet>
        <title>{t("staffOrdersPageTitle")} | SmartFM</title>
        <meta name="description" content={t("staffOrdersDesc")} />
      </Helmet>

      <section className="bg-[#07162d] py-14 text-white">
        <div className="mx-auto max-w-7xl px-4 lg:px-8">
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-blue-300">
            {t("staffOrdersEyebrow")}
          </p>
          <h1 className="mt-3 text-4xl font-semibold sm:text-5xl">
            {t("staffOrdersTitle")}
          </h1>
          <p className="mt-4 max-w-2xl text-lg leading-8 text-slate-300">
            {t("staffOrdersDesc")}
          </p>
        </div>
      </section>

      <section className="min-h-[560px] bg-bg-subtle py-12">
        <div className="mx-auto max-w-7xl px-4 lg:px-8">
          <div className="flex flex-wrap items-center gap-2">
            {filters.map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => changeFilter(value)}
                aria-pressed={filter === value}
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
                {orders.length} {t("myOrdersCount")}
              </span>
            )}
          </div>

          {loading && (
            <div className="mt-10 flex items-center justify-center gap-3 rounded-2xl border border-border bg-bg p-14 text-text-secondary">
              <LoaderCircle size={22} className="animate-spin" />
              {t("staffOrdersLoading")}
            </div>
          )}

          {!loading && orders.length === 0 && (
            <div className="mt-10 rounded-3xl border border-border bg-bg p-12 text-center">
              <PackageOpen size={42} className="mx-auto text-primary" />
              <h2 className="mt-5 text-2xl font-semibold text-text">
                {t("staffOrdersEmpty")}
              </h2>
            </div>
          )}

          {!loading && orders.length > 0 && (
            <div className="mt-8 space-y-5">
              {orders.map((order) => {
                const pending = order.status === "PENDING_PRICE";
                const isWorking = workingId === order.id;

                return (
                  <article
                    key={order.id}
                    className="rounded-3xl border border-border bg-bg p-6 shadow-sm"
                  >
                    <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex items-start gap-4">
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-primary">
                          <Truck size={23} />
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-primary">
                            #{order.id}
                          </p>
                          <h2 className="mt-1 text-xl font-semibold text-text">
                            {order.offeringName}
                          </h2>
                          <p className="mt-1 text-sm text-text-secondary">
                            {order.branchName}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`w-fit rounded-full px-3 py-1.5 text-xs font-bold ${
                          order.status === "PRICE_READY"
                            ? "bg-green-100 text-green-700"
                            : order.status === "CONFIRMED"
                              ? "bg-blue-100 text-blue-700"
                              : order.status === "REJECTED"
                                ? "bg-red-100 text-red-700"
                                : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {statusLabels[order.status] || order.status}
                      </span>
                    </div>

                    <div className="mt-6 rounded-2xl border border-border bg-bg-secondary p-5">
                      <p className="text-sm font-semibold text-text">
                        {t("staffOfferingDetails")}
                      </p>
                      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <OrderDetail
                          icon={<MapPinned size={17} />}
                          label={t("offeringOriginCity")}
                          value={order.offeringOriginCity}
                        />
                        <OrderDetail
                          icon={<MapPinned size={17} />}
                          label={t("offeringDestinationCity")}
                          value={order.offeringDestinationCity}
                        />
                        <OrderDetail
                          icon={<CircleDollarSign size={17} />}
                          label={t("homePricePerKm")}
                          value={formatNumber(order.offeringPricePerKm)}
                        />
                        <OrderDetail
                          icon={<Weight size={17} />}
                          label={t("homeMaxWeight")}
                          value={`${formatNumber(order.offeringMaxWeightKg)} kg`}
                        />
                      </div>
                    </div>

                    <div className="mt-6 grid gap-4 border-y border-border py-5 sm:grid-cols-2 lg:grid-cols-4">
                      <OrderDetail
                        icon={<UserRound size={17} />}
                        label={t("staffCustomer")}
                        value={order.customerName}
                      />
                      <OrderDetail
                        icon={<MapPin size={17} />}
                        label={t("orderPickupAddress")}
                        value={order.pickupAddress}
                      />
                      <OrderDetail
                        icon={<MapPin size={17} />}
                        label={t("orderDeliveryAddress")}
                        value={order.deliveryAddress}
                      />
                      <OrderDetail
                        icon={<CalendarDays size={17} />}
                        label={t("orderPickupTime")}
                        value={formatDate(order.requestedPickupAt)}
                      />
                      <OrderDetail
                        icon={<Weight size={17} />}
                        label={t("orderWeight")}
                        value={`${formatNumber(order.weightKg)} kg`}
                      />
                      {order.distanceKm !== null && (
                        <OrderDetail
                          icon={<Ruler size={17} />}
                          label={t("staffDistance")}
                          value={`${formatNumber(order.distanceKm)} km`}
                        />
                      )}
                      {order.expectedDeliveryAt && (
                        <OrderDetail
                          icon={<Clock3 size={17} />}
                          label={t("staffExpectedDelivery")}
                          value={formatDate(order.expectedDeliveryAt)}
                        />
                      )}
                      {order.estimatedAmount !== null && (
                        <OrderDetail
                          icon={<CircleDollarSign size={17} />}
                          label={t("orderEstimatedAmount")}
                          value={formatNumber(order.estimatedAmount)}
                        />
                      )}
                    </div>

                    {order.rejectionReason && (
                      <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                        <span className="font-semibold">
                          {t("orderRejectionReason")}:
                        </span>{" "}
                        {order.rejectionReason}
                      </div>
                    )}

                    {pricingId === order.id && (
                      <form
                        onSubmit={(event) => sendPricing(event, order)}
                        className="mt-6 grid gap-4 rounded-2xl bg-bg-subtle p-5 sm:grid-cols-2 lg:grid-cols-3"
                      >
                        <label className="text-sm font-semibold text-text">
                          {t("staffDistance")} (km)
                          <input
                            type="number"
                            value={pricing.distanceKm}
                            onChange={(event) => {
                              const distanceKm = event.target.value;
                              setPricing({
                                ...pricing,
                                distanceKm,
                                estimatedAmount: suggestedAmount(
                                  distanceKm,
                                  order.offeringPricePerKm,
                                ),
                              });
                            }}
                            placeholder={t("staffDistancePlaceholder")}
                            min="0.01"
                            step="0.01"
                            required
                            className={inputClass}
                          />
                        </label>
                        <label className="text-sm font-semibold text-text">
                          {t("staffSuggestedPrice")} ($)
                          <input
                            type="number"
                            value={pricing.estimatedAmount}
                            onChange={(event) =>
                              setPricing({
                                ...pricing,
                                estimatedAmount: event.target.value,
                              })
                            }
                            placeholder={t("staffSuggestedPricePlaceholder")}
                            min="0.01"
                            step="0.01"
                            required
                            className={inputClass}
                          />
                          <span className="mt-2 block text-xs font-normal leading-5 text-text-tertiary">
                            {t("staffSuggestedPriceHint")}
                          </span>
                        </label>
                        <label className="text-sm font-semibold text-text">
                          {t("staffExpectedDelivery")}
                          <input
                            type="datetime-local"
                            value={pricing.expectedDeliveryAt}
                            onChange={(event) =>
                              setPricing({
                                ...pricing,
                                expectedDeliveryAt: event.target.value,
                              })
                            }
                            min={minimumDeliveryTime(order.requestedPickupAt)}
                            required
                            className={inputClass}
                          />
                        </label>
                        <div className="flex gap-3 sm:col-span-2 lg:col-span-3">
                          <button
                            type="submit"
                            disabled={isWorking}
                            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
                          >
                            {isWorking ? (
                              <LoaderCircle size={16} className="animate-spin" />
                            ) : (
                              <Send size={16} />
                            )}
                            {isWorking
                              ? t("orderSaving")
                              : t("staffSendPrice")}
                          </button>
                          <button
                            type="button"
                            onClick={() => setPricingId(null)}
                            className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-text"
                          >
                            {t("orderCloseEdit")}
                          </button>
                        </div>
                      </form>
                    )}

                    <div className="mt-5 flex flex-wrap items-center gap-3">
                      <span className="mr-auto text-xs text-text-tertiary">
                        {t("orderPlacedAt")}: {formatDate(order.orderDate)}
                      </span>
                      {order.processedByStaffName && (
                        <span className="text-xs text-text-tertiary">
                          {t("staffProcessedBy")}:{" "}
                          {order.processedByStaffName}
                        </span>
                      )}
                      {pending && pricingId !== order.id && (
                        <button
                          type="button"
                          onClick={() => {
                            setPricingId(order.id);
                            setPricing({
                              distanceKm: "",
                              estimatedAmount: "",
                              expectedDeliveryAt: "",
                            });
                          }}
                          className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white"
                        >
                          <CircleDollarSign size={16} />
                          {t("staffPriceOrder")}
                        </button>
                      )}
                      {pending && (
                        <button
                          type="button"
                          onClick={() => {
                            setRejectingOrder(order);
                            setRejectionReason("");
                          }}
                          disabled={isWorking}
                          className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 disabled:opacity-60"
                        >
                          <Trash2 size={16} />
                          {t("staffReject")}
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <Popup
        open={Boolean(rejectingOrder)}
        title={t("staffRejectTitle")}
        message={t("staffRejectDesc")}
        type="error"
        confirmText={t("staffReject")}
        cancelText={t("orderCloseEdit")}
        loading={workingId === rejectingOrder?.id}
        confirmDisabled={!rejectionReason.trim()}
        onConfirm={rejectOrder}
        onClose={() => {
          if (workingId !== null) return;
          setRejectingOrder(null);
          setRejectionReason("");
        }}
      >
        <label className="text-sm font-semibold text-text">
          {t("orderRejectionReason")}
          <textarea
            value={rejectionReason}
            onChange={(event) => setRejectionReason(event.target.value)}
            placeholder={t("staffRejectReasonPlaceholder")}
            maxLength={300}
            rows={4}
            autoFocus
            className="mt-2 w-full resize-none rounded-xl border border-border bg-bg px-3 py-2.5 text-sm text-text outline-none focus:border-primary focus:ring-2 focus:ring-blue-500/10"
          />
          <span className="mt-1 block text-right text-xs font-normal text-text-tertiary">
            {rejectionReason.length}/300
          </span>
        </label>
      </Popup>

      <Popup
        open={Boolean(error)}
        title={t("popupErrorTitle")}
        message={error}
        type="error"
        confirmText={t("popupClose")}
        onClose={() => setError("")}
      />
      <Popup
        open={Boolean(notice)}
        title={t("popupSuccessTitle")}
        message={notice}
        type="success"
        confirmText={t("popupClose")}
        onClose={() => setNotice("")}
      />
    </MainLayout>
  );
}

type OrderDetailProps = {
  icon: React.ReactNode;
  label: string;
  value: string;
};

// Display one labelled order value
function OrderDetail({ icon, label, value }: OrderDetailProps) {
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
