import { describe, expect, it } from "bun:test";
import {
  decryptApiPayload,
  encryptApiPayload,
  isApiEncryptionEnabled,
  isEncryptedEnvelope,
} from "./crypto";

describe("API AES-256-GCM Payload Crypto", () => {
  it("encrypts and decrypts JSON payloads accurately", async () => {
    const sample = {
      idReassign: [2777820],
      idEngineer: 3410,
      nameEngineer: "Rahmat Aji",
      nested: { ok: true, count: 42 },
    };

    const envelope = await encryptApiPayload(sample);
    expect(isEncryptedEnvelope(envelope)).toBe(true);
    expect(typeof envelope.payload).toBe("string");

    const decrypted = await decryptApiPayload(envelope.payload);
    expect(decrypted).toEqual(sample);
  });

  it("produces different ciphertexts for identical payloads due to random IV", async () => {
    const sample = { hello: "world" };
    const e1 = await encryptApiPayload(sample);
    const e2 = await encryptApiPayload(sample);
    expect(e1.payload).not.toBe(e2.payload);
  });

  it("enables encryption only in production or when NEXT_PUBLIC_API_ENCRYPTION=true", () => {
    const prevNodeEnv = process.env.NODE_ENV;
    const prevFlag = process.env.NEXT_PUBLIC_API_ENCRYPTION;

    try {
      process.env.NODE_ENV = "development";
      delete process.env.NEXT_PUBLIC_API_ENCRYPTION;
      expect(isApiEncryptionEnabled()).toBe(false);

      process.env.NEXT_PUBLIC_API_ENCRYPTION = "true";
      expect(isApiEncryptionEnabled()).toBe(true);

      delete process.env.NEXT_PUBLIC_API_ENCRYPTION;
      process.env.NODE_ENV = "production";
      expect(isApiEncryptionEnabled()).toBe(true);
    } finally {
      process.env.NODE_ENV = prevNodeEnv;
      if (prevFlag === undefined) delete process.env.NEXT_PUBLIC_API_ENCRYPTION;
      else process.env.NEXT_PUBLIC_API_ENCRYPTION = prevFlag;
    }
  });
});
