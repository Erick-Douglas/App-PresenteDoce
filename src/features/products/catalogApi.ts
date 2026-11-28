import type { Product, ProductOrderMode } from "../../config/types";
import { readManualRecoveryToken } from "./adminLink";
import { AuthRateLimitError, authRetryAfter } from "./authRateLimit";
import { validateProductImage } from "./productImage";
import { activeStoreId } from "./storeContext";
import type { StorePresentation } from "./storePresentation";

const configuredUrl = String(
  import.meta.env.VITE_CATALOG_SUPABASE_URL ??
    import.meta.env.VITE_SUPABASE_URL ??
    "",
).trim();
const publicKey = String(
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? "",
).trim();
const localFixture = import.meta.env.VITE_LOCAL_MVP_FIXTURE === "true" && window.location.hostname === "127.0.0.1";
const serviceUrl = localFixture ? window.location.origin : /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(configuredUrl)
  ? configuredUrl.replace(/\/$/, "")
  : "";
export const catalogEnabled =
  import.meta.env.VITE_CATALOG_SOURCE === "supabase";
export const catalogConfigured =
  catalogEnabled && !!(serviceUrl && publicKey.startsWith("sb_publishable_"));

const productsPath = "/rest/v1/catalog_products";
const categoriesPath = "/rest/v1/catalog_categories";
const bucketPath = "/storage/v1/object/catalog-images/";

export interface CatalogRow {
  id: string;
  details: Omit<Product, "id">;
  published: boolean;
  version: number;
}

export interface CatalogTopic {
  id: string;
  name: string;
}

export interface CategoryRow {
  id: string;
  name: string;
  cover: string | null;
  order_mode: ProductOrderMode;
  topics: CatalogTopic[];
  option_groups?: import("./options").OptionGroup[];
}

export interface AdminCategoryRow extends CategoryRow {
  revision: number;
  topics: CatalogTopic[];
}

const categoryColumns = "id,name,cover,order_mode,topics,option_groups";
const categoryConflict =
  "O catálogo mudou entretanto. Reabra a categoria para obter a versão atual.";

export class StoreRequestError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
  }
}

export async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string,
  conflictMessage?: string,
): Promise<T> {
  if (!catalogConfigured)
    throw new Error("O ambiente do catálogo ainda precisa de configuração.");
  const headers = new Headers(options.headers);
  headers.set("apikey", publicKey);
  headers.set("x-store-id", activeStoreId());
  if (token) headers.set("Authorization", "Bearer " + token);
  if (typeof options.body === "string")
    headers.set("Content-Type", "application/json");
  if (
    typeof options.body === "string" &&
    path === "/functions/v1/store-api" &&
    new TextEncoder().encode(options.body).length > 65536
  )
    throw new Error(
      "O formulário excedeu o limite de envio. Reduza os textos ou itens e tente novamente.",
    );
  const useGateway =
    path === "/functions/v1/store-api" &&
    window.location.protocol === "https:" &&
    !["localhost", "127.0.0.1"].includes(window.location.hostname);
  const response = await fetch(useGateway ? "/api/store" : serviceUrl + path, {
    ...options,
    headers,
    signal: options.signal ?? AbortSignal.timeout(30000),
    cache: "no-store",
  }).catch(() => {
    throw new StoreRequestError(
      "A ligação demorou demasiado ou foi interrompida. Os dados do formulário foram preservados. Tente novamente.", 0,
    );
  });
  if (!response.ok) {
    if (path === "/functions/v1/store-api" && response.status !== 429) {
      const value = await response.json().catch(() => null);
      if (typeof value?.error === "string")
        throw new StoreRequestError(value.error.slice(0, 250), response.status);
    }
    if (
      response.status === 401 ||
      (response.status === 400 && path.includes("grant_type=refresh_token"))
    )
      throw new Error(
        "Sessão ou credenciais inválidas. Confirme o acesso e volte a entrar.",
      );
    if (response.status === 403)
      throw new Error("A sua conta não tem permissão para esta ação.");
    if (response.status === 409)
      throw new Error(
        conflictMessage ??
          "O produto pode já ter sido guardado. Atualize a lista antes de tentar novamente.",
      );
    if (response.status === 429)
      throw new AuthRateLimitError(
        authRetryAfter(response.headers.get("retry-after")),
      );
    if (response.status === 413)
      throw new Error(
        path.startsWith("/storage/")
          ? "A fotografia é demasiado grande. Escolha uma imagem menor."
          : "O formulário excedeu o limite. Reduza os textos ou itens e tente novamente.",
      );
    const detail = (await response.json().catch(() => ({}))) as {
      code?: string;
      message?: string;
    };
    if (
      path === "/functions/v1/store-api" &&
      typeof (detail as { error?: string }).error === "string"
    )
      throw new Error((detail as unknown as { error: string }).error);
    if (detail.code === "P0001" && detail.message)
      throw new Error(detail.message.slice(0, 250));
    if (detail.code === "23514")
      throw new Error(
        "O produto não passou na validação. Confira preço, categoria e fotografia e tente novamente.",
      );
    if (path.startsWith("/storage/"))
      throw new Error(
        "Não foi possível enviar a fotografia. Verifique a ligação e o acesso da conta e tente novamente.",
      );
    throw new Error(
      "Não foi possível guardar os dados. O formulário foi preservado. Tente novamente.",
    );
  }
  if (response.status === 204 || response.headers.get("content-length") === "0")
    return undefined as T;
  return response.json() as Promise<T>;
}

