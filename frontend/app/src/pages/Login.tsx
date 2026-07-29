import { useState } from "react";
import {
  AlertCircle,
  CreditCard,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  Mail,
  MapPinned,
  PackageCheck,
  ShieldCheck,
} from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import AuthLayout from "../components/AuthLayout";
import { API_URL } from "../config/api";
import { useLanguage } from "../contexts/LanguageContext";

type LoginForm = {
  email: string;
  password: string;
};

type LoginErrors = Partial<LoginForm>;

type LoginUser = {
  id: number;
  name: string;
  email: string;
  role: string;
  branchId: number | null;
  branchName: string | null;
};

type LoginResponse = {
  token: string;
  user: LoginUser;
};

type ApiErrorResponse = {
  message?: string;
};

type LoginLocationState = {
  registered?: boolean;
  email?: string;
  from?: string;
};

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useLanguage();
  const locationState = location.state as LoginLocationState | null;

  const [form, setForm] = useState<LoginForm>({
    email: locationState?.email || "",
    password: "",
  });
  const [errors, setErrors] = useState<LoginErrors>({});
  const [apiError, setApiError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target;

    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
    setApiError("");
  };

  const validate = () => {
    const nextErrors: LoginErrors = {};

    if (!form.email.trim()) {
      nextErrors.email = t("loginEmailRequired");
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = t("loginEmailInvalid");
    }

    if (!form.password) {
      nextErrors.password = t("loginPasswordRequired");
    } else if (form.password.length < 4) {
      nextErrors.password = t("loginPasswordMinLength");
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!validate()) return;

    setApiError("");
    setIsSubmitting(true);

    try {
      const response = await fetch(`${API_URL}/api/users/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: form.email.trim(),
          password: form.password,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as
        | LoginResponse
        | ApiErrorResponse;

      if (!response.ok) {
        const message = (data as ApiErrorResponse).message;
        throw new Error(
          message === "Invalid email or password"
            ? t("loginInvalidEmailOrPassword")
            : message || t("loginFailed"),
        );
      }

      const loginData = data as LoginResponse;
      const user = {
        ...loginData.user,
        role: loginData.user.role.toUpperCase(),
      };

      localStorage.setItem("token", loginData.token);
      localStorage.setItem("user", JSON.stringify(user));
      const roleHome =
        user.role === "STAFF"
          ? "/staff/orders"
          : user.role === "DRIVER"
            ? "/driver/shipments"
            : "/";
      const destination = locationState?.from?.startsWith("/")
        ? locationState.from
        : roleHome;
      navigate(destination, { replace: true });
    } catch (error) {
      setApiError(
        error instanceof Error ? error.message : t("somethingWentWrong"),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      pageTitle={t("login")}
      badge={t("loginBadge")}
      title={t("loginHeroTitle1")}
      highlightedTitle={t("loginHeroTitle2")}
      description={t("loginHeroDesc")}
      features={[
        {
          icon: <PackageCheck size={21} />,
          title: t("loginFeatureChatTitle"),
          description: t("loginFeatureChatDesc"),
        },
        {
          icon: <MapPinned size={21} />,
          title: t("loginFeatureFastTitle"),
          description: t("loginFeatureFastDesc"),
        },
        {
          icon: <ShieldCheck size={21} />,
          title: t("loginFeatureSafeTitle"),
          description: t("loginFeatureSafeDesc"),
        },
        {
          icon: <CreditCard size={21} />,
          title: t("loginFeatureSimpleTitle"),
          description: t("loginFeatureSimpleDesc"),
        },
      ]}
    >
      <div className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">
          SmartFM
        </p>
        <h1 className="mt-3 text-4xl font-semibold tracking-[-0.035em] text-text">
          {t("signin")}
        </h1>
        <p className="mt-3 leading-7 text-text-secondary">
          {t("loginFormDesc")}
        </p>
      </div>

      {locationState?.registered && (
        <div
          role="status"
          className="mb-5 flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-medium text-blue-800"
        >
          <PackageCheck size={18} className="mt-0.5 shrink-0" />
          <span>{t("registerSuccess")}</span>
        </div>
      )}

      {apiError && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <span>{apiError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <div>
          <label htmlFor="login-email" className="mb-2 block text-sm font-semibold">
            {t("email")}
          </label>
          <div
            className={`flex items-center gap-3 rounded-xl border bg-bg px-4 py-3.5 transition focus-within:ring-4 focus-within:ring-blue-500/10 ${
              errors.email
                ? "border-red-400 focus-within:border-red-500"
                : "border-border focus-within:border-primary"
            }`}
          >
            <Mail size={19} className="shrink-0 text-text-tertiary" />
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={handleChange}
              placeholder={t("loginEmailPlaceholder")}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "login-email-error" : undefined}
              className="w-full bg-transparent text-base text-text outline-none placeholder:text-text-tertiary"
            />
          </div>
          {errors.email && (
            <p id="login-email-error" className="mt-2 text-sm font-medium text-red-600">
              {errors.email}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="mb-2 block text-sm font-semibold"
          >
            {t("password")}
          </label>
          <div
            className={`flex items-center gap-3 rounded-xl border bg-bg px-4 py-3.5 transition focus-within:ring-4 focus-within:ring-blue-500/10 ${
              errors.password
                ? "border-red-400 focus-within:border-red-500"
                : "border-border focus-within:border-primary"
            }`}
          >
            <LockKeyhole size={19} className="shrink-0 text-text-tertiary" />
            <input
              id="login-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={form.password}
              onChange={handleChange}
              placeholder={t("loginPasswordPlaceholder")}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={
                errors.password ? "login-password-error" : undefined
              }
              className="w-full bg-transparent text-base text-text outline-none placeholder:text-text-tertiary"
            />
            <button
              type="button"
              onClick={() => setShowPassword((current) => !current)}
              className="shrink-0 text-text-tertiary transition hover:text-primary"
              aria-label={
                showPassword
                  ? t("loginHidePassword")
                  : t("loginShowPassword")
              }
            >
              {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </div>
          {errors.password && (
            <p
              id="login-password-error"
              className="mt-2 text-sm font-medium text-red-600"
            >
              {errors.password}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 rounded-xl bg-blue-50 px-4 py-3 text-sm text-blue-900">
          <ShieldCheck size={17} className="shrink-0 text-blue-600" />
          <span>{t("loginSecurityNote")}</span>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3.5 font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isSubmitting && <LoaderCircle size={19} className="animate-spin" />}
          {isSubmitting ? t("loggingIn") : t("login")}
        </button>
      </form>

      <p className="mt-7 text-center text-sm text-text-secondary">
        {t("noAccount")}{" "}
        <Link
          to="/register"
          className="font-semibold text-primary transition hover:text-blue-700"
        >
          {t("createAccount")}
        </Link>
      </p>
    </AuthLayout>
  );
}
