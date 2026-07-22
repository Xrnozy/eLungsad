export class ProviderError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
  ) {
    super(message);
    this.name = "ProviderError";
  }
}

export async function providerFetch<T>(
  url: string,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(url, init);
  const text = await response.text();
  let body: unknown = null;

  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = { raw: text };
    }
  }

  if (!response.ok) {
    const message =
      typeof body === "object" &&
      body !== null &&
      "message" in body &&
      typeof (body as { message: unknown }).message === "string"
        ? (body as { message: string }).message
        : `Provider request failed (${response.status})`;
    throw new ProviderError(message, response.status);
  }

  return body as T;
}

export function sanitizeShape(
  value: unknown,
  redactKeys: string[] = [
    "access_token",
    "token",
    "partner_secret",
    "client_secret",
    "signature",
    "photo",
    "national_id",
    "mobile",
    "email",
    "address",
    "reference_image_url",
    "face_url",
    "photo_url",
  ],
): Record<string, unknown> {
  if (value === null || value === undefined) {
    return { type: String(value) };
  }

  if (Array.isArray(value)) {
    return { arrayLength: value.length, sample: sanitizeShape(value[0], redactKeys) };
  }

  if (typeof value !== "object") {
    return { value: String(value) };
  }

  const result: Record<string, unknown> = {};
  for (const [key, nested] of Object.entries(value)) {
    if (redactKeys.some((k) => key.toLowerCase().includes(k.toLowerCase()))) {
      result[key] = "[redacted]";
      continue;
    }
    if (typeof nested === "object" && nested !== null) {
      result[key] = sanitizeShape(nested, redactKeys);
    } else {
      result[key] = nested;
    }
  }
  return result;
}
