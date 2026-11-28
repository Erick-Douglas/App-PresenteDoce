import { buyerSignupEnabled } from "../features/account/signup";
import { useState, type FormEvent } from "react";
import { AuthChallenge, challengeSiteKey } from "../components/AuthChallenge";
import {
  createBuyerAccount,
  resendSignupCode,
  verifyEmailCode,
  type CatalogSession,
} from "../features/products/catalogApi";
import { AuthRateLimitError } from "../features/products/authRateLimit";
import type { CheckoutDraft } from "../features/checkout/draft";

export function CheckoutAccount({
  draft,
  onReady,
  onLogin,
  onBack,
  standalone = false,
}: {
  standalone?: boolean;
  draft: CheckoutDraft;
  onReady: (session: CatalogSession, profile: CheckoutDraft) => void;
  onLogin: (email: string) => void;
  onBack: () => void;
}) {
  const [profile, setProfile] = useState(draft);
  const [email, setEmail] = useState(draft.email);
  const [birthDate, setBirthDate] = useState(draft.birthDate);
  const metadata = {
    display_name: profile.name.trim(),
    phone: profile.phone.trim(),
    delivery_address: {
      street: profile.street.trim(),
      number: profile.door.trim(),
      postal_code: profile.postalCode.trim(),
      city: profile.city.trim(),
      complement: profile.complement.trim(),
    },
  };

  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [captcha, setCaptcha] = useState("");
  const [challenge, setChallenge] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [retryAt, setRetryAt] = useState(0);

  async function run(action: () => Promise<void>, needsCaptcha: boolean) {
    if (
      !buyerSignupEnabled ||
      busy ||
      Date.now() < retryAt ||
      (needsCaptcha && challengeSiteKey && !captcha)
    )
      return;
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (cause) {
      if (cause instanceof AuthRateLimitError)
        setRetryAt(Date.now() + cause.retryAfter * 1000);
      setError(
        cause instanceof Error ? cause.message : "Não foi possível continuar.",
      );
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
      if (
        !confirming &&
        (!profile.name.trim() ||
          !/^[+0-9 ()-]{6,30}$/.test(profile.phone.trim()))
      )
        throw new Error("Preencha o nome e um WhatsApp válido.");
      const session = confirming
        ? await verifyEmailCode(address, String(form.get("code")), "signup")
        : await createBuyerAccount(
            address,
            String(form.get("password")),
            captcha,
            metadata,
          );
      if (session) {
        onReady(
          { ...session, persistent: true },
          { ...profile, email: address, birthDate },
        );
      } else if (confirming) {
        throw new Error("O código expirou ou é inválido. Peça outro código.");
      } else {
        setConfirming(true);
        setNotice(
          "Confirme a conta pelo e-mail. Se recebeu um código, introduza-o abaixo; se recebeu um link, abra-o e depois escolha Já tenho conta.",
        );
      }
    }, !confirming);
  }

  return (
    <form className="grid gap-4" onSubmit={submit}>
      {standalone ? (
        <>
          <label className="module-field">
            Nome
            <input
              name="name"
              className="ui-field"
              required
              maxLength={100}
              autoComplete="name"
              readOnly={confirming}
              value={profile.name}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
            />
          </label>
          <label className="module-field">
            WhatsApp
            <input
              name="phone"
              className="ui-field"
              type="tel"
              required
              pattern="[+0-9 ()-]{6,30}"
              maxLength={30}
              autoComplete="tel"
              readOnly={confirming}
              value={profile.phone}
              onChange={(e) =>
                setProfile({ ...profile, phone: e.target.value })
              }
            />
          </label>
        </>
      ) : (
        <p className="text-sm text-muted">
          {profile.name} · {profile.phone}
        </p>
      )}
      <label className="module-field">
        E-mail
        <input
          className="ui-field"
          name="email"
          type="email"
          required
          autoComplete="email"
          readOnly={confirming}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </label>
      {confirming ? (
        <label className="module-field">
          Código do e-mail
          <input
            className="ui-field"
            name="code"
            required
            autoComplete="one-time-code"
            inputMode="numeric"
            pattern="[0-9]{6,10}"
          />
        </label>
      ) : (
        <>
          <label className="module-field">
            Data de nascimento (opcional)
            <input
              className="ui-field"
              type="date"
              max={new Date().toISOString().slice(0, 10)}
              autoComplete="bday"
              value={birthDate}
              onChange={(event) => setBirthDate(event.target.value)}
            />
          </label>
          <label className="module-field">
            Palavra-passe
            <input
              className="ui-field"
              name="password"
              type="password"
              required
              minLength={12}
              maxLength={64}
              autoComplete="new-password"
            />
          </label>
        </>
      )}
      {draft.fulfillment === "delivery" && (
        <p className="text-sm text-muted">
          Entrega em {draft.street}, {draft.door} · {draft.postalCode}{" "}
          {draft.city}
        </p>
      )}
      {standalone && !confirming && (
        <fieldset className="registration-address">
          <legend>Morada</legend>
          {(
            [
              { key: "street", label: "Rua", auto: "address-line1" },
              { key: "door", label: "Número", auto: "address-line2" },
              {
                key: "postalCode",
                label: "Código postal",
                auto: "postal-code",
              },
              { key: "city", label: "Localidade", auto: "address-level2" },
            ] as const
          ).map((f) => (
            <label className="module-field" key={f.key}>
              {f.label}
              <input
                className="ui-field"
                required
                maxLength={160}
                autoComplete={f.auto}
                value={profile[f.key]}
                onChange={(e) =>
                  setProfile({ ...profile, [f.key]: e.target.value })
                }
              />
            </label>
          ))}
        </fieldset>
      )}
      {!buyerSignupEnabled && (
        <p role="status" className="form-notice">
          O cadastro de clientes estará disponível em breve. Se já tem conta,
          pode entrar abaixo.
        </p>
      )}
      {buyerSignupEnabled && (
        <AuthChallenge key={challenge} onToken={setCaptcha} />
      )}
      {notice && <p role="status">{notice}</p>}
      {error && (
        <p role="alert" className="module-error">
          {error}
        </p>
      )}
      <button
        className="ui-primary"
        disabled={
          !buyerSignupEnabled ||
          busy ||
          (!confirming && !!challengeSiteKey && !captcha)
        }
      >
        {busy
          ? "A validar…"
          : confirming
            ? standalone
              ? "Validar código"
              : "Validar código e finalizar"
            : standalone
              ? "Criar conta"
              : "Confirmar e finalizar"}
      </button>
      {confirming && (
        <button
          type="button"
          className="ui-secondary"
          disabled={
            !buyerSignupEnabled || busy || (!!challengeSiteKey && !captcha)
          }
          onClick={() =>
            void run(async () => {
              await resendSignupCode(email.trim(), captcha);
              setNotice(
                "Se o endereço estiver por confirmar, receberá um novo código.",
              );
            }, true)
          }
        >
          Reenviar código
        </button>
      )}
      <button
        type="button"
        className="ui-quiet-action"
        disabled={busy}
        onClick={() => onLogin(email)}
      >
        Já tenho conta
      </button>
      <button
        type="button"
        className="ui-quiet-action"
        disabled={busy}
        onClick={onBack}
      >
        {standalone ? "Voltar ao login" : "Voltar às opções"}
      </button>
    </form>
  );
}
