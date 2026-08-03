import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  AlertCircle,
  Banknote,
  Check,
  CreditCard,
  FileText,
  LoaderCircle,
  PackageOpen,
  ReceiptText,
  RefreshCw,
} from "lucide-react";
import { Helmet } from "react-helmet-async";
import { Link, Navigate, useLocation } from "react-router-dom";
import {
  getMyInvoices,
  payInvoice,
  type Invoice,
} from "../api/invoiceApi";
import Popup from "../components/Popup";
import { useLanguage } from "../contexts/LanguageContext";
import MainLayout from "../layouts/MainLayout";

type InvoiceFilter = "ALL" | "PENDING" | "PAID";
type PaymentMethod = "CASH" | "CARD";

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

// Display customer invoices and payment controls
export default function Invoices() {
  const { lang, t } = useLanguage();
  const location = useLocation();
  const token = localStorage.getItem("token");
  const isCustomer = ["CUSTOMER", "USER"].includes(currentRole() || "");
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [requestKey, setRequestKey] = useState(0);
  const [filter, setFilter] = useState<InvoiceFilter>("ALL");
  const [methods, setMethods] = useState<Record<number, PaymentMethod>>({});
  const [workingId, setWorkingId] = useState<number | null>(null);
  const [invoiceToPay, setInvoiceToPay] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(Boolean(token && isCustomer));
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Load invoices owned by the current customer
  useEffect(() => {
    if (!token || !isCustomer) return;

    // Allow the request to stop when the page is closed
    const controller = new AbortController();

    // Request all invoices owned by the signed-in customer
    getMyInvoices(token, controller.signal)
      .then((data) => {
        // Store invoices and restore their last payment methods
        setInvoices(data);
        setMethods(
          Object.fromEntries(
            data.map((invoice) => [
              invoice.id,
              invoice.paymentMethod || "CARD",
            ]),
          ),
        );
      })
      .catch((requestError: unknown) => {
        // Ignore cancelled requests and display real API errors
        if (
          !(requestError instanceof DOMException &&
            requestError.name === "AbortError")
        ) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : t("invoicesError"),
          );
        }
      })
      .finally(() => {
        // Stop loading only when the request was not cancelled
        if (!controller.signal.aborted) setLoading(false);
      });

    // Cancel the old request before the effect runs again
    return () => controller.abort();
  }, [isCustomer, requestKey, t, token]);

  // Show invoices that match the selected status
  const visibleInvoices = useMemo(
    () =>
      filter === "ALL"
        ? invoices
        : invoices.filter((invoice) => invoice.status === filter),
    [filter, invoices],
  );
  const pendingCount = invoices.filter(
    (invoice) => invoice.status === "PENDING",
  ).length;
  const paidCount = invoices.length - pendingCount;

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
            {t("invoicesOnly")}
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
  const number = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  // Format a backend date for the selected language
  const formatDate = (value: string | null) =>
    value
      ? new Intl.DateTimeFormat(locale, {
          dateStyle: "medium",
          timeStyle: "short",
        }).format(new Date(value))
      : "—";

  // Reload invoices from the backend
  const reload = () => {
    setLoading(true);
    setError("");
    setNotice("");
    setInvoiceToPay(null);
    setRequestKey((value) => value + 1);
  };

  // Submit the selected simulated payment method
  const submitPayment = async () => {
    if (!invoiceToPay) return;
    const invoice = invoiceToPay;
    const paymentMethod = methods[invoice.id] || "CARD";
    setInvoiceToPay(null);

    setWorkingId(invoice.id);
    setError("");
    setNotice("");

    try {
      // Send the selected payment method to the backend
      const updated = await payInvoice(
        invoice.id,
        paymentMethod,
        token,
      );

      // Replace only the invoice returned by the payment request
      setInvoices((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
      setNotice(t("invoicePaymentSuccess"));
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : t("invoicePaymentError"),
      );
    } finally {
      setWorkingId(null);
    }
  };

  return (
    <MainLayout>
      <Helmet>
        <title>{t("invoicesPageTitle")} | SmartFM</title>
        <meta name="description" content={t("invoicesDesc")} />
      </Helmet>

      <section className="bg-[#07162d] py-14 text-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 sm:flex-row sm:items-end sm:justify-between lg:px-8">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-blue-300">
              {t("invoicesEyebrow")}
            </p>
            <h1 className="mt-3 text-4xl font-semibold sm:text-5xl">
              {t("invoicesTitle")}
            </h1>
            <p className="mt-4 max-w-2xl text-lg leading-8 text-slate-300">
              {t("invoicesDesc")}
            </p>
          </div>
          {!loading && (
            <div className="grid shrink-0 grid-cols-2 gap-3">
              <Summary value={pendingCount} label={t("invoicesPending")} />
              <Summary value={paidCount} label={t("invoicesPaid")} />
            </div>
          )}
        </div>
      </section>

      <section className="min-h-[580px] bg-bg-subtle py-12">
        <div className="mx-auto max-w-7xl px-4 lg:px-8">
          <div className="mb-8 flex flex-wrap items-center gap-2">
            {(
              [
                ["ALL", t("myOrdersAll")],
                ["PENDING", t("invoicesPending")],
                ["PAID", t("invoicesPaid")],
              ] as [InvoiceFilter, string][]
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setFilter(value)}
                className={`rounded-full px-4 py-2 text-sm font-semibold ${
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
                {visibleInvoices.length} {t("invoicesCount")}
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
              {t("invoicesLoading")}
            </div>
          )}

          {!loading && visibleInvoices.length === 0 && (
            <div className="rounded-3xl border border-border bg-bg p-12 text-center">
              <PackageOpen size={44} className="mx-auto text-primary" />
              <h2 className="mt-5 text-2xl font-semibold text-text">
                {invoices.length === 0
                  ? t("invoicesEmptyTitle")
                  : t("invoicesNoResults")}
              </h2>
              {invoices.length === 0 && (
                <>
                  <p className="mx-auto mt-3 max-w-xl text-text-secondary">
                    {t("invoicesEmptyDesc")}
                  </p>
                  <Link
                    to="/orders"
                    className="mt-6 inline-flex rounded-xl bg-primary px-5 py-3 font-semibold text-white"
                  >
                    {t("headerMyOrders")}
                  </Link>
                </>
              )}
            </div>
          )}

          {!loading && visibleInvoices.length > 0 && (
            <div className="space-y-6">
              {visibleInvoices.map((invoice) => {
                // Prepare status-specific controls for this invoice
                const isPaid = invoice.status === "PAID";
                const isWorking = workingId === invoice.id;
                const method = methods[invoice.id] || "CARD";

                return (
                  <article
                    key={invoice.id}
                    className="overflow-hidden rounded-3xl border border-border bg-bg shadow-sm"
                  >
                    <div className="flex flex-col gap-5 p-6 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex items-start gap-4">
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-primary">
                          <ReceiptText size={23} />
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-primary">
                            {t("invoiceNumber")} #{invoice.id}
                          </p>
                          <h2 className="mt-1 text-xl font-semibold text-text">
                            Order #{invoice.orderId}
                          </h2>
                          <p className="mt-1 text-sm text-text-secondary">
                            {t("invoiceIssuedAt")}:{" "}
                            {formatDate(invoice.issuedAt)}
                          </p>
                        </div>
                      </div>
                      <div className="sm:text-right">
                        <span
                          className={`inline-flex rounded-full px-3 py-1.5 text-xs font-bold ${
                            isPaid
                              ? "bg-green-100 text-green-700"
                              : "bg-amber-100 text-amber-700"
                          }`}
                        >
                          {isPaid
                            ? t("invoiceStatusPaid")
                            : t("invoiceStatusPending")}
                        </span>
                        <p className="mt-3 text-3xl font-semibold text-text">
                          {number.format(invoice.totalAmount)}
                        </p>
                        <p className="text-xs text-text-tertiary">
                          {t("invoiceTotalAmount")}
                        </p>
                      </div>
                    </div>

                    {isPaid ? (
                      <div className="grid gap-4 border-t border-border bg-bg-subtle p-6 sm:grid-cols-3">
                        <Detail
                          icon={<Check size={17} />}
                          label={t("invoicePaymentStatus")}
                          value={t("invoicePaymentSuccessful")}
                        />
                        <Detail
                          icon={
                            invoice.paymentMethod === "CASH" ? (
                              <Banknote size={17} />
                            ) : (
                              <CreditCard size={17} />
                            )
                          }
                          label={t("invoicePaymentMethod")}
                          value={
                            invoice.paymentMethod === "CASH"
                              ? t("invoiceCash")
                              : t("invoiceCard")
                          }
                        />
                        <Detail
                          icon={<FileText size={17} />}
                          label={t("invoicePaymentDate")}
                          value={formatDate(invoice.paymentDate)}
                        />
                      </div>
                    ) : (
                      <div className="border-t border-border bg-bg-subtle p-6">
                        <p className="font-semibold text-text">
                          {t("invoiceChooseMethod")}
                        </p>
                        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                          {(
                            [
                              ["CARD", t("invoiceCard"), CreditCard],
                              ["CASH", t("invoiceCash"), Banknote],
                            ] as const
                          ).map(([value, label, Icon]) => (
                            <button
                              key={value}
                              type="button"
                              onClick={() =>
                                setMethods((current) => ({
                                  ...current,
                                  [invoice.id]: value,
                                }))
                              }
                              className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-semibold ${
                                method === value
                                  ? "border-primary bg-blue-50 text-primary"
                                  : "border-border bg-bg text-text-secondary"
                              }`}
                            >
                              <Icon size={19} />
                              {label}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() => setInvoiceToPay(invoice)}
                            disabled={isWorking}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-60 sm:ml-auto"
                          >
                            {isWorking ? (
                              <LoaderCircle size={18} className="animate-spin" />
                            ) : (
                              <Check size={18} />
                            )}
                            {isWorking
                              ? t("invoicePaying")
                              : t("invoicePayNow")}
                          </button>
                        </div>
                        {invoice.paymentStatus === "FAILED" && (
                          <p className="mt-3 text-sm font-medium text-red-600">
                            {t("invoicePreviousFailed")}
                          </p>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <Popup
        open={Boolean(invoiceToPay)}
        title={t("invoicePayNow")}
        message={`${t("invoicePaymentQuestion")} #${invoiceToPay?.id}?`}
        type="confirm"
        confirmText={t("invoicePayNow")}
        cancelText={t("orderCloseEdit")}
        onConfirm={submitPayment}
        onClose={() => setInvoiceToPay(null)}
      />
    </MainLayout>
  );
}

// Display one invoice count in the page summary
function Summary({ value, label }: { value: number; label: string }) {
  return (
    <div className="min-w-28 rounded-2xl border border-white/15 bg-white/10 p-4">
      <p className="text-2xl font-semibold">{value}</p>
      <p className="mt-1 text-xs text-slate-300">{label}</p>
    </div>
  );
}

type DetailProps = {
  icon: ReactNode;
  label: string;
  value: string;
};

// Display one labelled invoice value
function Detail({ icon, label, value }: DetailProps) {
  return (
    <div>
      <p className="flex items-center gap-2 text-xs font-medium text-text-secondary">
        {icon}
        {label}
      </p>
      <p className="mt-2 text-sm font-semibold text-text">{value}</p>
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
      className={`mb-6 flex gap-3 rounded-xl border p-4 text-sm font-medium ${
        type === "error"
          ? "border-red-200 bg-red-50 text-red-700"
          : "border-green-200 bg-green-50 text-green-700"
      }`}
    >
      {children}
    </div>
  );
}
