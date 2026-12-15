// Cliente HTTP generico del frontend. Cada funcionalidad lo usa para hablar con la API.
export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json');

  const response = await fetch(`/api${path}`, {
    ...init,
    headers,
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as {
      error?: string;
      issues?: { message: string }[];
    };
    // Si Zod rechazo los datos, mostramos su mensaje concreto.
    throw new Error(body.issues?.[0]?.message ?? body.error ?? `Error ${response.status}`);
  }
  return (response.status === 204 ? undefined : await response.json()) as T;
}
