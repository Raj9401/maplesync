import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { encrypt, decrypt } from "@/lib/encryption";

describe("Encryption module (AES-256-GCM)", () => {
  const TEST_KEY =
    "a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2";

  beforeAll(() => {
    process.env["TOKEN_ENCRYPTION_KEY"] = TEST_KEY;
  });

  afterAll(() => {
    delete process.env["TOKEN_ENCRYPTION_KEY"];
  });

  it("encrypts and decrypts a string correctly", () => {
    const plaintext = "ya29.a0AfH6SMB_test_token_value";
    const encrypted = encrypt(plaintext);
    const decrypted = decrypt(encrypted);
    expect(decrypted).toBe(plaintext);
  });

  it("produces different ciphertext on each call (unique IV)", () => {
    const plaintext = "refresh_token_test";
    const enc1 = encrypt(plaintext);
    const enc2 = encrypt(plaintext);
    expect(enc1).not.toBe(enc2);
    // Both still decrypt to the same value
    expect(decrypt(enc1)).toBe(plaintext);
    expect(decrypt(enc2)).toBe(plaintext);
  });

  it("handles empty string", () => {
    const encrypted = encrypt("");
    expect(decrypt(encrypted)).toBe("");
  });

  it("handles unicode characters", () => {
    const plaintext = "token_with_émojis_🔑_and_ñ";
    const encrypted = encrypt(plaintext);
    expect(decrypt(encrypted)).toBe(plaintext);
  });

  it("handles long tokens", () => {
    const plaintext = "x".repeat(4096);
    const encrypted = encrypt(plaintext);
    expect(decrypt(encrypted)).toBe(plaintext);
  });

  it("fails to decrypt with tampered ciphertext", () => {
    const plaintext = "sensitive_data";
    const encrypted = encrypt(plaintext);
    // Tamper with the middle of the base64 string
    const tampered =
      encrypted.slice(0, 20) + "X" + encrypted.slice(21);
    expect(() => decrypt(tampered)).toThrow();
  });

  it("throws if TOKEN_ENCRYPTION_KEY is not set", () => {
    const original = process.env["TOKEN_ENCRYPTION_KEY"];
    delete process.env["TOKEN_ENCRYPTION_KEY"];
    expect(() => encrypt("test")).toThrow("TOKEN_ENCRYPTION_KEY is not set");
    process.env["TOKEN_ENCRYPTION_KEY"] = original;
  });

  it("throws if TOKEN_ENCRYPTION_KEY is wrong length", () => {
    const original = process.env["TOKEN_ENCRYPTION_KEY"];
    process.env["TOKEN_ENCRYPTION_KEY"] = "tooshort";
    expect(() => encrypt("test")).toThrow("64-character hex string");
    process.env["TOKEN_ENCRYPTION_KEY"] = original;
  });
});
