import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Building2,
  CircleDollarSign,
  Search,
  SlidersHorizontal,
  Weight,
  X,
} from "lucide-react";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import ShipmentOfferingCard from "../components/ShipmentOfferingCard";
import {
  getShipmentOfferings,
  type ShipmentOffering,
} from "../api/shipmentOfferingApi";
import { useLanguage } from "../contexts/LanguageContext";
import MainLayout from "../layouts/MainLayout";

// Display and filter all public shipment offerings
export default function ShipmentOfferings() {
  const { t } = useLanguage();
  const [offerings, setOfferings] = useState<ShipmentOffering[]>([]);
  const [search, setSearch] = useState("");
  const [branchId, setBranchId] = useState("ALL");
  const [maxPrice, setMaxPrice] = useState("");
  const [requiredWeight, setRequiredWeight] = useState("");
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  // Load all available shipment offerings
  useEffect(() => {
    // Allow the offering request to stop when the page is closed
    const controller = new AbortController();

    // Request every public shipment offering
    getShipmentOfferings(controller.signal)
      .then((data) => {
        // Store the latest offerings and clear old failures
        setOfferings(data);
        setFailed(false);
      })
      .catch((error: unknown) => {
        // Ignore cancellation and mark other request failures
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          setFailed(true);
        }
      })
      .finally(() => {
        // Stop loading only after an active request completes
        if (!controller.signal.aborted) setLoading(false);
      });

    // Cancel the request when the component is removed
    return () => controller.abort();
  }, []);

  // Build a unique branch list for the filter
  const branches = useMemo(
    () =>
      Array.from(
        new Map(
          offerings.map((offering) => [
            offering.branchId,
            offering.branchName,
          ]),
        ),
      ).sort((first, second) => first[1].localeCompare(second[1])),
    [offerings],
  );

  // Apply all active filters to the offering list
  const filteredOfferings = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    const priceLimit = Number(maxPrice);
    const weightNeeded = Number(requiredWeight);

    return offerings.filter((offering) => {
      const matchesSearch =
        !keyword ||
        [
          offering.name,
          offering.originCity,
          offering.destinationCity,
        ].some((value) => value.toLowerCase().includes(keyword));
      const matchesBranch =
        branchId === "ALL" || offering.branchId === Number(branchId);
      const matchesPrice =
        !maxPrice || offering.pricePerKm <= priceLimit;
      const matchesWeight =
        !requiredWeight || offering.maxWeightKg >= weightNeeded;

      return (
        matchesSearch &&
        matchesBranch &&
        matchesPrice &&
        matchesWeight
      );
    });
  }, [branchId, maxPrice, offerings, requiredWeight, search]);

  const hasFilters =
    Boolean(search || maxPrice || requiredWeight) || branchId !== "ALL";
  // Reset every offering filter
  const clearFilters = () => {
    setSearch("");
    setBranchId("ALL");
    setMaxPrice("");
    setRequiredWeight("");
  };

  return (
    <MainLayout>
      <Helmet>
        <title>{t("offeringsPageTitle")} | SmartFM</title>
        <meta name="description" content={t("offeringsDesc")} />
      </Helmet>

      <section className="bg-[#07162d] py-16 text-white lg:py-20">
        <div className="mx-auto max-w-7xl px-4 lg:px-8">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-blue-300 hover:text-white"
          >
            <ArrowLeft size={17} />
            {t("headerHome")}
          </Link>
          <p className="mt-8 text-sm font-bold uppercase tracking-[0.16em] text-blue-300">
            {t("offeringsEyebrow")}
          </p>
          <h1 className="mt-3 max-w-3xl text-4xl font-semibold tracking-tight sm:text-5xl">
            {t("offeringsTitle")}
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-300">
            {t("offeringsDesc")}
          </p>
        </div>
      </section>

      <section className="min-h-[520px] bg-bg-subtle py-14">
        <div className="mx-auto max-w-7xl px-4 lg:px-8">
          <div className="rounded-3xl border border-border bg-bg p-4 shadow-sm sm:p-6">
            <div className="flex items-center justify-between gap-4">
              <h2 className="flex items-center gap-2 font-semibold text-text">
                <SlidersHorizontal size={19} className="text-primary" />
                {t("offeringsFilters")}
              </h2>
              {hasFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary"
                >
                  <X size={16} />
                  {t("offeringsClearFilters")}
                </button>
              )}
            </div>

            <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
              <label className="md:col-span-2">
                <span className="text-sm font-semibold text-text">
                  {t("offeringsSearchLabel")}
                </span>
                <span className="relative mt-2 block">
                  <Search
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-text-tertiary"
                  />
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder={t("offeringsSearch")}
                    className="h-12 w-full rounded-xl border border-border bg-bg pl-11 pr-4 text-text outline-none transition placeholder:text-text-tertiary focus:border-primary focus:ring-2 focus:ring-blue-500/15"
                  />
                </span>
              </label>

              <label>
                <span className="text-sm font-semibold text-text">
                  {t("offeringsBranch")}
                </span>
                <span className="relative mt-2 block">
                  <Building2
                    size={18}
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-text-tertiary"
                  />
                  <select
                    value={branchId}
                    onChange={(event) => setBranchId(event.target.value)}
                    className="h-12 w-full appearance-none rounded-xl border border-border bg-bg pl-11 pr-8 text-sm text-text outline-none focus:border-primary focus:ring-2 focus:ring-blue-500/15"
                  >
                    <option value="ALL">{t("offeringsAllBranches")}</option>
                    {branches.map(([id, name]) => (
                      <option key={id} value={id}>
                        {name}
                      </option>
                    ))}
                  </select>
                </span>
              </label>

              <label>
                <span className="text-sm font-semibold text-text">
                  {t("offeringsMaxPrice")}
                </span>
                <span className="relative mt-2 block">
                  <CircleDollarSign
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-text-tertiary"
                  />
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={maxPrice}
                    onChange={(event) => setMaxPrice(event.target.value)}
                    placeholder={t("offeringsMaxPricePlaceholder")}
                    className="h-12 w-full rounded-xl border border-border bg-bg pl-11 pr-4 text-text outline-none placeholder:text-text-tertiary focus:border-primary focus:ring-2 focus:ring-blue-500/15"
                  />
                </span>
              </label>

              <label>
                <span className="text-sm font-semibold text-text">
                  {t("offeringsRequiredWeight")}
                </span>
                <span className="relative mt-2 block">
                  <Weight
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-text-tertiary"
                  />
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={requiredWeight}
                    onChange={(event) =>
                      setRequiredWeight(event.target.value)
                    }
                    placeholder={t("offeringsWeightPlaceholder")}
                    className="h-12 w-full rounded-xl border border-border bg-bg pl-11 pr-4 text-text outline-none placeholder:text-text-tertiary focus:border-primary focus:ring-2 focus:ring-blue-500/15"
                  />
                </span>
              </label>
            </div>
          </div>

          <div className="mt-4 flex justify-end">
            {!loading && !failed && (
              <p className="text-sm font-semibold text-text-secondary">
                {filteredOfferings.length} {t("offeringsCount")}
              </p>
            )}
          </div>

          {loading && (
            <p className="mt-10 rounded-2xl border border-border bg-bg p-12 text-center text-text-secondary">
              {t("homeOfferingsLoading")}
            </p>
          )}
          {!loading && failed && (
            <p className="mt-10 rounded-2xl border border-red-200 bg-red-50 p-12 text-center text-red-700">
              {t("homeOfferingsError")}
            </p>
          )}
          {!loading && !failed && filteredOfferings.length === 0 && (
            <div className="mt-10 rounded-2xl border border-border bg-bg p-12 text-center">
              <p className="text-text-secondary">
                {hasFilters
                  ? t("offeringsNoResults")
                  : t("homeOfferingsEmpty")}
              </p>
              {hasFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-4 font-semibold text-primary"
                >
                  {t("offeringsClearFilters")}
                </button>
              )}
            </div>
          )}
          {!loading && !failed && filteredOfferings.length > 0 && (
            <div className="mt-4 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {filteredOfferings.map((offering) => (
                <ShipmentOfferingCard key={offering.id} offering={offering} />
              ))}
            </div>
          )}
        </div>
      </section>
    </MainLayout>
  );
}
