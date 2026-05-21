import {
  createHmac,
  randomBytes,
  scryptSync,
  timingSafeEqual
} from "node:crypto";

const tokenTtlMs = 8 * 60 * 60 * 1000;
const tokenSecret =
  process.env.TOKEN_SECRET || "local-exam-secret-change-before-deploy";

const encode = (value) => Buffer.from(value).toString("base64url");
const decode = (value) => Buffer.from(value, "base64url").toString("utf8");

const sign = (payload) =>
  createHmac("sha256", tokenSecret).update(payload).digest("base64url");

export const hashPassword = (password, salt = randomBytes(16).toString("hex")) => {
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
};

export const verifyPassword = (password, storedHash) => {
  const [salt, expectedHash] = storedHash.split(":");

  if (!salt || !expectedHash) {
    return false;
  }

  const actual = Buffer.from(scryptSync(password, salt, 64).toString("hex"));
  const expected = Buffer.from(expectedHash);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
};

export const createToken = (user) => {
  const payload = encode(
    JSON.stringify({
      exp: Date.now() + tokenTtlMs,
      id: user.id,
      name: user.name,
      username: user.username
    })
  );

  return `${payload}.${sign(payload)}`;
};

export const readToken = (authorization = "") => {
  const token = authorization.replace(/^Bearer\s+/i, "");
  const [payload, signature] = token.split(".");

  if (!payload || !signature) {
    return null;
  }

  const actual = Buffer.from(signature);
  const expected = Buffer.from(sign(payload));

  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    return null;
  }

  try {
    const user = JSON.parse(decode(payload));
    return user.exp > Date.now() ? user : null;
  } catch {
    return null;
  }
};
