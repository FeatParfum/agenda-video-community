import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const options = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const keyLength = 64;

export function validPassword(password: string): boolean {
  return password.length >= 12 && password.length <= 128 && Buffer.byteLength(password) <= 512;
}

function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, keyLength, options, (error, key) =>
      error ? reject(error) : resolve(key)
    );
  });
}

export async function hashPassword(password: string): Promise<string> {
  if (!validPassword(password)) throw new Error("Use uma senha de 12 a 128 caracteres.");
  const salt = randomBytes(16);
  const key = await derive(password, salt);
  return `scrypt:v1:${salt.toString("hex")}:${key.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string | null): Promise<boolean> {
  if (!validPassword(password) || !stored) return false;
  const match = /^scrypt:v1:([0-9a-f]{32}):([0-9a-f]{128})$/.exec(stored);
  if (!match) return false;
  const expected = Buffer.from(match[2], "hex");
  const actual = await derive(password, Buffer.from(match[1], "hex"));
  return timingSafeEqual(actual, expected);
}

export function newSessionToken(): string {
  return randomBytes(32).toString("hex");
}

export function isSessionToken(value: string): boolean {
  return /^[0-9a-f]{64}$/.test(value);
}

export function digestSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

