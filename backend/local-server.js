import http from "node:http";
import { login } from "./src/handlers/auth.js";
import {
  create,
  list,
  remove,
  update
} from "./src/handlers/employees.js";

const port = Number(process.env.PORT || 3001);

const routes = [
  { method: "POST", pattern: /^\/api\/login$/, handler: login },
  { method: "GET", pattern: /^\/api\/employees$/, handler: list },
  { method: "POST", pattern: /^\/api\/employees$/, handler: create },
  { method: "PUT", pattern: /^\/api\/employees\/(?<id>\d+)$/, handler: update },
  { method: "DELETE", pattern: /^\/api\/employees\/(?<id>\d+)$/, handler: remove }
];

const collectBody = async (request) =>
  new Promise((resolve, reject) => {
    const chunks = [];

    request.on("data", (chunk) => chunks.push(chunk));
    request.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    request.on("error", reject);
  });

const toLambdaEvent = async (request, url, pathParameters) => ({
  body: await collectBody(request),
  headers: request.headers,
  pathParameters,
  rawPath: url.pathname,
  queryStringParameters: Object.fromEntries(url.searchParams.entries()),
  requestContext: {
    http: {
      method: request.method
    }
  }
});

const send = (response, lambdaResponse) => {
  response.writeHead(lambdaResponse.statusCode, {
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
    "Access-Control-Allow-Methods": "DELETE, GET, OPTIONS, POST, PUT",
    "Access-Control-Allow-Origin": "*",
    ...lambdaResponse.headers
  });
  response.end(lambdaResponse.body);
};

http
  .createServer(async (request, response) => {
    const url = new URL(request.url, `http://${request.headers.host}`);

    if (request.method === "OPTIONS") {
      send(response, { statusCode: 204, headers: {}, body: "" });
      return;
    }

    const route = routes.find(({ method, pattern }) => {
      return method === request.method && pattern.test(url.pathname);
    });

    if (!route) {
      send(response, {
        statusCode: 404,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: "Route not found." })
      });
      return;
    }

    try {
      const match = route.pattern.exec(url.pathname);
      const event = await toLambdaEvent(request, url, match?.groups || {});
      send(response, await route.handler(event));
    } catch (error) {
      console.error(error);
      send(response, {
        statusCode: 500,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: "Unexpected server error." })
      });
    }
  })
  .listen(port, () => {
    console.log(`Local Lambda API listening at http://localhost:${port}`);
  });
