import { useEffect, useRef, useState, type FormEvent } from "react";
import { buyerSignupEnabled } from "../features/account/signup";
import { CheckoutAccount } from "./CheckoutAccount";
import type { CheckoutDraft } from "../features/checkout/draft";
import { newCheckoutDraft } from "../features/checkout/draft";
import { AuthChallenge, challengeSiteKey } from "../components/AuthChallenge";
import { ArrowRight, Eye, EyeOff, Mail, LockKeyhole } from "lucide-react";
import type { RecoveryCallback } from "../features/products/adminLink";
import { AuthRateLimitError } from "../features/products/authRateLimit";
import {
  catalogConfigured,
  redeemManualRecoveryLink,
  requestAdminRecovery,
  setAdminPassword,
  signIn,
  signOut,
  verifyEmailCode,
  type CatalogSession,
} from "../features/products/catalogApi";

const recoveryUrl = new URL("/admin?recuperar=1", window.location.origin).href;
const directRecovery = import.meta.env.VITE_DIRECT_RECOVERY === "true";
const primary = "ui-primary";
const secondary = "ui-quiet-action";
const field = "ui-field mt-1 block";
const label = "block space-y-1 text-sm text-on-surface";

type Step = "login" | "request" | "sent" | "manual" | "reset";
type AuthStep = "login" | "request";

