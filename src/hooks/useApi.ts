const api_base_url =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { idempotent?: boolean } = {},
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (options.idempotent) {
    headers["Idempotency-Key"] = crypto.randomUUID();
  }
  const res = await fetch(`${api_base_url}${path}`, {
    ...options,
    headers,
    credentials: "include",
  });
  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json?.error?.message || "Request failed");
  }
  return json.data as T;
}
