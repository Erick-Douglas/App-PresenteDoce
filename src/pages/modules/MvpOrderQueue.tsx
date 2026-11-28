import { useState } from "react";
import { Panel } from "../../components/ModuleUI";
import { formatEuros } from "../../features/checkout/order";
import { storeAction } from "../../features/platform/api";
import type { Snapshot } from "../../features/platform/types";

const statuses: Record<string, string> = {
  pending: "Aguardando confirmação da loja", confirmed: "Confirmado",
  production: "Em produção", ready: "Pronto", completed: "Concluído",
  canceled: "Cancelado", expired: "Reserva expirada",
};

export function MvpOrderQueue({ data, token }: { data: Snapshot; token: string }) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState("");
  const [photo, setPhoto] = useState<{ item: string; slot: number; url: string } | null>(null);
  const [error, setError] = useState("");
  const order = data.orders.find((entry) => entry.id === selected);
  const orders = data.orders.filter((entry) => String(entry.reference).includes(query.trim().replace(/^#/, "")));

  async function loadPhoto(orderId: string, itemId: string, slot: number) {
    setError("");
    try {
      const result = await storeAction<{ url: string }>("reference.read", { orderId, itemId, slot }, token);
      setPhoto({ item: itemId, slot, url: result.url });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível abrir a foto.");
    }
  }

  return (
    <div className="admin-form">
      <Panel title="Encomendas">
        <label className="module-field">Referência
          <input className="ui-field" inputMode="numeric" value={query} onChange={(event) => setQuery(event.target.value)} />
        </label>
        {orders.length ? orders.map((entry) => (
          <button type="button" key={entry.id} className="ui-secondary" aria-pressed={entry.id === selected} onClick={() => {
            setSelected(entry.id); setPhoto(null); setError("");
          }}>#{entry.reference} · {entry.customer_snapshot.name} · {statuses[entry.status] || entry.status}</button>
        )) : <p>Nenhuma encomenda encontrada.</p>}
      </Panel>
      {order && <Panel title={"Pedido #" + order.reference} focusOnOpen>
        <p>{statuses[order.status] || order.status}</p>
        <p>{order.fulfillment === "delivery" ? "Entrega" : "Recolha"} · {order.delivery_date} {order.delivery_time}</p>
        <p>{order.customer_snapshot.name} · {order.customer_snapshot.phone}</p>
        {order.fulfillment === "delivery" && <p>{order.customer_snapshot.address}</p>}
        <p>{order.delivery_pending ? "Subtotal" : "Total"} · {formatEuros(order.total_cents / 100)}</p>
        {order.fulfillment === "delivery" && <p>Taxa · {order.delivery_pending ? "A combinar" : formatEuros(order.delivery_cents / 100)}</p>}
        {data.items.filter((item) => item.order_id === order.id).map((item) => {
          const labels = Array.isArray(item.configuration.option_labels)
            ? item.configuration.option_labels as { title: string; options: { label: string }[] }[] : [];
          const references = item.configuration.references as { text?: string; photos?: { slot: number }[] } | undefined;
          return <article className="module-inset grid gap-2" key={item.id}>
            <strong>{item.quantity} × {item.snapshot.name} {item.option_key} · {formatEuros(item.unit_cents * item.quantity / 100)}</strong>
            {labels.map((group, index) => <p key={index}>{group.title} · {group.options.map((option) => option.label).join(", ")}</p>)}
            {Object.entries(item.configuration).filter(([key, value]) => value && !["selections","option_labels","references"].includes(key)).map(([key,value]) => <p key={key}>{key === "observations" ? "Observações" : key} · {String(value)}</p>)}
            {references?.text && <p>Referência · {references.text}</p>}
            {references?.photos?.map(({slot}) => <div key={slot}>
              <button type="button" className="ui-secondary" onClick={() => void loadPhoto(order.id, item.id, slot)}>Abrir foto {slot}</button>
              {photo?.item === item.id && photo.slot === slot && <img className="mt-2 max-h-60 rounded-lg" src={photo.url} alt={"Foto de referência " + slot} />}
            </div>)}
          </article>;
        })}
        {error && <p role="alert" className="module-error">{error}</p>}
      </Panel>}
    </div>
  );
}
