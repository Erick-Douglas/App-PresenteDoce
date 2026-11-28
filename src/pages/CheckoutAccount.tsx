import { useState, type FormEvent } from "react";
import { AuthChallenge, challengeSiteKey } from "../components/AuthChallenge";
import { createBuyerAccount, resendSignupCode, verifyEmailCode, type CatalogSession } from "../features/products/catalogApi";
import { AuthRateLimitError } from "../features/products/authRateLimit";
import type { CheckoutDraft } from "../features/checkout/draft";

export function CheckoutAccount({ draft, onReady, onLogin, onBack }: {
  draft: CheckoutDraft;
  onReady: (session: CatalogSession, profile: CheckoutDraft) => void;
  onLogin: (email: string) => void;
  onBack: () => void;
}) {
  const [email, setEmail] = useState(draft.email);
  const [birthDate, setBirthDate] = useState(draft.birthDate);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [captcha, setCaptcha] = useState("");
  const [challenge, setChallenge] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [retryAt, setRetryAt] = useState(0);

  async function run(action: () => Promise<void>, needsCaptcha: boolean) {
    if (busy || Date.now() < retryAt || (needsCaptcha && challengeSiteKey && !captcha)) return;
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (cause) {
      if (cause instanceof AuthRateLimitError) setRetryAt(Date.now() + cause.retryAfter * 1000);
      setError(cause instanceof Error ? cause.message : "Não foi possível continuar.");
    } finally {
      setBusy(false);
      setCaptcha("");
      setChallenge((value) => value + 1);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await run(async () => {
      const address = email.trim();
      const session = confirming
        ? await verifyEmailCode(address, String(form.get("code")), "signup")
        : await createBuyerAccount(address, String(form.get("password")), captcha);
      if (session) {
        onReady({ ...session, persistent: true }, { ...draft, email: address, birthDate });
      } else if (confirming) {
        throw new Error("O código expirou ou é inválido. Peça outro código.");
      } else {
        setConfirming(true);
        setNotice("Consulte o e-mail para validar o código. Se já tem conta, pode entrar.");
      }
    }, !confirming);
  }

  return (
    <form className="grid gap-4" onSubmit={submit}>
      <p className="text-sm text-muted">{draft.name} · {draft.phone}</p>
      <label className="module-field">
        E-mail
        <input className="ui-field" name="email" type="email" required autoComplete="email" readOnly={confirming} value={email} onChange={(event) => setEmail(event.target.value)} />
      </label>
      {confirming ? (
        <label className="module-field">
          Código do e-mail
          <input className="ui-field" name="code" required autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6,10}" />
        </label>
      ) : (
        <>
          <label className="module-field">
            Data de nascimento (opcional)
            <input className="ui-field" type="date" max={new Date().toISOString().slice(0, 10)} autoComplete="bday" value={birthDate} onChange={(event) => setBirthDate(event.target.value)} />
          </label>
          <label className="module-field">
            Palavra-passe
            <input className="ui-field" name="password" type="password" required minLength={12} maxLength={64} autoComplete="new-password" />
          </label>
        </>
      )}
      {draft.fulfillment === "delivery" && (
        <p className="text-sm text-muted">Entrega em {draft.street}, {draft.door} · {draft.postalCode} {draft.city}</p>
      )}
      <AuthChallenge key={challenge} onToken={setCaptcha} />
      {notice && <p role="status">{notice}</p>}
      {error && <p role="alert" className="module-error">{error}</p>}
      <button className="ui-primary" disabled={busy || (!confirming && !!challengeSiteKey && !captcha)}>
        {busy ? "A validar…" : confirming ? "Validar código e finalizar" : "Confirmar e finalizar"}
      </button>
      {confirming && (
        <button type="button" className="ui-secondary" disabled={busy || (!!challengeSiteKey && !captcha)} onClick={() => void run(async () => {
          await resendSignupCode(email.trim(), captcha);
          setNotice("Se o endereço estiver por confirmar, receberá um novo código.");
        }, true)}>Reenviar código</button>
      )}
      <button type="button" className="ui-quiet-action" disabled={busy} onClick={() => onLogin(email)}>Já tenho conta</button>
      <button type="button" className="ui-quiet-action" disabled={busy} onClick={onBack}>Voltar às opções</button>
    </form>
  );
}
