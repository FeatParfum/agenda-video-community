import { test } from "node:test";
import assert from "node:assert/strict";
import { hashPassword, verifyPassword, validPassword, newSessionToken, digestSessionToken, isSessionToken } from "../src/lib/auth-crypto.ts";

test("passwords use distinct salts and verify without storing plaintext", async () => {
  const password = "A test passphrase 123!";
  const a = await hashPassword(password);
  const b = await hashPassword(password);
  assert.notEqual(a, b);
  assert.ok(!a.includes(password));
  assert.equal(await verifyPassword(password, a), true);
  assert.equal(await verifyPassword("A different passphrase!", a), false);
});

test("legacy plaintext, malformed hashes and invalid passwords fail closed", async () => {
  assert.equal(await verifyPassword("A test passphrase!", "A test passphrase!"), false);
  assert.equal(await verifyPassword("A test passphrase!", null), false);
  assert.equal(await verifyPassword("A test passphrase!", "scrypt:v1:bad:bad"), false);
  assert.equal(validPassword("short"), false);
  assert.equal(validPassword("a".repeat(129)), false);
  await assert.rejects(hashPassword("short"));
});

test("random sessions have well-formed tokens and distinct digests", () => {
  const a = newSessionToken();
  const b = newSessionToken();
  assert.equal(isSessionToken(a), true);
  assert.equal(isSessionToken("legacy-account-id"), false);
  assert.notEqual(a, b);
  assert.notEqual(a, digestSessionToken(a));
  assert.equal(digestSessionToken(a), digestSessionToken(a));
  assert.notEqual(digestSessionToken(a), digestSessionToken(b));
});

