import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import fs from "node:fs";
import path from "node:path";

const dbPath = path.resolve("./data/test-employees.db");
process.env.DB_PATH = dbPath;
process.env.TOKEN_SECRET = "test-secret";

let create;
let db;
let list;
let login;
let remove;
let update;

const event = (overrides = {}) => ({
  body: "",
  headers: {},
  pathParameters: {},
  queryStringParameters: {},
  ...overrides
});

const body = (response) => JSON.parse(response.body);

before(async () => {
  ({ login } = await import("../src/handlers/auth.js"));
  ({ create, list, remove, update } = await import("../src/handlers/employees.js"));
  ({ default: db } = await import("../src/lib/db.js"));
});

after(() => {
  db.close();

  for (const suffix of ["", "-shm", "-wal"]) {
    fs.rmSync(`${dbPath}${suffix}`, { force: true });
  }
});

test("authenticated employee CRUD handlers persist and filter records", async () => {
  const loginResponse = await login(
    event({
      body: JSON.stringify({
        password: "Password123!",
        username: "admin"
      })
    })
  );
  const token = body(loginResponse).token;
  const auth = { authorization: `Bearer ${token}` };

  assert.equal(loginResponse.statusCode, 200);

  const created = await create(
    event({
      body: JSON.stringify({
        accountType: "Team Member",
        contactNumber: "1234567890",
        country: "Philippines",
        email: "ada@example.test",
        firstName: "Ada",
        lastName: "Lovelace",
        username: "P625001"
      }),
      headers: auth
    })
  );
  const employee = body(created).employee;

  assert.equal(created.statusCode, 201);
  assert.equal(employee.accountType, "Team Member");

  const updated = await update(
    event({
      body: JSON.stringify({
        ...employee,
        accountType: "System Administrator"
      }),
      headers: auth,
      pathParameters: { id: String(employee.id) }
    })
  );

  assert.equal(updated.statusCode, 200);
  assert.equal(body(updated).employee.accountType, "System Administrator");

  const filtered = await list(
    event({
      headers: auth,
      queryStringParameters: {
        accountType: "System Administrator",
        country: "Philippines",
        search: "ada",
      }
    })
  );

  assert.equal(filtered.statusCode, 200);
  assert.equal(body(filtered).employees.length, 1);

  const deleted = await remove(
    event({
      headers: auth,
      pathParameters: { id: String(employee.id) }
    })
  );

  assert.equal(deleted.statusCode, 200);
});
