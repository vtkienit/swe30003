import { useState } from "react";
import {
  AlertCircle,
  ClipboardCheck,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  Mail,
  PackagePlus,
  Route,
  ShieldCheck,
  UserRound,
  UserRoundPlus,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import AuthLayout from "../components/AuthLayout";
import { API_URL } from "../config/api";
import { useLanguage } from "../contexts/LanguageContext";

type RegisterForm = {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
};

type RegisterErrors = Partial<RegisterForm>;

type RegisterResponse = {
  id: number;
  name: string;
  email: string;
  role: string;
};

type ApiErrorResponse = {
  message?: string;
};

export default function Register() {
  const navigate = useNavigate();
  const { t } = useLanguage();

  const [form, setForm] = useState<RegisterForm>({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [apiError, setApiError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target;

    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
    setApiError("");
  };

  const validate = () => {
    const nextErrors: RegisterErrors = {};

    if (!form.name.trim()) {
      nextErrors.name = t("registerNameRequired");
    } else if (form.name.trim().length < 2) {
      nextErrors.name = t("registerNameMinLength");
    }

    if (!form.email.trim()) {
      nextErrors.email = t("registerEmailRequired");
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = t("registerEmailInvalid");
    }

    if (!form.password) {
      nextErrors.password = t("registerPasswordRequired");
    } else if (form.password.length < 4) {
      nextErrors.password = t("registerPasswordMinLength");
    }

    if (!form.confirmPassword) {
      nextErrors.confirmPassword = t("registerConfirmPasswordRequired");
    } else if (form.confirmPassword !== form.password) {
      nextErrors.confirmPassword = t("registerPasswordNotMatch");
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
      const response = await fetch(`${API_URL}/api/users/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as
        | RegisterResponse
        | ApiErrorResponse;

      if (!response.ok) {
        const message = (data as ApiErrorResponse).message;
        throw new Error(
          message === "Email already exists"
            ? t("registerEmailAlreadyExists")
            : message || t("registerFailed"),
        );
      }

      navigate("/login", {
        replace: true,
        state: {
          registered: true,
          email: (data as RegisterResponse).email,
        },
      });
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
      pageTitle={t("register")}
      badge={t("registerBadge")}
      title={t("registerHeroTitle1")}
      highlightedTitle={t("registerHeroTitle2")}
      description={t("registerHeroDesc")}
      features={[
        {
          icon: <PackagePlus size={21} />,
          title: t("registerFeatureChatTitle"),
          description: t("registerFeatureChatDesc"),
        },
        {
          icon: <Route size={21} />,
          title: t("registerFeatureFastTitle"),
          description: t("registerFeatureFastDesc"),
        },
        {
          icon: <ShieldCheck size={21} />,
          title: t("registerFeatureSafeTitle"),
          description: t("registerFeatureSafeDesc"),
        },
        {
          icon: <ClipboardCheck size={21} />,
          title: t("registerFeatureSimpleTitle"),
          description: t("registerFeatureSimpleDesc"),
        },
      ]}
    >
      <div className="mb-7">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">
          SmartFM
        </p>
        <h1 className="mt-3 text-4xl font-semibold tracking-[-0.035em] text-text">
          {t("signup")}
        </h1>
        <p className="mt-3 leading-7 text-text-secondary">
          {t("registerFormDesc")}
        </p>
      </div>

      {apiError && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <span>{apiError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <AuthInput
          id="register-name"
          name="name"
          type="text"
          label={t("name")}
          placeholder={t("registerNamePlaceholder")}
          autoComplete="name"
          value={form.name}
          error={errors.name}
          onChange={handleChange}
          icon={<UserRound size={19} />}
        />

        <AuthInput
          id="register-email"
          name="email"
          type="email"
          label={t("email")}
          placeholder={t("registerEmailPlaceholder")}
          autoComplete="email"
          value={form.email}
          error={errors.email}
          onChange={handleChange}
          icon={<Mail size={19} />}
        />

        <PasswordInput
          id="register-password"
          name="password"
          label={t("password")}
          placeholder={t("registerPasswordPlaceholder")}
          autoComplete="new-password"
          value={form.password}
          error={errors.password}
          showPassword={showPassword}
          onToggle={() => setShowPassword((current) => !current)}
          showLabel={t("registerShowPassword")}
          hideLabel={t("registerHidePassword")}
          onChange={handleChange}
        />

        <PasswordInput
          id="register-confirm-password"
          name="confirmPassword"
          label={t("confirmPassword")}
          placeholder={t("registerConfirmPasswordPlaceholder")}
          autoComplete="new-password"
          value={form.confirmPassword}
          error={errors.confirmPassword}
          showPassword={showConfirmPassword}
          onToggle={() => setShowConfirmPassword((current) => !current)}
          showLabel={t("registerShowConfirmPassword")}
          hideLabel={t("registerHideConfirmPassword")}
          onChange={handleChange}
        />

        <div className="flex items-center gap-2 rounded-xl bg-blue-50 px-4 py-3 text-sm text-blue-900">
          <UserRoundPlus size={17} className="shrink-0 text-blue-600" />
          <span>{t("registerCustomerNote")}</span>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3.5 font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isSubmitting && <LoaderCircle size={19} className="animate-spin" />}
          {isSubmitting ? t("creatingAccount") : t("createAccount")}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-text-secondary">
        {t("alreadyHaveAccount")}{" "}
        <Link
          to="/login"
          className="font-semibold text-primary transition hover:text-blue-700"
        >
          {t("login")}
        </Link>
      </p>
    </AuthLayout>
  );
}

type AuthInputProps = {
  id: string;
  name: string;
  type: string;
  label: string;
  placeholder: string;
  autoComplete: string;
  value: string;
  error?: string;
  icon: React.ReactNode;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
};

function AuthInput({
  id,
  name,
  type,
  label,
  placeholder,
  autoComplete,
  value,
  error,
  icon,
  onChange,
}: AuthInputProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold">
        {label}
      </label>
      <div
        className={`flex items-center gap-3 rounded-xl border bg-bg px-4 py-3 transition focus-within:ring-4 focus-within:ring-blue-500/10 ${
          error
            ? "border-red-400 focus-within:border-red-500"
            : "border-border focus-within:border-primary"
        }`}
      >
        <span className="shrink-0 text-text-tertiary">{icon}</span>
        <input
          id={id}
          name={name}
          type={type}
          autoComplete={autoComplete}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className="w-full bg-transparent text-base text-text outline-none placeholder:text-text-tertiary"
        />
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-2 text-sm font-medium text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

type PasswordInputProps = Omit<AuthInputProps, "type" | "icon"> & {
  showPassword: boolean;
  showLabel: string;
  hideLabel: string;
  onToggle: () => void;
};

function PasswordInput({
  id,
  name,
  label,
  placeholder,
  autoComplete,
  value,
  error,
  showPassword,
  showLabel,
  hideLabel,
  onToggle,
  onChange,
}: PasswordInputProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold">
        {label}
      </label>
      <div
        className={`flex items-center gap-3 rounded-xl border bg-bg px-4 py-3 transition focus-within:ring-4 focus-within:ring-blue-500/10 ${
          error
            ? "border-red-400 focus-within:border-red-500"
            : "border-border focus-within:border-primary"
        }`}
      >
        <LockKeyhole size={19} className="shrink-0 text-text-tertiary" />
        <input
          id={id}
          name={name}
          type={showPassword ? "text" : "password"}
          autoComplete={autoComplete}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className="w-full bg-transparent text-base text-text outline-none placeholder:text-text-tertiary"
        />
        <button
          type="button"
          onClick={onToggle}
          className="shrink-0 text-text-tertiary transition hover:text-primary"
          aria-label={showPassword ? hideLabel : showLabel}
        >
          {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
        </button>
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-2 text-sm font-medium text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
