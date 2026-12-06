import { describe, expect, it } from "vitest";

import { buildApp } from "../src/app.js";

describe("GET /api/event-types", () => {
  it("responds 200 with an empty list of event types on a clean state", async () => {
    const app = buildApp();

    const response = await app.inject({ url: "/api/event-types" });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual([]);
  });
});
