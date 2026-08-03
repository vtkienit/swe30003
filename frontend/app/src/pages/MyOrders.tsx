import { useEffect, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  Check,
  Clock3,
  Edit3,
  LoaderCircle,
  MapPin,
  PackageOpen,
  Plus,
  ReceiptText,
  RefreshCw,
  Trash2,
  Truck,
  Weight,
} from "lucide-react";
import { Helmet } from "react-helmet-async";
import { Link, Navigate, useLocation } from "react-router-dom";
import {
  getMyShipmentOrders,
  updateShipmentOrder,
  updateShipmentOrderStatus,
  type ShipmentOrder,
  type ShipmentOrderInput,
} from "../api/shipmentOrderApi";
import Popup from "../components/Popup";
import { useLanguage } from "../contexts/LanguageContext";
import MainLayout from "../layouts/MainLayout";

type EditForm = {
  pickupAddress: string;
  requestedPickupAt: string;
  deliveryAddress: string;
  weightKg: string;
};

type PendingOrderAction = {
  order: ShipmentOrder;
  status: "CONFIRMED" | "CANCELLED";
};

const inputClass =
  "w-full rounded-xl border border-border bg-bg px-3 py-2.5 text-sm text-text outline-none focus:border-primary focus:ring-2 focus:ring-blue-500/10";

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

