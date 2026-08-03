import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Truck } from "lucide-react";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import { useLanguage } from "../contexts/LanguageContext";

type AuthFeature = {
  icon: ReactNode;
  title: string;
  description: string;
};

type AuthLayoutProps = {
  pageTitle: string;
  badge: string;
  title: string;
  highlightedTitle: string;
  description: string;
  features: AuthFeature[];
  children: ReactNode;
};

// Share the same layout between login and register pages
export default function AuthLayout({
  pageTitle,
  badge,
  title,
  highlightedTitle,
  description,
  features,
  children,
}: AuthLayoutProps) {
  const { t } = useLanguage();

  // Render shared branding, feature cards and the supplied form
  return (
    <main className="relative min-h-screen overflow-hidden bg-bg-subtle text-text">
      <Helmet>
        <title>{pageTitle} | SmartFM</title>
      </Helmet>

      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-blue-500/15 blur-3xl" />
        <div className="absolute -bottom-32 right-0 h-96 w-96 rounded-full bg-blue-700/10 blur-3xl" />
      </div>

      <div className="relative z-10 mx-auto grid min-h-screen max-w-[1440px] lg:grid-cols-[1.06fr_0.94fr]">
        <motion.aside
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.55 }}
          className="relative hidden overflow-hidden bg-[#07162d] px-10 py-10 text-white lg:flex lg:flex-col xl:px-16"
        >
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute -right-20 top-20 h-72 w-72 rounded-full border border-blue-400/20" />
            <div className="absolute -right-4 top-36 h-44 w-44 rounded-full border border-blue-300/15" />
            <div className="absolute bottom-0 left-0 h-64 w-full bg-gradient-to-t from-blue-700/25 to-transparent" />
          </div>

          <Link to="/" className="relative inline-flex w-fit items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 shadow-lg shadow-blue-950/40">
              <Truck size={24} />
            </span>
            <span>
              <strong className="block text-xl tracking-tight">SmartFM</strong>
              <span className="text-xs font-medium uppercase tracking-[0.18em] text-blue-200">
                Fleet management
              </span>
            </span>
          </Link>

          <div className="relative my-auto max-w-2xl py-16">
            <div className="mb-6 inline-flex items-center rounded-full border border-blue-300/25 bg-blue-400/10 px-4 py-2 text-sm font-semibold text-blue-100">
              {badge}
            </div>

            <h1 className="max-w-xl text-5xl font-semibold leading-[1.08] tracking-[-0.04em] xl:text-6xl">
              {title}{" "}
              <span className="text-blue-400">{highlightedTitle}</span>
            </h1>

            <p className="mt-6 max-w-xl text-lg leading-8 text-slate-300">
              {description}
            </p>

            <div className="mt-10 grid max-w-2xl grid-cols-2 gap-4">
              {features.map((feature) => (
                <div
                  key={feature.title}
                  className="rounded-2xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur-sm"
                >
                  <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/20 text-blue-300">
                    {feature.icon}
                  </div>
                  <h2 className="font-semibold text-white">{feature.title}</h2>
                  <p className="mt-1 text-sm leading-6 text-slate-400">
                    {feature.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <p className="relative text-sm text-slate-500">
            © 2026 SmartFM · ABC-Trans
          </p>
        </motion.aside>

        <section className="flex min-h-screen flex-col px-4 py-5 sm:px-8 lg:px-12 xl:px-20">
          <div className="flex items-center justify-between">
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-full border border-border bg-bg px-4 py-2 text-sm font-semibold text-text-secondary shadow-sm transition hover:border-primary hover:text-primary"
            >
              <ArrowLeft size={16} />
              {t("home")}
            </Link>

            <Link to="/" className="flex items-center gap-2 lg:hidden">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-white">
                <Truck size={20} />
              </span>
              <strong className="text-lg text-text">SmartFM</strong>
            </Link>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08 }}
            className="mx-auto my-auto w-full max-w-[480px] py-10"
          >
            {children}
          </motion.div>

          <p className="text-center text-xs text-text-tertiary lg:text-left">
            Secure access · JWT authentication
          </p>
        </section>
      </div>
    </main>
  );
}
