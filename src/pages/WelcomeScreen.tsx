import type { View } from "../config/types";

export function WelcomeScreen({ onNavigate, onLogin }: {
  onNavigate: (view: View) => void;
  onLogin: () => void;
}) {
  return (
    <section className="mvp-welcome">
      <img src="/app-icon-192.png" alt="Presente Doce" width={144} height={144} />
      <div>
        <button className="ui-primary" type="button" onClick={() => onNavigate("home")}>Vitrine de produtos</button>
        <button className="ui-secondary" type="button" onClick={onLogin}>Acessar sua conta</button>
      </div>
    </section>
  );
}