export default function AccountForm({
  initialRecovery,
  callback,
  onLogin,
  onRecoveryComplete,
  teamOnly = false,
  initialEmail,
  onTitleChange,
  onRegisteredProfile,
}: {
  onRegisteredProfile?: (profile: CheckoutDraft) => void;
  onTitleChange?: (title: string) => void;
  teamOnly?: boolean;
  initialEmail?: string;
  initialRecovery: boolean;
  callback: RecoveryCallback | null;
  onLogin: (session: CatalogSession) => void;
  onRecoveryComplete: () => void;
}) {
  const [registering, setRegistering] = useState(false);
  const callbackToken = callback && "token" in callback ? callback.token : "";
  const [step, setStep] = useState<Step>(() =>
    callbackToken ? "reset" : initialRecovery || callback ? "request" : "login",
  );
  const [recoveryToken, setRecoveryToken] = useState(callbackToken);
  const [email, setEmail] = useState(() => {
    try {
      return (
        initialEmail || localStorage.getItem("presente-doce:login-email") || ""
      );
    } catch {
      return "";
    }
  });
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(
    callback && "invalid" in callback
      ? "Este link expirou ou já foi usado. Peça outro e-mail."
      : "",
  );
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [captchaToken, setCaptchaToken] = useState("");
  const [challengeVersion, setChallengeVersion] = useState(0);
  const [blocked, setBlocked] = useState<Record<AuthStep, number>>({
    login: 0,
    request: 0,
  });
  const [now, setNow] = useState(Date.now);
  const authInFlight = useRef(false);
  const active = useRef(false);
  const authStep: AuthStep = step === "request" ? "request" : "login";
  const retrySeconds = Math.max(0, Math.ceil((blocked[authStep] - now) / 1000));
  const submitDisabled =
    busy || retrySeconds > 0 || Boolean(challengeSiteKey && !captchaToken);

  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);

  useEffect(() => {
    const until = Math.max(blocked.login, blocked.request);
    if (until <= now) return;
    const timer = window.setTimeout(
      () => setNow(Date.now()),
      Math.min(1000, until - now),
    );
    return () => window.clearTimeout(timer);
  }, [blocked, now]);

  function rotateChallenge() {
    setCaptchaToken("");
    setChallengeVersion((value) => value + 1);
  }

  function applyRateLimit(cause: unknown, operation: AuthStep) {
    if (!(cause instanceof AuthRateLimitError)) return false;
    const timestamp = Date.now();
    setNow(timestamp);
    setBlocked((current) => ({
      ...current,
      [operation]: timestamp + cause.retryAfter * 1000,
    }));
    setError(cause.message);
    return true;
  }

  function show(next: Step) {
    setError("");
    setNotice("");
    setStep(next);
    setCaptchaToken("");
  }

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitDisabled || authInFlight.current) return;
    authInFlight.current = true;
    setBusy(true);
    setError("");
    const password = new FormData(event.currentTarget).get("password");
    try {
      const session = await signIn(
        email.trim(),
        String(password ?? ""),
        captchaToken,
        !teamOnly,
      );
      if (active.current) {
        try {
          if (remember)
            localStorage.setItem("presente-doce:login-email", email.trim());
          else localStorage.removeItem("presente-doce:login-email");
        } catch {
          /* Login also works when local storage is blocked. */
        }
        onLogin({ ...session, persistent: remember });
      } else void signOut(session.token).catch(() => {});
    } catch (cause) {
      if (!applyRateLimit(cause, "login"))
        setError(
          cause instanceof Error ? cause.message : "Não foi possível entrar.",
        );
    } finally {
      authInFlight.current = false;
      rotateChallenge();
      setBusy(false);
    }
  }

  async function sendRecovery(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitDisabled || authInFlight.current) return;
    authInFlight.current = true;
    setBusy(true);
    setError("");
    try {
      await requestAdminRecovery(email.trim(), recoveryUrl, captchaToken);
      show("sent");
    } catch (cause) {
      if (!applyRateLimit(cause, "request"))
        setError(
          "Não foi possível pedir outro e-mail agora. Aguarde e tente novamente.",
        );
    } finally {
      authInFlight.current = false;
      rotateChallenge();
      setBusy(false);
    }
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const password = String(form.get("newPassword") ?? "");
    if (password.length < 12 || password !== form.get("confirmPassword")) {
      setError("Use pelo menos 12 caracteres e repita a mesma senha.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const token =
        recoveryToken ||
        (await redeemManualRecoveryLink(String(form.get("accessLink") ?? "")));
      setRecoveryToken(token);
      await setAdminPassword(token, password);
      await signOut(token, "global").catch(() => {});
      setRecoveryToken("");
      onRecoveryComplete();
      show("login");
      setNotice("Senha redefinida. Entre com a nova senha.");
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Não foi possível definir a senha.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function verifyCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (authInFlight.current) return;
    const code = new FormData(event.currentTarget).get("code");
    authInFlight.current = true;
    setBusy(true);
    setError("");
    try {
      const session = await verifyEmailCode(
        email.trim(),
        String(code),
        "recovery",
      );
      if (!session) throw new Error("O código expirou ou é inválido.");
      setRecoveryToken(session.token);
      show("reset");
    } catch (cause) {
      if (!applyRateLimit(cause, "request"))
        setError(
          "O código expirou ou é inválido. Peça outro código se for necessário.",
        );
    } finally {
      authInFlight.current = false;
      setBusy(false);
    }
  }

  function restartRecovery() {
    if (recoveryToken) void signOut(recoveryToken).catch(() => {});
    setRecoveryToken("");
    onRecoveryComplete();
    show("request");
  }

  const emailField = (
    <label className={label}>
      E-mail
      <input
        name="email"
        type="email"
        required
        autoComplete="username"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        className={field}
      />
    </label>
  );
  const feedback = error && (
    <p role="alert" className="module-error">
      {error}
    </p>
  );
  const authCheck = (
    <>
      {retrySeconds === 0 && (
        <AuthChallenge
          key={authStep + ":" + challengeVersion}
          onToken={setCaptchaToken}
        />
      )}
      {retrySeconds > 0 && (
        <p className="text-sm text-on-surface">
          Nova tentativa em {retrySeconds} s.
        </p>
      )}
    </>
  );

  function registration(value: boolean) {
    setRegistering(value);
    onTitleChange?.(value ? "Criar conta" : "Login");
  }
  if (registering)
    return (
      <CheckoutAccount
        standalone
        draft={newCheckoutDraft()}
        onReady={(session, profile) => {
          onRegisteredProfile?.(profile);
          onLogin(session);
        }}
        onLogin={(value) => {
          setEmail(value);
          registration(false);
        }}
        onBack={() => registration(false)}
      />
    );

  if (!catalogConfigured)
    return (
      <p role="status">
        O acesso fica disponível quando a base de dados estiver ligada.
      </p>
    );

  if (step === "request")
    return (
      <form onSubmit={sendRecovery} className="space-y-4">
        <p className="text-sm text-muted">
          Indique o e-mail da sua conta para receber um link de recuperação.
        </p>
        {emailField}
        {feedback}
        {authCheck}
        <div className="admin-actions">
          <button type="submit" className={primary} disabled={submitDisabled}>
            {busy ? "A enviar…" : "Enviar código"}
          </button>
          <button
            type="button"
            className={secondary}
            disabled={busy}
            onClick={() => show("login")}
          >
            Voltar a entrar
          </button>
        </div>
      </form>
    );

  if (step === "sent")
    return (
      <form onSubmit={verifyCode} className="space-y-4">
        <h3 className="type-item">Confira o seu e-mail</h3>
        <p role="status" className="text-sm text-muted">
          Introduza o código de uso único enviado para {email}.
        </p>
        <label className={label}>
          Código do e-mail
          <input
            name="code"
            className={field}
            required
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6,10}"
          />
        </label>
        {feedback}
        <div className="admin-actions">
          <button className={primary} disabled={busy || retrySeconds > 0}>
            Validar código
          </button>
          <button
            type="button"
            className={secondary}
            disabled={busy}
            onClick={() => show("request")}
          >
            Pedir novo código
          </button>
          {!directRecovery && teamOnly && (
            <button
              type="button"
              className={secondary}
              onClick={() => show("manual")}
            >
              Usar link manualmente
            </button>
          )}
        </div>
      </form>
    );
  if (step === "reset" || step === "manual")
    return (
      <form onSubmit={changePassword} className="space-y-4">
        <h3 className="type-item text-on-surface">Escolha uma nova senha</h3>
        {step === "manual" && !recoveryToken && (
          <>
            <p className="text-sm text-muted">
              Copie o endereço do botão do e-mail e cole-o aqui antes de o
              abrir.
            </p>
            <label className={label}>
              Link de recuperação
              <input
                name="accessLink"
                type="password"
                required
                autoComplete="off"
                className={field}
              />
            </label>
          </>
        )}
        <label className={label}>
          Nova senha
          <input
            name="newPassword"
            type="password"
            required
            minLength={12}
            maxLength={64}
            autoComplete="new-password"
            className={field}
          />
        </label>
        <label className={label}>
          Confirmar senha
          <input
            name="confirmPassword"
            type="password"
            required
            minLength={12}
            maxLength={64}
            autoComplete="new-password"
            className={field}
          />
        </label>
        <p className="text-xs text-muted">Use pelo menos 12 caracteres.</p>
        {feedback}
        <div className="admin-actions">
          <button type="submit" className={primary} disabled={busy}>
            {busy ? "A guardar…" : "Guardar senha"}
          </button>
          <button
            type="button"
            className={secondary}
            disabled={busy}
            onClick={restartRecovery}
          >
            Pedir novo link
          </button>
        </div>
      </form>
    );

  return (
    <form onSubmit={login} className="login-form">
      <label className="module-field">
        E-mail
        <span className="login-input">
          <Mail size={20} aria-hidden="true" />
          <input
            name="email"
            type="email"
            required
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </span>
      </label>
      <label className="module-field">
        Senha
        <span className="login-input">
          <LockKeyhole size={20} aria-hidden="true" />
          <input
            name="password"
            type={showPassword ? "text" : "password"}
            required
            autoComplete="current-password"
          />
          <button
            type="button"
            className="login-eye"
            aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
            aria-pressed={showPassword}
            onClick={() => setShowPassword((v) => !v)}
          >
            {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
        </span>
      </label>
      <label className="login-remember">
        <input
          type="checkbox"
          checked={remember}
          onChange={(e) => setRemember(e.target.checked)}
        />
        Manter conectado
      </label>
      {notice && <p role="status">{notice}</p>}
      {feedback}
      {authCheck}
      <button
        type="submit"
        aria-label="Entrar com e-mail"
        className="ui-primary login-continue"
        disabled={submitDisabled}
      >
        {busy ? "A entrar…" : "Continue"}
        <ArrowRight size={24} aria-hidden="true" />
      </button>
      <button
        type="button"
        className="login-forgot"
        disabled={busy}
        onClick={() => show("request")}
      >
        Esqueceu sua senha?
      </button>
      {!teamOnly && (
        <>
          <div className="login-divider">
            <span>ou</span>
          </div>
          <button
            type="button"
            className="social-signin"
            disabled
            aria-describedby="social-unavailable"
          >
            <svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true">
              <path
                fill="currentColor"
                d="M17.1 12.3c0-2 1.7-3 1.8-3.1-1-1.5-2.6-1.7-3.2-1.7-1.4-.2-2.7.8-3.4.8-.7 0-1.8-.8-2.9-.7-1.5 0-2.9.9-3.7 2.2-1.6 2.8-.4 7 1.1 9.2.7 1.1 1.6 2.2 2.8 2.2 1.1 0 1.6-.7 3-.7s1.8.7 3 .6c1.2 0 2-1.1 2.7-2.2.9-1.3 1.3-2.6 1.3-2.7-.1 0-2.5-1-2.5-3.9ZM14.9 6c.6-.8 1-1.8.9-2.8-.9 0-2 .6-2.7 1.3-.6.7-1.1 1.8-1 2.8 1 .1 2.1-.5 2.8-1.3Z"
              />
            </svg>
            Continuar com Apple
          </button>
          <button
            type="button"
            className="social-signin"
            disabled
            aria-describedby="social-unavailable"
          >
            <span className="google-mark" aria-hidden="true">
              G
            </span>
            Continuar com Google
          </button>
          <p id="social-unavailable" className="social-unavailable">
            Google e Apple estarão disponíveis em breve.
          </p>
          {buyerSignupEnabled && (
            <div className="login-create">
              <span>É novo aqui?</span>
              <button type="button" onClick={() => registration(true)}>
                Criar conta
              </button>
            </div>
          )}
        </>
      )}
    </form>
  );
}