// Display and manage orders owned by the customer
export default function MyOrders() {
  const { lang, t } = useLanguage();
  const location = useLocation();
  const token = localStorage.getItem("token");
  const isCustomer = ["CUSTOMER", "USER"].includes(currentRole() || "");
  const [orders, setOrders] = useState<ShipmentOrder[]>([]);
  const [requestKey, setRequestKey] = useState(0);
  const [filter, setFilter] = useState("ALL");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<EditForm | null>(null);
  const [workingId, setWorkingId] = useState<number | null>(null);
  const [pendingAction, setPendingAction] =
    useState<PendingOrderAction | null>(null);
  const [loading, setLoading] = useState(Boolean(token && isCustomer));
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Load orders owned by the current customer
  useEffect(() => {
    if (!token || !isCustomer) return;

    // Allow the order request to stop when the page is closed
    const controller = new AbortController();

    // Request customer orders and store the returned list
    getMyShipmentOrders(token, controller.signal)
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
              : t("myOrdersError"),
          );
        }
      })
      .finally(() => {
        // Stop loading only after an active request completes
        if (!controller.signal.aborted) setLoading(false);
      });

    // Cancel the old request before reloading orders
    return () => controller.abort();
  }, [isCustomer, requestKey, t, token]);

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
            {t("orderCustomerOnly")}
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
    CANCELLED: t("statusCancelled"),
  };
  const filters = [
    ["ALL", t("myOrdersAll")],
    ["PENDING_PRICE", t("statusPendingPrice")],
    ["PRICE_READY", t("statusPriceReady")],
    ["CONFIRMED", t("statusConfirmed")],
    ["REJECTED", t("statusRejected")],
    ["CANCELLED", t("statusCancelled")],
  ];
  const visibleOrders =
    filter === "ALL"
      ? orders
      : orders.filter((order) => order.status === filter);

  // Reload customer orders from the backend
  const reload = () => {
    setLoading(true);
    setError("");
    setNotice("");
    setEditingId(null);
    setEditForm(null);
    setPendingAction(null);
    setRequestKey((value) => value + 1);
  };

  // Copy the selected order into the edit form
  const startEditing = (order: ShipmentOrder) => {
    setEditingId(order.id);
    setEditForm({
      pickupAddress: order.pickupAddress,
      requestedPickupAt: order.requestedPickupAt.slice(0, 16),
      deliveryAddress: order.deliveryAddress,
      weightKg: String(order.weightKg),
    });
    setError("");
    setNotice("");
  };

  // Save customer changes before the order is priced
  const saveEdit = async (event: React.FormEvent<HTMLFormElement>, order: ShipmentOrder) => {
    event.preventDefault();
    if (!editForm) return;

    setWorkingId(order.id);
    setError("");
    try {
      const input: ShipmentOrderInput = {
        offeringId: order.offeringId,
        pickupAddress: editForm.pickupAddress.trim(),
        requestedPickupAt:
          editForm.requestedPickupAt.length === 16
            ? `${editForm.requestedPickupAt}:00`
            : editForm.requestedPickupAt,
        deliveryAddress: editForm.deliveryAddress.trim(),
        weightKg: Number(editForm.weightKg),
      };

      // Send the normalized edit form to the backend
      const updated = await updateShipmentOrder(order.id, input, token);

      // Replace only the order returned by the update request
      setOrders((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
      setEditingId(null);
      setEditForm(null);
      setNotice(t("orderUpdatedNotice"));
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : t("myOrdersError"),
      );
    } finally {
      setWorkingId(null);
    }
  };

  // Confirm or cancel the selected order
  const changeStatus = async () => {
    if (!pendingAction) return;
    const { order, status } = pendingAction;
    setPendingAction(null);

    setWorkingId(order.id);
    setError("");
    setNotice("");
    try {
      // Send the selected customer decision to the backend
      const updated = await updateShipmentOrderStatus(order.id, status, token);

      // Keep the updated order visible with its new status
      if (status === "CANCELLED") {
        setOrders((current) =>
          current.map((item) => (item.id === updated.id ? updated : item)),
        );
        setNotice(t("orderCancelledNotice"));
      } else {
        setOrders((current) =>
          current.map((item) => (item.id === updated.id ? updated : item)),
        );
        setNotice(t("orderConfirmedNotice"));
      }
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : t("myOrdersError"),
      );
    } finally {
      setWorkingId(null);
    }
  };

  return (
    <MainLayout>
      <Helmet>
        <title>{t("myOrdersPageTitle")} | SmartFM</title>
        <meta name="description" content={t("myOrdersDesc")} />
      </Helmet>

      <section className="bg-[#07162d] py-14 text-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-7 px-4 sm:flex-row sm:items-end sm:justify-between lg:px-8">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-blue-300">
              {t("myOrdersEyebrow")}
            </p>
            <h1 className="mt-3 text-4xl font-semibold sm:text-5xl">
              {t("myOrdersTitle")}
            </h1>
            <p className="mt-4 max-w-2xl text-lg leading-8 text-slate-300">
              {t("myOrdersDesc")}
            </p>
          </div>
          <Link
            to="/offerings"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-semibold hover:bg-blue-500"
          >
            <Plus size={18} />
            {t("orderCreateAnother")}
          </Link>
        </div>
      </section>

      <section className="min-h-[560px] bg-bg-subtle py-12">
        <div className="mx-auto max-w-7xl px-4 lg:px-8">
          <div className="flex flex-wrap items-center gap-2">
            {filters.map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setFilter(value)}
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
                {visibleOrders.length} {t("myOrdersCount")}
              </span>
            )}
          </div>

          {error && (
            <div className="mt-6 flex gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
              <AlertCircle size={18} className="shrink-0" />
              {error}
            </div>
          )}
          {notice && (
            <div className="mt-6 flex gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-medium text-green-700">
              <Check size={18} className="shrink-0" />
              {notice}
            </div>
          )}

          {loading && (
            <div className="mt-10 flex items-center justify-center gap-3 rounded-2xl border border-border bg-bg p-14 text-text-secondary">
              <LoaderCircle size={22} className="animate-spin" />
              {t("myOrdersLoading")}
            </div>
          )}

          {!loading && visibleOrders.length === 0 && (
            <div className="mt-10 rounded-3xl border border-border bg-bg p-12 text-center">
              <PackageOpen size={42} className="mx-auto text-primary" />
              <h2 className="mt-5 text-2xl font-semibold text-text">
                {orders.length === 0
                  ? t("myOrdersEmptyTitle")
                  : t("myOrdersNoResults")}
              </h2>
              {orders.length === 0 && (
                <>
                  <p className="mx-auto mt-3 max-w-lg text-text-secondary">
                    {t("myOrdersEmptyDesc")}
                  </p>
                  <Link
                    to="/offerings"
                    className="mt-6 inline-flex rounded-xl bg-primary px-5 py-3 font-semibold text-white"
                  >
                    {t("homeViewAllOfferings")}
                  </Link>
                </>
              )}
            </div>
          )}

          {!loading && visibleOrders.length > 0 && (
            <div className="mt-8 space-y-5">
              {visibleOrders.map((order) => {
                const isWorking = workingId === order.id;
                const canEdit = order.status === "PENDING_PRICE";
                const canDecide = order.status === "PRICE_READY";
                const canTrack = order.status === "CONFIRMED";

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
                              : order.status === "CANCELLED"
                                ? "bg-slate-100 text-slate-600"
                              : order.status === "REJECTED"
                                ? "bg-red-100 text-red-700"
                                : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {statusLabels[order.status] || order.status}
                      </span>
                    </div>

                    <div className="mt-6 grid gap-4 border-y border-border py-5 sm:grid-cols-2 lg:grid-cols-4">
                      <OrderInfo
                        icon={<MapPin size={17} />}
                        label={t("orderPickupAddress")}
                        value={order.pickupAddress}
                      />
                      <OrderInfo
                        icon={<MapPin size={17} />}
                        label={t("orderDeliveryAddress")}
                        value={order.deliveryAddress}
                      />
                      <OrderInfo
                        icon={<CalendarDays size={17} />}
                        label={t("orderPickupTime")}
                        value={formatDate(order.requestedPickupAt)}
                      />
                      <OrderInfo
                        icon={<Weight size={17} />}
                        label={t("orderWeight")}
                        value={`${formatNumber(order.weightKg)} kg`}
                      />
                      {order.expectedDeliveryAt && (
                        <OrderInfo
                          icon={<Clock3 size={17} />}
                          label={t("orderExpectedDelivery")}
                          value={formatDate(order.expectedDeliveryAt)}
                        />
                      )}
                      {order.estimatedAmount !== null && (
                        <OrderInfo
                          icon={<Check size={17} />}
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

                    {editingId === order.id && editForm && (
                      <form
                        onSubmit={(event) => saveEdit(event, order)}
                        className="mt-6 grid gap-4 rounded-2xl bg-bg-subtle p-5 sm:grid-cols-2"
                      >
                        <label className="sm:col-span-2 text-sm font-semibold text-text">
                          {t("orderPickupAddress")}
                          <input
                            value={editForm.pickupAddress}
                            onChange={(event) =>
                              setEditForm({
                                ...editForm,
                                pickupAddress: event.target.value,
                              })
                            }
                            maxLength={200}
                            required
                            className={`mt-2 ${inputClass}`}
                          />
                        </label>
                        <label className="text-sm font-semibold text-text">
                          {t("orderPickupTime")}
                          <input
                            type="datetime-local"
                            value={editForm.requestedPickupAt}
                            onChange={(event) =>
                              setEditForm({
                                ...editForm,
                                requestedPickupAt: event.target.value,
                              })
                            }
                            required
                            className={`mt-2 ${inputClass}`}
                          />
                        </label>
                        <label className="text-sm font-semibold text-text">
                          {t("orderWeight")} (kg)
                          <input
                            type="number"
                            value={editForm.weightKg}
                            onChange={(event) =>
                              setEditForm({
                                ...editForm,
                                weightKg: event.target.value,
                              })
                            }
                            min="0.01"
                            step="0.01"
                            required
                            className={`mt-2 ${inputClass}`}
                          />
                        </label>
                        <label className="sm:col-span-2 text-sm font-semibold text-text">
                          {t("orderDeliveryAddress")}
                          <input
                            value={editForm.deliveryAddress}
                            onChange={(event) =>
                              setEditForm({
                                ...editForm,
                                deliveryAddress: event.target.value,
                              })
                            }
                            maxLength={200}
                            required
                            className={`mt-2 ${inputClass}`}
                          />
                        </label>
                        <div className="flex gap-3 sm:col-span-2">
                          <button
                            type="submit"
                            disabled={isWorking}
                            className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
                          >
                            {isWorking ? t("orderSaving") : t("orderSave")}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(null);
                              setEditForm(null);
                            }}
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
                      {canEdit && editingId !== order.id && (
                        <button
                          type="button"
                          onClick={() => startEditing(order)}
                          className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-text hover:border-primary"
                        >
                          <Edit3 size={16} />
                          {t("orderEdit")}
                        </button>
                      )}
                      {(canEdit || canDecide) && (
                        <button
                          type="button"
                          onClick={() =>
                            setPendingAction({
                              order,
                              status: "CANCELLED",
                            })
                          }
                          disabled={isWorking}
                          className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 disabled:opacity-60"
                        >
                          <Trash2 size={16} />
                          {t("orderCancel")}
                        </button>
                      )}
                      {canDecide && (
                        <button
                          type="button"
                          onClick={() =>
                            setPendingAction({
                              order,
                              status: "CONFIRMED",
                            })
                          }
                          disabled={isWorking}
                          className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
                        >
                          {isWorking ? (
                            <LoaderCircle size={16} className="animate-spin" />
                          ) : (
                            <Check size={16} />
                          )}
                          {t("orderConfirm")}
                        </button>
                      )}
                      {canTrack && (
                        <>
                          <Link
                            to="/invoices"
                            className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-text hover:border-primary"
                          >
                            <ReceiptText size={16} />
                            {t("orderViewInvoice")}
                          </Link>
                          <Link
                            to="/shipments"
                            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white"
                          >
                            <Truck size={16} />
                            {t("orderTrackShipment")}
                          </Link>
                        </>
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
        open={Boolean(pendingAction)}
        title={
          pendingAction?.status === "CANCELLED"
            ? t("orderCancel")
            : t("orderConfirm")
        }
        message={
          pendingAction?.status === "CANCELLED"
            ? t("orderCancelQuestion")
            : t("orderConfirmQuestion")
        }
        type={pendingAction?.status === "CANCELLED" ? "error" : "confirm"}
        confirmText={
          pendingAction?.status === "CANCELLED"
            ? t("orderCancel")
            : t("orderConfirm")
        }
        cancelText={t("orderCloseEdit")}
        onConfirm={changeStatus}
        onClose={() => setPendingAction(null)}
      />
    </MainLayout>
  );
}

type OrderInfoProps = {
  icon: React.ReactNode;
  label: string;
  value: string;
};

// Display one labelled order value
function OrderInfo({ icon, label, value }: OrderInfoProps) {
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
