import db from "../lib/db.js";
import { json, parseBody } from "../lib/http.js";
import { readToken } from "../lib/security.js";

const employeeFields = `
  id,
  country,
  account_type AS accountType,
  username,
  first_name AS firstName,
  last_name AS lastName,
  email,
  contact_number AS contactNumber,
  photo_data AS photoData
`;

const clean = (value) => String(value || "").trim();

const requireUser = (event) =>
  readToken(event.headers?.authorization || event.headers?.Authorization);

const validateEmployee = (body) => {
  const employee = {
    accountType: clean(body?.accountType),
    contactNumber: clean(body?.contactNumber),
    country: clean(body?.country),
    email: clean(body?.email).toLowerCase(),
    firstName: clean(body?.firstName),
    lastName: clean(body?.lastName),
    photoData: clean(body?.photoData),
    username: clean(body?.username)
  };

  const missing = Object.entries(employee)
    .filter(([key, value]) => {
      return !["contactNumber", "photoData"].includes(key) && !value;
    })
    .map(([key]) => key);

  if (missing.length) {
    return {
      error:
        "Country, account type, username, name, and email address are required."
    };
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(employee.email)) {
    return { error: "Enter a valid email address." };
  }

  if (employee.photoData && !employee.photoData.startsWith("data:image/")) {
    return { error: "Upload an image file for the photo." };
  }

  return { employee };
};

const unauthorized = () => json(401, { message: "Log in to manage records." });

const duplicate = (error) =>
  error.code === "SQLITE_CONSTRAINT_UNIQUE"
    ? json(409, { message: "Username and email address must be unique." })
    : null;

export const list = async (event) => {
  if (!requireUser(event)) {
    return unauthorized();
  }

  const query = clean(event.queryStringParameters?.search);
  const accountType = clean(event.queryStringParameters?.accountType);
  const country = clean(event.queryStringParameters?.country);
  const conditions = [];
  const parameters = {};

  if (query) {
    conditions.push(`
      (
        username LIKE @search OR
        first_name LIKE @search OR
        last_name LIKE @search OR
        email LIKE @search
      )
    `);
    parameters.search = `%${query}%`;
  }

  if (accountType && accountType !== "All") {
    conditions.push("account_type = @accountType");
    parameters.accountType = accountType;
  }

  if (country && country !== "All") {
    conditions.push("country = @country");
    parameters.country = country;
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const employees = db
    .prepare(
      `SELECT ${employeeFields}
       FROM accounts
       ${where}
       ORDER BY last_name, first_name`
    )
    .all(parameters);

  const countries = db
    .prepare("SELECT DISTINCT country FROM accounts ORDER BY country")
    .all()
    .map(({ country: value }) => value);

  const accountTypes = db
    .prepare("SELECT DISTINCT account_type AS accountType FROM accounts ORDER BY account_type")
    .all()
    .map(({ accountType: value }) => value);

  return json(200, { accountTypes, countries, employees });
};

export const create = async (event) => {
  if (!requireUser(event)) {
    return unauthorized();
  }

  const { employee, error } = validateEmployee(parseBody(event));

  if (error) {
    return json(400, { message: error });
  }

  try {
    const result = db
      .prepare(
        `INSERT INTO accounts
          (
            country,
            account_type,
            username,
            first_name,
            last_name,
            email,
            contact_number,
            photo_data
          )
         VALUES
          (
            @country,
            @accountType,
            @username,
            @firstName,
            @lastName,
            @email,
            @contactNumber,
            @photoData
          )`
      )
      .run(employee);

    return json(201, {
      employee: db
        .prepare(`SELECT ${employeeFields} FROM accounts WHERE id = ?`)
        .get(result.lastInsertRowid)
    });
  } catch (caught) {
    return duplicate(caught) || json(500, { message: "Could not add record." });
  }
};

export const update = async (event) => {
  if (!requireUser(event)) {
    return unauthorized();
  }

  const id = Number(event.pathParameters?.id);
  const { employee, error } = validateEmployee(parseBody(event));

  if (!id) {
    return json(400, { message: "A record id is required." });
  }

  if (error) {
    return json(400, { message: error });
  }

  try {
    const result = db
      .prepare(
        `UPDATE accounts
         SET country = @country,
             account_type = @accountType,
             username = @username,
             first_name = @firstName,
             last_name = @lastName,
             email = @email,
             contact_number = @contactNumber,
             photo_data = @photoData,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = @id`
      )
      .run({ ...employee, id });

    if (!result.changes) {
      return json(404, { message: "Record not found." });
    }

    return json(200, {
      employee: db
        .prepare(`SELECT ${employeeFields} FROM accounts WHERE id = ?`)
        .get(id)
    });
  } catch (caught) {
    return duplicate(caught) || json(500, { message: "Could not update record." });
  }
};

export const remove = async (event) => {
  if (!requireUser(event)) {
    return unauthorized();
  }

  const id = Number(event.pathParameters?.id);

  if (!id) {
    return json(400, { message: "A record id is required." });
  }

  const result = db.prepare("DELETE FROM accounts WHERE id = ?").run(id);
  return result.changes
    ? json(200, { message: "Record deleted." })
    : json(404, { message: "Record not found." });
};
