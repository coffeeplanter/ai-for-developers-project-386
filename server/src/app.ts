import fastify from "fastify";

import { createEventTypeStore } from "./store/eventTypes.js";

export function buildApp() {
  const app = fastify({ logger: process.env.NODE_ENV !== "test" });
  const eventTypes = createEventTypeStore();

  app.get("/health", async () => ({ status: "ok" }));

  app.get("/api/event-types", async () => eventTypes.list());

  return app;
}
