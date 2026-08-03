import { useEffect, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  CircleDollarSign,
  ClipboardCheck,
  MapPinned,
  PackageCheck,
  Truck,
  Weight,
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

// Display the public homepage and featured offerings
export default function Home() {
  const { t } = useLanguage();
  const [offerings, setOfferings] = useState<ShipmentOffering[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  // Load three offerings for the homepage preview
  useEffect(() => {
    // Allow the preview request to stop when the page is closed
    const controller = new AbortController();

    // Request the latest public shipment offerings
    getShipmentOfferings(controller.signal)
      .then((data) => {
        // Keep only three offerings for the homepage preview
        setOfferings(data.slice(0, 3));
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

  // Build the four main order steps
  const steps = [
    [ClipboardCheck, t("homeStep1Title"), t("homeStep1Desc")],
    [CircleDollarSign, t("homeStep2Title"), t("homeStep2Desc")],
    [Truck, t("homeStep3Title"), t("homeStep3Desc")],
    [PackageCheck, t("homeStep4Title"), t("homeStep4Desc")],
  ] as const;

  return (
    <MainLayout>
      <Helmet>
        <title>{t("homePageTitle")} | SmartFM</title>
        <meta name="description" content={t("homeHeroDesc")} />
      </Helmet>

      <section className="relative overflow-hidden bg-[#07162d] text-white">
        <div className="absolute -right-40 -top-40 h-[540px] w-[540px] rounded-full bg-blue-600/25 blur-3xl" />
        <div className="relative mx-auto grid min-h-[620px] max-w-7xl items-center gap-14 px-4 py-20 lg:grid-cols-2 lg:px-8">
          <div>
            <p className="inline-flex rounded-full border border-blue-300/25 bg-blue-400/10 px-4 py-2 text-sm font-semibold text-blue-100">
              {t("homeEyebrow")}
            </p>
            <h1 className="mt-7 max-w-3xl text-5xl font-semibold leading-[1.06] tracking-[-0.045em] sm:text-6xl">
              {t("homeHeroTitle")}{" "}
              <span className="text-blue-400">{t("homeHeroHighlight")}</span>
            </h1>
            <p className="mt-7 max-w-2xl text-lg leading-8 text-slate-300">
              {t("homeHeroDesc")}
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link
                to="/offerings"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 font-semibold transition hover:bg-blue-500"
              >
                {t("homeViewAllOfferings")}
                <ArrowRight size={18} />
              </Link>
            </div>
          </div>

          <div className="relative rounded-[2rem] border border-white/10 bg-white/[0.07] p-7 shadow-2xl backdrop-blur-xl">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600">
              <MapPinned size={27} />
            </span>
            <h2 className="mt-6 text-2xl font-semibold">
              {t("homeNetworkTitle")}
            </h2>
            <p className="mt-3 leading-7 text-slate-300">
              {t("homeNetworkDesc")}
            </p>
            <ul className="mt-7 space-y-3">
              {[
                [Truck, t("homeNetworkFeature1")],
                [CircleDollarSign, t("homeNetworkFeature2")],
                [Weight, t("homeNetworkFeature3")],
              ].map(([Icon, label]) => (
                <li
                  key={label as string}
                  className="flex items-center gap-3 rounded-xl bg-white/[0.06] p-4 text-slate-200"
                >
                  <Icon size={19} className="text-blue-400" />
                  <span className="font-medium">{label as string}</span>
                  <CheckCircle2
                    size={17}
                    className="ml-auto text-blue-400"
                  />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section id="offerings" className="scroll-mt-24 bg-bg-subtle py-20">
        <div className="mx-auto max-w-7xl px-4 lg:px-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="text-sm font-bold uppercase tracking-[0.16em] text-primary">
                {t("homeOfferingsEyebrow")}
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-text sm:text-4xl">
                {t("homeOfferingsTitle")}
              </h2>
              <p className="mt-4 leading-7 text-text-secondary">
                {t("homeOfferingsDesc")}
              </p>
            </div>
            <Link
              to="/offerings"
              className="inline-flex shrink-0 items-center gap-2 font-semibold text-primary"
            >
              {t("homeViewAllOfferings")}
              <ArrowRight size={18} />
            </Link>
          </div>

          {loading && (
            <p className="mt-10 rounded-2xl border border-border bg-bg p-10 text-center text-text-secondary">
              {t("homeOfferingsLoading")}
            </p>
          )}
          {!loading && failed && (
            <p className="mt-10 rounded-2xl border border-red-200 bg-red-50 p-10 text-center text-red-700">
              {t("homeOfferingsError")}
            </p>
          )}
          {!loading && !failed && offerings.length === 0 && (
            <p className="mt-10 rounded-2xl border border-border bg-bg p-10 text-center text-text-secondary">
              {t("homeOfferingsEmpty")}
            </p>
          )}
          {!loading && !failed && offerings.length > 0 && (
            <div className="mt-10 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {offerings.map((offering) => (
                <ShipmentOfferingCard key={offering.id} offering={offering} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section id="process" className="scroll-mt-24 bg-bg py-20">
        <div className="mx-auto max-w-7xl px-4 lg:px-8">
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-primary">
            {t("homeProcessEyebrow")}
          </p>
          <h2 className="mt-3 max-w-2xl text-3xl font-semibold tracking-tight text-text sm:text-4xl">
            {t("homeProcessTitle")}
          </h2>
          <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            {steps.map(([Icon, title, description], index) => (
              <article
                key={title}
                className="rounded-3xl border border-border bg-bg-subtle p-6"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-white">
                  <Icon size={21} />
                </span>
                <p className="mt-6 text-sm font-bold text-primary">
                  0{index + 1}
                </p>
                <h3 className="mt-2 text-xl font-semibold text-text">{title}</h3>
                <p className="mt-3 text-sm leading-6 text-text-secondary">
                  {description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </MainLayout>
  );
}
