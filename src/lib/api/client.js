// ============================================================================
// LIB / API — Client-Side Axios HTTP Instance
// Purpose: Browser-side API client for calling internal Next.js API routes (/api/*)
// Description: Includes base URL, timeout, X-Requested-With header, 401 session
//              redirect, and automatic AES-256-GCM payload encryption in production
// ============================================================================

"use client";

import axios from "axios";
import {
  decryptApiPayload,
  encryptApiPayload,
  isApiEncryptionEnabled,
  isEncryptedEnvelope,
} from "./crypto";

export const apiClient = axios.create({
  baseURL: "/api",
  timeout: 20000,
  headers: { "X-Requested-With": "XMLHttpRequest" },
});

function isPlainJsonData(data) {
  if (data === undefined || data === null) return false;
  if (typeof FormData !== "undefined" && data instanceof FormData) return false;
  if (typeof Blob !== "undefined" && data instanceof Blob) return false;
  if (typeof ArrayBuffer !== "undefined" && data instanceof ArrayBuffer) return false;
  if (typeof URLSearchParams !== "undefined" && data instanceof URLSearchParams) return false;
  return typeof data === "object" || typeof data === "string" || typeof data === "number";
}

apiClient.interceptors.request.use(async (config) => {
  if (
    isApiEncryptionEnabled() &&
    isPlainJsonData(config.data) &&
    !isEncryptedEnvelope(config.data)
  ) {
    config.data = await encryptApiPayload(config.data);
  }
  return config;
});

apiClient.interceptors.response.use(
  async (response) => {
    if (isApiEncryptionEnabled() && isEncryptedEnvelope(response.data)) {
      response.data = await decryptApiPayload(response.data.payload);
    }
    return response;
  },
  async (error) => {
    if (isApiEncryptionEnabled() && isEncryptedEnvelope(error.response?.data)) {
      try {
        error.response.data = await decryptApiPayload(error.response.data.payload);
      } catch {
        // Keep original error if decryption fails
      }
    }

    if (error.response?.status === 401 && window.location.pathname !== "/login") {
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/login?expired=1");
    }
    const message =
      error.response?.data?.message || "An unexpected error occurred. Please try again later.";
    return Promise.reject(Object.assign(new Error(message), { status: error.response?.status }));
  },
);