export interface CatalogSession {
  token: string;
  expiresAt: number;
  refreshToken?: string;
  persistent?: boolean;
  admin?: boolean;
  email?: string;
}

function captchaProof(token?: string) {
  return token ? { gotrue_meta_security: { captcha_token: token } } : {};
}

export async function signIn(
  email: string,
  password: string,
  captchaToken?: string,
  allowBuyer = false,
): Promise<CatalogSession> {
  const result = await request<{
    access_token: string;
    refresh_token: string;
    expires_in: number;
  }>("/auth/v1/token?grant_type=password", {
    method: "POST",
    body: JSON.stringify({ email, password, ...captchaProof(captchaToken) }),
  });
  if (!allowBuyer) await assertCatalogAdmin(result.access_token);
  return {
    admin: allowBuyer ? await isCatalogAdmin(result.access_token) : true,
    email,
    token: result.access_token,
    refreshToken: result.refresh_token,
    expiresAt: Date.now() + result.expires_in * 1000,
  };
}

export async function refreshCatalogSession(
  session: CatalogSession,
): Promise<CatalogSession> {
  if (!session.refreshToken)
    throw new Error("Sessão sem renovação disponível.");
  const result = await request<{
    access_token: string;
    refresh_token: string;
    expires_in: number;
  }>("/auth/v1/token?grant_type=refresh_token", {
    method: "POST",
    body: JSON.stringify({ refresh_token: session.refreshToken }),
  });
  return {
    admin: await isCatalogAdmin(result.access_token),
    email: session.email,
    token: result.access_token,
    refreshToken: result.refresh_token,
    expiresAt: Date.now() + result.expires_in * 1000,
  };
}

export function isCatalogAdmin(token: string) {
  return request<boolean>(
    "/rest/v1/rpc/is_catalog_admin",
    {
      method: "POST",
      body: "{}",
    },
    token,
  );
}

async function assertCatalogAdmin(token: string) {
  if (!(await isCatalogAdmin(token))) {
    await signOut(token).catch(() => {});
    throw new Error("Esta conta não tem acesso à gestão do catálogo.");
  }
}

type AuthToken = { access_token?: string; refresh_token?: string; expires_in?: number; identities?: unknown[]; user?: { identities?: unknown[] } };

async function accountSession(result: AuthToken, email: string): Promise<CatalogSession | null> {
  if (!result.access_token || !result.refresh_token || !result.expires_in) return null;
  return {
    token: result.access_token,
    refreshToken: result.refresh_token,
    expiresAt: Date.now() + result.expires_in * 1000,
    admin: await isCatalogAdmin(result.access_token),
    email,
  };
}

export async function createBuyerAccount(email: string, password: string, captchaToken: string) {
  const result = await request<AuthToken>("/auth/v1/signup", {
    method: "POST",
    body: JSON.stringify({ email, password, ...captchaProof(captchaToken) }),
  });
  return accountSession(result, email);
}

export async function verifyEmailCode(email: string, code: string, type: "signup" | "recovery") {
  const result = await request<AuthToken>("/auth/v1/verify", {
    method: "POST",
    body: JSON.stringify({ email, token: code, type: type === "signup" ? "email" : type }),
  });
  return accountSession(result, email);
}

