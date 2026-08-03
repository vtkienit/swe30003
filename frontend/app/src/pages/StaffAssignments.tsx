import { useEffect, useState, type ReactNode } from "react";
import {
  AlertCircle,
  CalendarDays,
  Check,
  ClipboardCheck,
  LoaderCircle,
  MapPin,
  PackageOpen,
  RefreshCw,
  ShieldCheck,
  Truck,
  UserRound,
  Weight,
  X,
} from "lucide-react";
import { Helmet } from "react-helmet-async";
import { Link, Navigate, useLocation } from "react-router-dom";
import {
  createAssignment,
  getAssignments,
  getAvailableDrivers,
  getAvailableVehicles,
  updateAssignmentResources,
  updateAssignmentStatus,
  type Assignment,
  type Driver,
  type Vehicle,
} from "../api/assignmentApi";
import { getStaffShipments, type Shipment } from "../api/shipmentApi";
import Popup from "../components/Popup";
import { useLanguage } from "../contexts/LanguageContext";
import MainLayout from "../layouts/MainLayout";

type Tab =
  | "WAITING"
  | "PENDING_APPROVAL"
  | "APPROVED"
  | "COMPLETED"
  | "CANCELLED";

type PendingAssignmentAction = {
  assignment: Assignment;
  status: "APPROVED" | "CANCELLED";
};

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

