// ============================================================================
// LIB / API — Server Route Handler Wrapper (withApiCrypto)
// Purpose: Automatically decrypts incoming encrypted JSON bodies and encrypts
//          outgoing JSON responses in production (bypassed in development).
// ============================================================================

import { NextResponse } from "next/server";
import {
  decryptApiPayload,
  encryptApiPayload,
  isApiEncryptionEnabled,
  isEncryptedEnvelope,
} from "./crypto";

function createDecryptedRequestProxy(request, decryptedBody) {
  return new Proxy(request, {
    get(target, prop) {
      if (prop === "json") {
        return async () => decryptedBody;
      }
      if (prop === "text") {
        return async () => JSON.stringify(decryptedBody);
      }
      const value = Reflect.get(target, prop, target);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
}

export function withApiCrypto(handler) {
  return async function wrappedHandler(request, context) {
    if (!isApiEncryptionEnabled()) {
      return handler(request, context);
    }

    let effectiveRequest = request;
    const method = String(request.method || "GET").toUpperCase();

    if (method !== "GET" && method !== "HEAD" && method !== "OPTIONS") {
      const contentType = request.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        try {
          const rawBody = await request.clone().json();
          if (isEncryptedEnvelope(rawBody)) {
            const decrypted = await decryptApiPayload(rawBody.payload);
            effectiveRequest = createDecryptedRequestProxy(request, decrypted);
          }
        } catch {
          return NextResponse.json(
            { message: "Invalid encrypted request payload." },
            { status: 400 },
          );
        }
      }
    }

    const response = await handler(effectiveRequest, context);
    if (!response) return response;

    const resContentType = response.headers.get("content-type") || "";
    if (!resContentType.includes("application/json")) {
      return response;
    }

    try {
      const data = await response.clone().json();
      if (isEncryptedEnvelope(data)) {
        return response;
      }

      const encrypted = await encryptApiPayload(data);
      const headers = new Headers(response.headers);
      headers.delete("content-length");

      return NextResponse.json(encrypted, {
        status: response.status,
        statusText: response.statusText,
        headers,
      });
    } catch {
      return response;
    }
  };
}
