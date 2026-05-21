import db from "../lib/db.js";
import { json, parseBody } from "../lib/http.js";
import {
  createToken,
  verifyPassword
} from "../lib/security.js";

export const login = async (event) => {
  const body = parseBody(event);

  if (!body?.username || !body?.password) {
    return json(400, { message: "Username and password are required." });
  }

  const user = db
    .prepare(
      "SELECT id, name, username, password_hash AS passwordHash FROM users WHERE username = ?"
    )
    .get(body.username.trim());

  if (!user || !verifyPassword(body.password, user.passwordHash)) {
    return json(401, { message: "Invalid username or password." });
  }

  return json(200, {
    token: createToken(user),
    user: {
      id: user.id,
      name: user.name,
      username: user.username
    }
  });
};
