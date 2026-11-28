import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AuthChallenge, challengeSiteKey } from '../components/AuthChallenge';
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react';
import type { RecoveryCallback } from '../features/products/adminLink';
import { AuthRateLimitError } from '../features/products/authRateLimit';
import {
  catalogConfigured, redeemManualRecoveryLink, requestAdminRecovery, setAdminPassword,
  signIn, signOut, verifyEmailCode, type CatalogSession,
} from '../features/products/catalogApi';

const recoveryUrl = new URL('/admin?recuperar=1', window.location.origin).href;
const directRecovery = import.meta.env.VITE_DIRECT_RECOVERY === 'true';
const primary = 'ui-primary';
const secondary = 'ui-quiet-action';
const field = 'ui-field mt-1 block';
const label = 'block space-y-1 text-sm text-on-surface';

type Step = 'login' | 'request' | 'sent' | 'manual' | 'reset';
type AuthStep = 'login' | 'request';

export default function AccountForm({ initialRecovery, callback, onLogin, onRecoveryComplete, teamOnly = false, initialEmail }: {
  teamOnly?: boolean;
  initialEmail?: string;
  initialRecovery: boolean;
  callback: RecoveryCallback | null;
  onLogin: (session: CatalogSession) => void;
  onRecoveryComplete: () => void;
}) {
  const callbackToken = callback && 'token' in callback ? callback.token : '';
  const [step, setStep] = useState<Step>(() => callbackToken ? 'reset' : (initialRecovery || callback) ? 'request' : 'login');
  const [recoveryToken, setRecoveryToken] = useState(callbackToken);
  const [email, setEmail] = useState(() => { try { return initialEmail || localStorage.getItem('presente-doce:login-email') || ''; } catch { return ''; } });
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(callback && 'invalid' in callback ? 'Este link expirou ou já foi usado. Peça outro e-mail.' : '');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [captchaToken, setCaptchaToken] = useState('');
  const [challengeVersion, setChallengeVersion] = useState(0);
  const [blocked, setBlocked] = useState<Record<AuthStep, number>>({ login: 0, request: 0 });
  const [now, setNow] = useState(Date.now);
  const authInFlight = useRef(false);
  const active = useRef(false);
  const authStep: AuthStep = step === 'request' ? 'request' : 'login';
  const retrySeconds = Math.max(0, Math.ceil((blocked[authStep] - now) / 1000));
  const submitDisabled = busy || retrySeconds > 0 || Boolean(challengeSiteKey && !captchaToken);

  useEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);

  useEffect(() => {
    const until = Math.max(blocked.login, blocked.request);
    if (until <= now) return;
    const timer = window.setTimeout(() => setNow(Date.now()), Math.min(1000, until - now));
    return () => window.clearTimeout(timer);
  }, [blocked, now]);

  function rotateChallenge() {
    setCaptchaToken('');
    setChallengeVersion(value => value + 1);
  }

  function applyRateLimit(cause: unknown, operation: AuthStep) {
    if (!(cause instanceof AuthRateLimitError)) return false;
    const timestamp = Date.now();
    setNow(timestamp);
    setBlocked(current => ({ ...current, [operation]: timestamp + cause.retryAfter * 1000 }));
    setError(cause.message);
    return true;
  }

  function show(next: Step) {
    setError('');
    setNotice('');
    setStep(next);
    setCaptchaToken('');
  }

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitDisabled || authInFlight.current) return;
    authInFlight.current = true;
    setBusy(true);
    setError('');
    const password = new FormData(event.currentTarget).get('password');
    try {
      const session = await signIn(email.trim(), String(password ?? ''), captchaToken, !teamOnly);
      if (active.current) {
        try {
          if (remember) localStorage.setItem('presente-doce:login-email', email.trim());
          else localStorage.removeItem('presente-doce:login-email');
        } catch { /* Login also works when local storage is blocked. */ }
        onLogin({ ...session, persistent: remember });
      }
      else void signOut(session.token).catch(() => {});
    } catch (cause) {
      if (!applyRateLimit(cause, 'login')) setError(cause instanceof Error ? cause.message : 'Não foi possível entrar.');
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
    setError('');
    try {
      await requestAdminRecovery(email.trim(), recoveryUrl, captchaToken);
      show('sent');
    } catch (cause) {
      if (!applyRateLimit(cause, 'request')) setError('Não foi possível pedir outro e-mail agora. Aguarde e tente novamente.');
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
    const password = String(form.get('newPassword') ?? '');
    if (password.length < 12 || password !== form.get('confirmPassword')) {
      setError('Use pelo menos 12 caracteres e repita a mesma senha.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const token = recoveryToken || await redeemManualRecoveryLink(String(form.get('accessLink') ?? ''));
      setRecoveryToken(token);
      await setAdminPassword(token, password);
      await signOut(token, 'global').catch(() => {});
      setRecoveryToken('');
      onRecoveryComplete();
      show('login');
      setNotice('Senha redefinida. Entre com a nova senha.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível definir a senha.');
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
      const session = await verifyEmailCode(email.trim(), String(code), "recovery");
      if (!session) throw new Error("O código expirou ou é inválido.");
      setRecoveryToken(session.token);
      show("reset");
    } catch (cause) {
      if (!applyRateLimit(cause, "request")) setError("O código expirou ou é inválido. Peça outro código se for necessário.");
    } finally {
      authInFlight.current = false;
      setBusy(false);
    }
  }

  function restartRecovery() {
    if (recoveryToken) void signOut(recoveryToken).catch(() => {});
    setRecoveryToken('');
    onRecoveryComplete();
    show('request');
  }

  const emailField = (
    <label className={label}>
      E-mail
      <input name="email" type="email" required autoComplete="username" value={email} onChange={event => setEmail(event.target.value)} className={field} />
    </label>
  );
  const feedback = error && <p role="alert" className="module-error">{error}</p>;
  const authCheck = <>
    {retrySeconds === 0 && <AuthChallenge key={authStep + ':' + challengeVersion} onToken={setCaptchaToken} />}
    {retrySeconds > 0 && <p className="text-sm text-on-surface">Nova tentativa em {retrySeconds} s.</p>}
  </>;

  if (!catalogConfigured) return <p role="status">O acesso fica disponível quando a base de dados estiver ligada.</p>;

  if (step === 'request') return (
    <form onSubmit={sendRecovery} className="space-y-4">
      <p className="text-sm text-muted">Indique o e-mail da sua conta para receber um link de recuperação.</p>
      {emailField}
      {feedback}
      {authCheck}
      <div className="admin-actions">
        <button type="submit" className={primary} disabled={submitDisabled}>{busy ? 'A enviar…' : 'Enviar código'}</button>
        <button type="button" className={secondary} disabled={busy} onClick={() => show('login')}>Voltar a entrar</button>
      </div>
    </form>
  );

  if (step === 'sent') return (
    <form onSubmit={verifyCode} className="space-y-4">
      <h3 className="type-item">Confira o seu e-mail</h3>
      <p role="status" className="text-sm text-muted">Introduza o código de uso único enviado para {email}.</p>
      <label className={label}>Código do e-mail
        <input name="code" className={field} required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6,10}" />
      </label>
      {feedback}
      <div className="admin-actions">
        <button className={primary} disabled={busy || retrySeconds > 0}>Validar código</button>
        <button type="button" className={secondary} disabled={busy} onClick={() => show('request')}>Pedir novo código</button>
        {!directRecovery && teamOnly && <button type="button" className={secondary} onClick={() => show('manual')}>Usar link manualmente</button>}
      </div>
    </form>
  );
  if (step === 'reset' || step === 'manual') return (
    <form onSubmit={changePassword} className="space-y-4">
      <h3 className="type-item text-on-surface">Escolha uma nova senha</h3>
      {step === 'manual' && !recoveryToken && (
        <>
          <p className="text-sm text-muted">Copie o endereço do botão do e-mail e cole-o aqui antes de o abrir.</p>
          <label className={label}>Link de recuperação<input name="accessLink" type="password" required autoComplete="off" className={field} /></label>
        </>
      )}
      <label className={label}>Nova senha<input name="newPassword" type="password" required minLength={12} maxLength={64} autoComplete="new-password" className={field} /></label>
      <label className={label}>Confirmar senha<input name="confirmPassword" type="password" required minLength={12} maxLength={64} autoComplete="new-password" className={field} /></label>
      <p className="text-xs text-muted">Use pelo menos 12 caracteres.</p>
      {feedback}
      <div className="admin-actions">
        <button type="submit" className={primary} disabled={busy}>{busy ? 'A guardar…' : 'Guardar senha'}</button>
        <button type="button" className={secondary} disabled={busy} onClick={restartRecovery}>Pedir novo link</button>
      </div>
    </form>
  );

  return (
    <form onSubmit={login} className="admin-form">
      <section className="account-fields space-y-3">
        <label className={label}>E-mail
          <span className="account-input-frame">
            <Mail size={18} className="account-input-icon" aria-hidden="true" />
            <input name="email" type="email" required autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} className={field} />
          </span>
        </label>
        <div className="account-input-frame">
          <label className={label}>Senha
            <LockKeyhole size={18} className="account-input-icon" aria-hidden="true" />
            <input name="password" type={showPassword ? "text" : "password"} required autoComplete="current-password" className={field} />
          </label>
          <button type="button" className="account-password-toggle" aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"} aria-pressed={showPassword} onClick={() => setShowPassword((value) => !value)}>
            {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
          </button>
        </div>
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" checked={remember} onChange={event => setRemember(event.target.checked)} className="accent-primary" />
          Manter conectado
        </label>
      </section>
      {notice && <p role="status" className="text-sm text-on-surface">{notice}</p>}
      {feedback}
      {authCheck}
      <div className="account-submit">
        <button type="submit" className={primary + ' inline-flex items-center gap-2'} disabled={submitDisabled}>{busy ? "A entrar…" : "Entrar com e-mail"}<ArrowRight size={18} aria-hidden="true" /></button>
        <button type="button" className={secondary} disabled={busy} onClick={() => show('request')}>Esqueci a senha</button>
      </div>
    </form>
  );
}