export function resendSignupCode(email: string, captchaToken: string) {
  return request("/auth/v1/resend", {
    method: "POST",
    body: JSON.stringify({ email, type: "signup", ...captchaProof(captchaToken) }),
  });
}

export async function uploadOrderReference(path: string, uploadToken: string, file: File) {
  const url = new URL(serviceUrl + "/storage/v1/object/upload/sign/order-references/" + path);
  url.searchParams.set("token", uploadToken);
  const result = await fetch(url, {
    method: "PUT",
    headers: { apikey: publicKey, "Content-Type": file.type, "x-upsert": "false" },
    body: file,
    signal: AbortSignal.timeout(20000),
  });
  if (!result.ok) throw new Error("Não foi possível enviar a foto. Pode continuar sem ela.");
}

export async function redeemManualRecoveryLink(link: string) {
  const tokenHash = readManualRecoveryToken(link, serviceUrl);
  const result = await request<{ access_token: string }>("/auth/v1/verify", {
    method: "POST",
    body: JSON.stringify({ token_hash: tokenHash, type: "recovery" }),
  }).catch(() => {
    throw new Error(
      "Este link não pôde ser validado. Use o endereço completo do e-mail mais recente, antes de abrir o link.",
    );
  });
  return result.access_token;
}

export async function requestAdminRecovery(
  email: string,
  redirectTo: string,
  captchaToken?: string,
) {
  const query = new URLSearchParams({ redirect_to: redirectTo });
  await request("/auth/v1/recover?" + query, {
    method: "POST",
    body: JSON.stringify({ email, ...captchaProof(captchaToken) }),
  });
}

export async function setAdminPassword(token: string, password: string) {
  await request(
    "/auth/v1/user",
    { method: "PUT", body: JSON.stringify({ password }) },
    token,
  );
}

export async function signOut(
  token: string,
  scope: "local" | "global" = "local",
) {
  await request<void>(
    "/auth/v1/logout?scope=" + scope,
    { method: "POST" },
    token,
  );
}

export function listCatalog(token?: string, signal?: AbortSignal) {
  const query =
    "?select=id,details,published,version&order=display_order.asc.nullslast,created_at.asc,id.asc" +
    (token ? "" : "&published=eq.true");
  return request<CatalogRow[]>(productsPath + query, { signal }, token);
}

const presentationPath = "/rest/v1/store_presentation";
const presentationFields =
  "home_title,home_description,admin_name,about_text,revision";

export async function getStorePresentation(signal?: AbortSignal) {
  const [row] = await request<StorePresentation[]>(
    presentationPath + "?id=is.true&select=" + presentationFields,
    { signal },
  );
  if (!row) throw new Error("A apresentação da loja está indisponível.");
  return row;
}

export async function saveStorePresentation(
  { revision, ...fields }: StorePresentation,
  token: string,
) {
  const [row] = await request<StorePresentation[]>(
    presentationPath +
      "?id=is.true&revision=eq." +
      revision +
      "&select=" +
      presentationFields,
    {
      method: "PATCH",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify(fields),
    },
    token,
  );
  if (!row)
    throw new Error(
      "O conteúdo mudou entretanto. Reabra o painel para carregar a versão atual.",
    );
  return row;
}

export function listCatalogCategories(signal?: AbortSignal) {
  return request<CategoryRow[]>(
    categoriesPath +
      "?select=" +
      categoryColumns +
      "&order=display_order.asc.nullslast,position.asc",
    { signal },
  );
}

export async function createCatalogCategory(name: string, token: string) {
  const [category] = await request<CategoryRow[]>(
    categoriesPath + "?select=" + categoryColumns,
    {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({ name }),
    },
    token,
    "Já existe uma categoria com esse nome. Atualize o catálogo para a selecionar.",
  );
  return { ...category, revision: 1, topics: [] } satisfies AdminCategoryRow;
}

export function listAdminCategories(token: string, signal?: AbortSignal) {
  return request<AdminCategoryRow[]>(
    "/rest/v1/rpc/catalog_category_details",
    {
      method: "POST",
      body: "{}",
      signal,
    },
    token,
  );
}

type OrderChange = { current: string[]; next: string[] };

