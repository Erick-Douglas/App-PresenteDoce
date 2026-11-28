import type { View } from "../config/types";

export function WelcomeScreen({ onLogin, onNavigate }: { onLogin: () => void; onNavigate: (view: View) => void }) {
  return (
    <section className="welcome-entry">
      <img src="/app-icon-192.png" width={200} height={200} alt="Presente Doce" />
      <div className="welcome-actions">
        <button type="button" onClick={() => onNavigate("home")}>Vitrine de produtos</button>
        <button type="button" onClick={onLogin}>Acessar sua conta</button>
      </div>
    </section>
  );
}
