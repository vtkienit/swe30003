import { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  LoaderCircle,
  MapPin,
  Truck,
  Weight,
} from "lucide-react";
import { Helmet } from "react-helmet-async";
import { Link, Navigate, useLocation, useSearchParams } from "react-router-dom";
import {
  createShipmentOrder,
  type ShipmentOrder,
} from "../api/shipmentOrderApi";
import {
  getShipmentOfferings,
  type ShipmentOffering,
} from "../api/shipmentOfferingApi";
import { useLanguage } from "../contexts/LanguageContext";
import MainLayout from "../layouts/MainLayout";

type FormState = {
  offeringId: string;
  pickupAddress: string;
  requestedPickupAt: string;
  deliveryAddress: string;
  weightKg: string;
};

const inputClass =
  "mt-2 w-full rounded-xl border border-border bg-bg px-4 py-3 text-text outline-none transition placeholder:text-text-tertiary focus:border-primary focus:ring-4 focus:ring-blue-500/10";

// Find the earliest pickup time allowed by the form
function minimumPickupTime() {
  const date = new Date(Date.now() + 60_000);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
}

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

// Display and submit the customer order form
export default function CreateShipmentOrder() {
  const { lang, t } = useLanguage();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const token = localStorage.getItem("token");
  const isCustomer = ["CUSTOMER", "USER"].includes(currentRole() || "");
  const [offerings, setOfferings] = useState<ShipmentOffering[]>([]);
  const [form, setForm] = useState<FormState>({
    offeringId: "",
    pickupAddress: "",
    requestedPickupAt: "",
    deliveryAddress: "",
    weightKg: "",
  });
  const [loading, setLoading] = useState(Boolean(token && isCustomer));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [createdOrder, setCreatedOrder] = useState<ShipmentOrder | null>(null);

  // Load offerings and select the one from the URL
  useEffect(() => {
    if (!token || !isCustomer) {
      return;
    }

    // Allow the offering request to stop when the page is closed
    const controller = new AbortController();

    // Load offerings before preparing the order form
    getShipmentOfferings(controller.signal)
      .then((data) => {
        // Select the offering passed through the page URL when valid
        const requestedId = Number(searchParams.get("offeringId"));
        setOfferings(data);
        if (data.some((offering) => offering.id === requestedId)) {
          setForm((current) => ({
            ...current,
            offeringId: String(requestedId),
          }));
        }
      })
      .catch((requestError: unknown) => {
        // Ignore cancellation and display other loading failures
        if (
          !(requestError instanceof DOMException &&
            requestError.name === "AbortError")
        ) {
          setError(t("orderLoadError"));
        }
      })
      .finally(() => {
        // Stop loading only after an active request completes
        if (!controller.signal.aborted) setLoading(false);
      });

    // Cancel the request when the component is removed
    return () => controller.abort();
  }, [isCustomer, searchParams, t, token]);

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
          <AlertCircle size={36} className="mx-auto text-red-600" />
          <h1 className="mt-5 text-2xl font-semibold text-text">
            {t("orderCustomerOnly")}
          </h1>
          <Link
            to="/offerings"
            className="mt-7 inline-flex items-center gap-2 font-semibold text-primary"
          >
            <ArrowLeft size={17} />
            {t("orderBackOfferings")}
          </Link>
        </div>
      </MainLayout>
    );
  }

  const selected = offerings.find(
    (offering) => offering.id === Number(form.offeringId),
  );
  const number = new Intl.NumberFormat(lang === "vi" ? "vi-VN" : "en-US", {
    maximumFractionDigits: 2,
  });

  // Update the field changed by the customer
  const updateForm = (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
    setError("");
  };

  // Send the completed order form to the backend
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      // Submit the normalized form values to create the order
      const order = await createShipmentOrder(
        {
          offeringId: Number(form.offeringId),
          pickupAddress: form.pickupAddress.trim(),
          requestedPickupAt:
            form.requestedPickupAt.length === 16
              ? `${form.requestedPickupAt}:00`
              : form.requestedPickupAt,
          deliveryAddress: form.deliveryAddress.trim(),
          weightKg: Number(form.weightKg),
        },
        token,
      );
      setCreatedOrder(order);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : t("orderCreateError"),
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (createdOrder) {
    return (
      <MainLayout>
        <Helmet>
          <title>{t("orderSuccessTitle")} | SmartFM</title>
        </Helmet>
        <section className="min-h-[620px] bg-bg-subtle px-4 py-20">
          <div className="mx-auto max-w-xl rounded-3xl border border-border bg-bg p-8 text-center shadow-xl shadow-blue-950/5">
            <CheckCircle2 size={52} className="mx-auto text-green-600" />
            <h1 className="mt-6 text-3xl font-semibold text-text">
              {t("orderSuccessTitle")}
            </h1>
            <p className="mt-3 leading-7 text-text-secondary">
              {t("orderSuccessDesc")}
            </p>
            <div className="mt-7 grid grid-cols-2 gap-3 text-left">
              <div className="rounded-xl bg-bg-subtle p-4">
                <p className="text-xs text-text-tertiary">{t("orderNumber")}</p>
                <p className="mt-1 font-semibold text-text">
                  #{createdOrder.id}
                </p>
              </div>
              <div className="rounded-xl bg-bg-subtle p-4">
                <p className="text-xs text-text-tertiary">{t("orderStatus")}</p>
                <p className="mt-1 font-semibold text-primary">
                  {t("orderPendingPrice")}
                </p>
              </div>
            </div>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => setCreatedOrder(null)}
                className="flex-1 rounded-xl bg-primary px-5 py-3 font-semibold text-white"
              >
                {t("orderCreateAnother")}
              </button>
              <Link
                to="/orders"
                className="flex-1 rounded-xl border border-border px-5 py-3 font-semibold text-text"
              >
                {t("headerMyOrders")}
              </Link>
            </div>
          </div>
        </section>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <Helmet>
        <title>{t("createOrderPageTitle")} | SmartFM</title>
        <meta name="description" content={t("createOrderDesc")} />
      </Helmet>

      <section className="bg-[#07162d] py-14 text-white">
        <div className="mx-auto max-w-7xl px-4 lg:px-8">
          <Link
            to="/offerings"
            className="inline-flex items-center gap-2 text-sm font-semibold text-blue-300"
          >
            <ArrowLeft size={17} />
            {t("orderBackOfferings")}
          </Link>
          <p className="mt-7 text-sm font-bold uppercase tracking-[0.16em] text-blue-300">
            {t("createOrderEyebrow")}
          </p>
          <h1 className="mt-3 text-4xl font-semibold sm:text-5xl">
            {t("createOrderTitle")}
          </h1>
          <p className="mt-4 max-w-2xl text-lg leading-8 text-slate-300">
            {t("createOrderDesc")}
          </p>
        </div>
      </section>

      <section className="bg-bg-subtle py-14">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 lg:grid-cols-[1fr_360px] lg:px-8">
          <form
            onSubmit={submit}
            className="rounded-3xl border border-border bg-bg p-6 shadow-sm sm:p-8"
          >
            {error && (
              <div className="mb-6 flex gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
                <AlertCircle size={18} className="shrink-0" />
                {error}
              </div>
            )}

            <div className="grid gap-6 sm:grid-cols-2">
              <label className="sm:col-span-2 text-sm font-semibold text-text">
                {t("orderOffering")}
                <select
                  name="offeringId"
                  value={form.offeringId}
                  onChange={updateForm}
                  required
                  disabled={loading}
                  className={inputClass}
                >
                  <option value="">
                    {loading
                      ? t("homeOfferingsLoading")
                      : t("orderSelectOffering")}
                  </option>
                  {offerings.map((offering) => (
                    <option key={offering.id} value={offering.id}>
                      {offering.name} · {offering.originCity} →{" "}
                      {offering.destinationCity}
                    </option>
                  ))}
                </select>
              </label>

              <label className="sm:col-span-2 text-sm font-semibold text-text">
                {t("orderPickupAddress")}
                <input
                  name="pickupAddress"
                  value={form.pickupAddress}
                  onChange={updateForm}
                  placeholder={t("orderPickupPlaceholder")}
                  maxLength={200}
                  required
                  className={inputClass}
                />
              </label>

              <label className="text-sm font-semibold text-text">
                {t("orderPickupTime")}
                <input
                  name="requestedPickupAt"
                  type="datetime-local"
                  value={form.requestedPickupAt}
                  onChange={updateForm}
                  min={minimumPickupTime()}
                  required
                  className={inputClass}
                />
              </label>

              <label className="text-sm font-semibold text-text">
                {t("orderWeight")} (kg)
                <input
                  name="weightKg"
                  type="number"
                  value={form.weightKg}
                  onChange={updateForm}
                  placeholder={t("orderWeightPlaceholder")}
                  min="0.01"
                  step="0.01"
                  required
                  className={inputClass}
                />
              </label>

              <label className="sm:col-span-2 text-sm font-semibold text-text">
                {t("orderDeliveryAddress")}
                <input
                  name="deliveryAddress"
                  value={form.deliveryAddress}
                  onChange={updateForm}
                  placeholder={t("orderDeliveryPlaceholder")}
                  maxLength={200}
                  required
                  className={inputClass}
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={loading || submitting}
              className="mt-8 flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3.5 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <LoaderCircle size={19} className="animate-spin" />
              ) : (
                <ArrowRight size={19} />
              )}
              {submitting ? t("orderSubmitting") : t("orderSubmit")}
            </button>
          </form>

          <aside className="h-fit rounded-3xl border border-border bg-bg p-6 lg:sticky lg:top-24">
            <h2 className="font-semibold text-text">{t("orderSummary")}</h2>
            {selected ? (
              <>
                <div className="mt-5 flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-primary">
                    <Truck size={21} />
                  </span>
                  <div>
                    <p className="font-semibold text-text">{selected.name}</p>
                    <p className="text-sm text-text-secondary">
                      {selected.branchName}
                    </p>
                  </div>
                </div>
                <div className="mt-5 space-y-4 border-t border-border pt-5 text-sm">
                  <p className="flex gap-3 text-text-secondary">
                    <MapPin size={18} className="shrink-0 text-primary" />
                    <span>
                      {selected.originCity} → {selected.destinationCity}
                    </span>
                  </p>
                  <p className="flex gap-3 text-text-secondary">
                    <Weight size={18} className="shrink-0 text-primary" />
                    <span>
                      {t("homeMaxWeight")}:{" "}
                      {number.format(selected.maxWeightKg)} kg
                    </span>
                  </p>
                </div>
              </>
            ) : (
              <p className="mt-4 text-sm leading-6 text-text-secondary">
                {t("orderSelectOffering")}
              </p>
            )}
          </aside>
        </div>
      </section>
    </MainLayout>
  );
}