export function saveCatalogCategory(
  category: AdminCategoryRow,
  token: string,
  products?: OrderChange,
  categories?: OrderChange,
) {
  return request<AdminCategoryRow>(
    "/rest/v1/rpc/save_catalog_configuration",
    {
      method: "POST",
      body: JSON.stringify({
        p_payload: {
          p_id: category.id,
          p_option_groups: category.option_groups,
          p_revision: category.revision,
          p_name: category.name,
          p_topics: category.topics,
          p_product_ids: products?.next,
          p_expected_product_ids: products?.current,
          p_category_ids: categories?.next,
          p_expected_category_ids: categories?.current,
        },
      }),
    },
    token,
    categoryConflict,
  );
}

export function deleteCatalogCategory(
  category: AdminCategoryRow,
  destination: string | null,
  token: string,
) {
  return request<void>(
    "/rest/v1/rpc/delete_catalog_category",
    {
      method: "POST",
      body: JSON.stringify({
        p_id: category.id,
        p_revision: category.revision,
        p_destination: destination,
      }),
    },
    token,
    categoryConflict,
  );
}

export async function getCatalogProduct(
  id: string,
  token: string,
  signal?: AbortSignal,
) {
  const rows = await request<CatalogRow[]>(
    productsPath +
      "?id=eq." +
      encodeURIComponent(id) +
      "&select=id,details,published,version",
    { signal },
    token,
  );
  if (!rows.length)
    throw new Error("Este produto já não está disponível para edição.");
  return rows[0];
}

export function imageUrl(value: string) {
  if (!value) return "";
  if (!/^(catalog|[a-f0-9-]{36})\//.test(value)) return value;
  return serviceUrl + "/storage/v1/object/public/catalog-images/" + value;
}

export function toProduct(row: CatalogRow): Product {
  return { ...row.details, id: row.id, published: row.published, image: imageUrl(row.details.image) };
}

export async function saveProduct(
  row: Omit<CatalogRow, "version">,
  version: number | null,
  token: string,
) {
  return request<CatalogRow>(
    "/functions/v1/store-api",
    {
      method: "POST",
      body: JSON.stringify({
        store_id: activeStoreId(),
        action: "product.save",
        payload: { ...row, version },
      }),
    },
    token,
  );
}

export async function deleteProduct(row: CatalogRow, token: string) {
  const filter =
    "?id=eq." +
    encodeURIComponent(row.id) +
    "&version=eq." +
    row.version +
    "&select=id";
  const rows = await request<{ id: string }[]>(
    productsPath + filter,
    {
      method: "DELETE",
      headers: { Prefer: "return=representation" },
    },
    token,
  );
  if (rows?.length !== 1)
    throw new Error(
      "O produto mudou entretanto. Abra a versão mais recente antes de excluir.",
    );
}

export async function prepareProductImage(file: File, maxDimension=1600) {
  validateProductImage(file);
  let image: ImageBitmap | HTMLImageElement;
  try {
    image = await createImageBitmap(file);
  } catch {
    const url = URL.createObjectURL(file);
    try {
      const element = new Image();
      element.src = url;
      await element.decode();
      image = element;
    } catch {
      throw new Error(
        "Não foi possível ler esta fotografia. Exporte-a como JPG ou PNG e tente novamente.",
      );
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  const width =
    image instanceof HTMLImageElement ? image.naturalWidth : image.width;
  const height =
    image instanceof HTMLImageElement ? image.naturalHeight : image.height;
  const scale = Math.min(1, maxDimension / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  try {
    const context = canvas.getContext("2d");
    if (!context)
      throw new Error("Não foi possível preparar a imagem neste dispositivo.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
  } finally {
    if ("close" in image) image.close();
  }
  const encode = (type: string) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.86));
  let blob = await encode("image/webp");
  if (!blob || blob.type !== "image/webp") blob = await encode("image/jpeg");
  if (
    !blob ||
    !["image/webp", "image/jpeg"].includes(blob.type) ||
    blob.size > 2 * 1024 * 1024
  ) {
    throw new Error(
      "Não foi possível preparar a fotografia. Escolha outra imagem.",
    );
  }
  return blob;
}

export async function uploadProductImage(file:File,token:string){
  const blob=await prepareProductImage(file);
  const path =
    activeStoreId() +
    "/" +
    crypto.randomUUID() +
    (blob.type === "image/webp" ? ".webp" : ".jpg");
  await request(
    bucketPath + path,
    { method: "POST", headers: { "Content-Type": blob.type }, body: blob },
    token,
  );
  return path;
}

export function avatarImageUrl(path:string){return serviceUrl+"/storage/v1/object/public/account-avatars/"+path;}