// Display and manage staff assignment workflow
export default function StaffAssignments() {
  const { lang, t } = useLanguage();
  const location = useLocation();
  const token = localStorage.getItem("token");
  const isStaff = currentRole() === "STAFF";
  const [tab, setTab] = useState<Tab>("WAITING");
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [requestKey, setRequestKey] = useState(0);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [driverId, setDriverId] = useState("");
  const [vehicleId, setVehicleId] = useState("");
  const [loading, setLoading] = useState(Boolean(token && isStaff));
  const [resourcesLoading, setResourcesLoading] = useState(false);
  const [workingId, setWorkingId] = useState<number | null>(null);
  const [pendingAction, setPendingAction] =
    useState<PendingAssignmentAction | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Load shipments or assignments for the selected tab
  useEffect(() => {
    if (!token || !isStaff) return;

    // Allow the workflow request to stop when tabs change
    const controller = new AbortController();

    // Select the API that matches the current workflow tab
    const request =
      tab === "WAITING"
        ? getStaffShipments(token, "PENDING_ASSIGNMENT", controller.signal)
        : getAssignments(token, tab, controller.signal);

    request
      .then((data) => {
        // Store either waiting shipments or existing assignments
        if (tab === "WAITING") {
          setShipments(data as Shipment[]);
        } else {
          setAssignments(data as Assignment[]);
        }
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
              : t("assignmentsError"),
          );
        }
      })
      .finally(() => {
        // Stop loading only after an active request completes
        if (!controller.signal.aborted) setLoading(false);
      });

    // Cancel the old request before loading another tab
    return () => controller.abort();
  }, [isStaff, requestKey, t, tab, token]);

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
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const tabs: [Tab, string][] = [
    ["WAITING", t("assignmentsWaiting")],
    ["PENDING_APPROVAL", t("assignmentsPending")],
    ["APPROVED", t("assignmentsApproved")],
    ["COMPLETED", t("assignmentsCompleted")],
    ["CANCELLED", t("assignmentsCancelled")],
  ];
  const dataCount = tab === "WAITING" ? shipments.length : assignments.length;

  // Change the visible assignment workflow stage
  const changeTab = (nextTab: Tab) => {
    if (nextTab === tab) return;

    setTab(nextTab);
    setLoading(true);
    setEditingId(null);
    setError("");
    setNotice("");
  };

  // Reload assignments from the backend
  const reload = () => {
    setLoading(true);
    setEditingId(null);
    setError("");
    setNotice("");
    setRequestKey((value) => value + 1);
  };

  // Ask the backend to reserve suitable resources
  const proposeAssignment = async (shipmentId: number) => {
    setWorkingId(shipmentId);
    setError("");
    try {
      // Ask the backend to reserve its first suitable resources
      await createAssignment(shipmentId, token);
      setNotice(t("assignmentCreated"));
      setTab("PENDING_APPROVAL");
      setLoading(true);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : t("assignmentsError"),
      );
    } finally {
      setWorkingId(null);
    }
  };

  // Load alternative drivers and vehicles for editing
  const openResourceForm = async (assignment: Assignment) => {
    setEditingId(assignment.id);
    setDriverId(String(assignment.driverId));
    setVehicleId(String(assignment.vehicleId));
    setResourcesLoading(true);
    setError("");

    try {
      // Load drivers and vehicles together to reduce waiting time
      const [availableDrivers, availableVehicles] = await Promise.all([
        getAvailableDrivers(assignment.branchId, token),
        getAvailableVehicles(
          assignment.branchId,
          assignment.weightKg,
          token,
        ),
      ]);
      setDrivers(availableDrivers);
      setVehicles(availableVehicles);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : t("assignmentsError"),
      );
      setEditingId(null);
    } finally {
      setResourcesLoading(false);
    }
  };

  // Save the replacement driver and vehicle
  const saveResources = async (event: React.FormEvent<HTMLFormElement>, assignment: Assignment) => {
    event.preventDefault();
    setWorkingId(assignment.id);
    setError("");

    try {
      // Submit the selected replacement resources
      const updated = await updateAssignmentResources(
        assignment.id,
        Number(driverId),
        Number(vehicleId),
        token,
      );

      // Replace only the assignment returned by the update request
      setAssignments((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
      setEditingId(null);
      setNotice(t("assignmentResourcesUpdated"));
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : t("assignmentsError"),
      );
    } finally {
      setWorkingId(null);
    }
  };

  // Approve or cancel the selected assignment
  const changeStatus = async () => {
    if (!pendingAction) return;
    const { assignment, status } = pendingAction;
    setPendingAction(null);

    setWorkingId(assignment.id);
    setError("");
    try {
      // Send the approval or cancellation decision to the backend
      await updateAssignmentStatus(assignment.id, status, token);
      setNotice(
        status === "APPROVED"
          ? t("assignmentApprovedNotice")
          : t("assignmentCancelledNotice"),
      );
      setTab(status);
      setLoading(true);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : t("assignmentsError"),
      );
    } finally {
      setWorkingId(null);
    }
  };

  return (
    <MainLayout>
      <Helmet>
        <title>{t("assignmentsPageTitle")} | SmartFM</title>
        <meta name="description" content={t("assignmentsDesc")} />
      </Helmet>

      <section className="bg-[#07162d] py-14 text-white">
        <div className="mx-auto max-w-7xl px-4 lg:px-8">
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-blue-300">
            {t("assignmentsEyebrow")}
          </p>
          <h1 className="mt-3 text-4xl font-semibold sm:text-5xl">
            {t("assignmentsTitle")}
          </h1>
          <p className="mt-4 max-w-3xl text-lg leading-8 text-slate-300">
            {t("assignmentsDesc")}
          </p>
        </div>
      </section>

      <section className="min-h-[580px] bg-bg-subtle py-12">
        <div className="mx-auto max-w-7xl px-4 lg:px-8">
          <div className="flex flex-wrap items-center gap-2">
            {tabs.map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => changeTab(value)}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                  tab === value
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
                {dataCount}{" "}
                {tab === "WAITING"
                  ? t("shipmentsCount")
                  : t("assignmentsCount")}
              </span>
            )}
          </div>

          {error && (
            <Message type="error" icon={<AlertCircle size={18} />}>
              {error}
            </Message>
          )}
          {notice && (
            <Message type="success" icon={<Check size={18} />}>
              {notice}
            </Message>
          )}

          {loading && (
            <div className="mt-10 flex items-center justify-center gap-3 rounded-2xl border border-border bg-bg p-14 text-text-secondary">
              <LoaderCircle size={22} className="animate-spin" />
              {t("assignmentsLoading")}
            </div>
          )}

          {!loading && dataCount === 0 && (
            <div className="mt-10 rounded-3xl border border-border bg-bg p-12 text-center">
              <PackageOpen size={42} className="mx-auto text-primary" />
              <h2 className="mt-5 text-2xl font-semibold text-text">
                {t("assignmentsEmpty")}
              </h2>
            </div>
          )}

          {!loading && tab === "WAITING" && shipments.length > 0 && (
            <div className="mt-8 grid gap-5 lg:grid-cols-2">
              {shipments.map((shipment) => (
                <article
                  key={shipment.id}
                  className="rounded-3xl border border-border bg-bg p-6 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-primary">
                        <Truck size={23} />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-primary">
                          {t("assignmentShipment")} #{shipment.id}
                        </p>
                        <h2 className="mt-1 text-xl font-semibold text-text">
                          Order #{shipment.orderId}
                        </h2>
                        <p className="mt-1 text-sm text-text-secondary">
                          {shipment.customerName}
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-700">
                      {t("assignmentsWaiting")}
                    </span>
                  </div>

                  <div className="mt-6 grid gap-4 border-y border-border py-5 sm:grid-cols-2">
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
                  </div>

                  <button
                    type="button"
                    onClick={() => proposeAssignment(shipment.id)}
                    disabled={workingId === shipment.id}
                    className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 font-semibold text-white disabled:opacity-60"
                  >
                    {workingId === shipment.id ? (
                      <LoaderCircle size={18} className="animate-spin" />
                    ) : (
                      <ClipboardCheck size={18} />
                    )}
                    {workingId === shipment.id
                      ? t("assignmentCreating")
                      : t("assignmentCreate")}
                  </button>
                </article>
              ))}
            </div>
          )}

          {!loading && tab !== "WAITING" && assignments.length > 0 && (
            <div className="mt-8 space-y-5">
              {assignments.map((assignment) => {
                const pending = assignment.status === "PENDING_APPROVAL";
                const isWorking = workingId === assignment.id;

                return (
                  <article
                    key={assignment.id}
                    className="rounded-3xl border border-border bg-bg p-6 shadow-sm"
                  >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <p className="text-sm font-semibold text-primary">
                          Assignment #{assignment.id}
                        </p>
                        <h2 className="mt-1 text-xl font-semibold text-text">
                          {t("assignmentShipment")} #{assignment.shipmentId} ·
                          Order #{assignment.orderId}
                        </h2>
                        <p className="mt-1 text-sm text-text-secondary">
                          {assignment.customerName}
                        </p>
                      </div>
                      <span
                        className={`w-fit rounded-full px-3 py-1.5 text-xs font-bold ${
                          assignment.status === "APPROVED"
                            ? "bg-blue-100 text-blue-700"
                            : assignment.status === "COMPLETED"
                              ? "bg-green-100 text-green-700"
                              : assignment.status === "CANCELLED"
                                ? "bg-red-100 text-red-700"
                                : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {tabs.find(([value]) => value === assignment.status)?.[1]}
                      </span>
                    </div>

                    <div className="mt-6 grid gap-4 border-y border-border py-5 sm:grid-cols-2 lg:grid-cols-4">
                      <Detail
                        icon={<MapPin size={17} />}
                        label={t("orderPickupAddress")}
                        value={assignment.pickupAddress}
                      />
                      <Detail
                        icon={<MapPin size={17} />}
                        label={t("orderDeliveryAddress")}
                        value={assignment.deliveryAddress}
                      />
                      <Detail
                        icon={<Weight size={17} />}
                        label={t("orderWeight")}
                        value={`${number.format(assignment.weightKg)} kg`}
                      />
                      <Detail
                        icon={<CalendarDays size={17} />}
                        label={t("orderExpectedDelivery")}
                        value={formatDate(assignment.expectedDeliveryAt)}
                      />
                    </div>

                    <div className="mt-5 grid gap-4 md:grid-cols-2">
                      <ResourceCard
                        icon={<UserRound size={20} />}
                        title={t("assignmentDriver")}
                        name={assignment.driverName}
                        details={`${t("assignmentLicense")}: ${assignment.licenseNumber}`}
                      />
                      <ResourceCard
                        icon={<Truck size={20} />}
                        title={t("assignmentVehicle")}
                        name={`${assignment.vehicleType} · ${assignment.licensePlate}`}
                        details={`${t("assignmentCapacity")}: ${number.format(assignment.vehicleCapacityKg)} kg`}
                      />
                    </div>

                    {editingId === assignment.id && (
                      <form
                        onSubmit={(event) => saveResources(event, assignment)}
                        className="mt-5 grid gap-4 rounded-2xl bg-bg-subtle p-5 md:grid-cols-2"
                      >
                        {resourcesLoading ? (
                          <div className="flex items-center gap-2 text-sm text-text-secondary md:col-span-2">
                            <LoaderCircle size={17} className="animate-spin" />
                            {t("assignmentsLoading")}
                          </div>
                        ) : (
                          <>
                            <label className="text-sm font-semibold text-text">
                              {t("assignmentDriver")}
                              <select
                                value={driverId}
                                onChange={(event) =>
                                  setDriverId(event.target.value)
                                }
                                className="mt-2 w-full rounded-xl border border-border bg-bg px-3 py-2.5 outline-none focus:border-primary"
                              >
                                <option value={assignment.driverId}>
                                  {assignment.driverName} ·{" "}
                                  {assignment.licenseNumber}
                                </option>
                                {drivers
                                  .filter(
                                    (driver) =>
                                      driver.id !== assignment.driverId,
                                  )
                                  .map((driver) => (
                                    <option key={driver.id} value={driver.id}>
                                      {driver.name} · {driver.licenseNumber}
                                    </option>
                                  ))}
                              </select>
                              {drivers.length === 0 && (
                                <span className="mt-2 block text-xs font-normal text-text-tertiary">
                                  {t("assignmentNoDrivers")}
                                </span>
                              )}
                            </label>
                            <label className="text-sm font-semibold text-text">
                              {t("assignmentVehicle")}
                              <select
                                value={vehicleId}
                                onChange={(event) =>
                                  setVehicleId(event.target.value)
                                }
                                className="mt-2 w-full rounded-xl border border-border bg-bg px-3 py-2.5 outline-none focus:border-primary"
                              >
                                <option value={assignment.vehicleId}>
                                  {assignment.vehicleType} ·{" "}
                                  {assignment.licensePlate}
                                </option>
                                {vehicles
                                  .filter(
                                    (vehicle) =>
                                      vehicle.id !== assignment.vehicleId,
                                  )
                                  .map((vehicle) => (
                                    <option key={vehicle.id} value={vehicle.id}>
                                      {vehicle.type} · {vehicle.licensePlate} ·{" "}
                                      {number.format(vehicle.capacityKg)} kg
                                    </option>
                                  ))}
                              </select>
                              {vehicles.length === 0 && (
                                <span className="mt-2 block text-xs font-normal text-text-tertiary">
                                  {t("assignmentNoVehicles")}
                                </span>
                              )}
                            </label>
                            <div className="flex gap-3 md:col-span-2">
                              <button
                                type="submit"
                                disabled={isWorking}
                                className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
                              >
                                {isWorking
                                  ? t("orderSaving")
                                  : t("assignmentSaveResources")}
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingId(null)}
                                className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-text"
                              >
                                {t("orderCloseEdit")}
                              </button>
                            </div>
                          </>
                        )}
                      </form>
                    )}

                    <div className="mt-5 flex flex-wrap items-center gap-3">
                      {assignment.reviewedByStaffName && (
                        <span className="mr-auto text-xs text-text-tertiary">
                          {t("assignmentReviewedBy")}:{" "}
                          {assignment.reviewedByStaffName}
                        </span>
                      )}
                      {pending && editingId !== assignment.id && (
                        <button
                          type="button"
                          onClick={() => openResourceForm(assignment)}
                          className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-text hover:border-primary"
                        >
                          <RefreshCw size={16} />
                          {t("assignmentChangeResources")}
                        </button>
                      )}
                      {pending && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              setPendingAction({
                                assignment,
                                status: "CANCELLED",
                              })
                            }
                            disabled={isWorking}
                            className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 disabled:opacity-60"
                          >
                            <X size={16} />
                            {t("assignmentCancel")}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setPendingAction({
                                assignment,
                                status: "APPROVED",
                              })
                            }
                            disabled={isWorking}
                            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
                          >
                            {isWorking ? (
                              <LoaderCircle
                                size={16}
                                className="animate-spin"
                              />
                            ) : (
                              <ShieldCheck size={16} />
                            )}
                            {t("assignmentApprove")}
                          </button>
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
          pendingAction?.status === "APPROVED"
            ? t("assignmentApprove")
            : t("assignmentCancel")
        }
        message={
          pendingAction?.status === "APPROVED"
            ? t("assignmentApproveQuestion")
            : t("assignmentCancelQuestion")
        }
        type={pendingAction?.status === "CANCELLED" ? "error" : "confirm"}
        confirmText={
          pendingAction?.status === "APPROVED"
            ? t("assignmentApprove")
            : t("assignmentCancel")
        }
        cancelText={t("orderCloseEdit")}
        onConfirm={changeStatus}
        onClose={() => setPendingAction(null)}
      />
    </MainLayout>
  );
}

type DetailProps = {
  icon: ReactNode;
  label: string;
  value: string;
};

// Display one labelled assignment value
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

type ResourceCardProps = {
  icon: ReactNode;
  title: string;
  name: string;
  details: string;
};

// Display one assigned driver or vehicle
function ResourceCard({ icon, title, name, details }: ResourceCardProps) {
  return (
    <div className="flex gap-3 rounded-2xl bg-bg-subtle p-4">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-primary">
        {icon}
      </span>
      <div>
        <p className="text-xs text-text-tertiary">{title}</p>
        <p className="mt-1 font-semibold text-text">{name}</p>
        <p className="mt-1 text-sm text-text-secondary">{details}</p>
      </div>
    </div>
  );
}

type MessageProps = {
  type: "error" | "success";
  icon: ReactNode;
  children: ReactNode;
};

// Display an error or success message
function Message({ type, icon, children }: MessageProps) {
  return (
    <div
      className={`mt-6 flex gap-3 rounded-xl border p-4 text-sm font-medium ${
        type === "error"
          ? "border-red-200 bg-red-50 text-red-700"
          : "border-green-200 bg-green-50 text-green-700"
      }`}
    >
      <span className="shrink-0">{icon}</span>
      {children}
    </div>
  );
}
