import { ArrowRight, CircleDollarSign, MapPin, Truck, Weight } from "lucide-react";
import { Link } from "react-router-dom";
import type { ShipmentOffering } from "../api/shipmentOfferingApi";
import { useLanguage } from "../contexts/LanguageContext";

type ShipmentOfferingCardProps = {
  offering: ShipmentOffering;
};

// Display the main information of one offering
export default function ShipmentOfferingCard({ offering }: ShipmentOfferingCardProps) {
  const { lang, t } = useLanguage();
  const number = new Intl.NumberFormat(lang === "vi" ? "vi-VN" : "en-US", {
    maximumFractionDigits: 2,
  });

  return (
    <article className="flex h-full flex-col rounded-3xl border border-border bg-bg p-6 shadow-sm transition hover:-translate-y-1 hover:border-blue-300 hover:shadow-xl hover:shadow-blue-950/5">
      <div className="flex items-start justify-between gap-4">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-primary">
          <Truck size={23} />
        </span>
        <span className="rounded-full bg-bg-secondary px-3 py-1.5 text-xs font-bold text-text-secondary">
          #{offering.id}
        </span>
      </div>

      <h2 className="mt-5 text-xl font-semibold text-text">{offering.name}</h2>
      <p className="mt-2 line-clamp-2 min-h-12 text-sm leading-6 text-text-secondary">
        {offering.description}
      </p>

      <div className="mt-5 flex items-center gap-3 rounded-2xl bg-bg-subtle p-4">
        <MapPin size={18} className="shrink-0 text-primary" />
        <span className="min-w-0 flex-1 truncate font-semibold text-text">
          {offering.originCity}
        </span>
        <ArrowRight size={16} className="shrink-0 text-text-tertiary" />
        <span className="min-w-0 flex-1 truncate text-right font-semibold text-text">
          {offering.destinationCity}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-xl border border-border p-3">
          <p className="flex items-center gap-1.5 text-text-tertiary">
            <CircleDollarSign size={16} />
            {t("homePricePerKm")}
          </p>
          <p className="mt-1.5 font-semibold text-text">
            {number.format(offering.pricePerKm)}
          </p>
        </div>
        <div className="rounded-xl border border-border p-3">
          <p className="flex items-center gap-1.5 text-text-tertiary">
            <Weight size={16} />
            {t("homeMaxWeight")}
          </p>
          <p className="mt-1.5 font-semibold text-text">
            {number.format(offering.maxWeightKg)} kg
          </p>
        </div>
      </div>

      <div className="mt-auto flex items-end justify-between gap-4 border-t border-border pt-5">
        <div>
          <p className="text-xs text-text-tertiary">{t("homeProvidedBy")}</p>
          <p className="mt-1 text-sm font-semibold text-text">
            {offering.branchName}
          </p>
        </div>
        <Link
          to={`/orders/new?offeringId=${offering.id}`}
          className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-primary"
        >
          {t("homeStartOrder")}
          <ArrowRight size={16} />
        </Link>
      </div>
    </article>
  );
}
