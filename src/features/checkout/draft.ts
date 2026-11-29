import { activeStoreId } from "../products/storeContext";

export type CheckoutDraft = {
  name: string;
  phone: string;
  email: string;
  birthDate: string;
  street: string;
  door: string;
  postalCode: string;
  city: string;
  complement: string;
  date: string;
  time: string;
  changeFor: string;
  fulfillment: "pickup" | "delivery";
  payment: "cash" | "mbway" | "wise";
  submittedSignature?: string;
  submittedCartKey?: string;
  submittedItems?: { cartId: string; quantity: number }[];
  intent?: {
    signature: string;
    key: string;
    owner: string;
    uncertain?: boolean;
  };
  receipt?: {
    order: {
      id: string;
      reference: number;
      total_cents: number;
      delivery_pending: boolean;
      delivery_cents: number;
      currency: string;
    };
    message: string;
    whatsapp_url: string;
  };
};
export function newCheckoutDraft(): CheckoutDraft {
  return {
    name: "",
    phone: "",
    email: "",
    birthDate: "",
    street: "",
    door: "",
    postalCode: "",
    city: "",
    complement: "",
    date: "",
    time: "",
    changeFor: "",
    fulfillment: "pickup",
    payment: "mbway",
  };
}
export function deliveryAddress(d: CheckoutDraft) {
  return [
    d.street.trim() + (d.door.trim() ? ", " + d.door.trim() : ""),
    [d.postalCode.trim(), d.city.trim()].filter(Boolean).join(" "),
    d.complement.trim(),
  ]
    .filter(Boolean)
    .join(" · ");
}

function draftKey() {
  return "presente-doce:checkout:" + activeStoreId();
}

export function readDraft(): CheckoutDraft {
  try {
    return {
      ...newCheckoutDraft(),
      ...JSON.parse(sessionStorage.getItem(draftKey()) || "{}"),
    };
  } catch {
    return newCheckoutDraft();
  }
}

export function storeDraft(draft: CheckoutDraft) {
  try {
    sessionStorage.setItem(draftKey(), JSON.stringify(draft));
  } catch {
    /* Storage may be disabled. */
  }
}
