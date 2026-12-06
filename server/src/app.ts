import fastify from "fastify";

import { createEventTypeStore } from "./store/eventTypes.js";
import { parseCreateEventTypeRequest } from "./validation/eventTypes.js";

export function buildApp() {
  const app = fastify({ logger: process.env.NODE_ENV !== "test" });
  const eventTypes = createEventTypeStore();

  app.get("/health", async () => ({ status: "ok" }));

  app.get("/api/event-types", async () => eventTypes.list());

  app.post("/api/event-types", async (request, reply) => {
    const parsed = parseCreateEventTypeRequest(request.body);

    if (!parsed.ok) {
      return reply.code(400).send({ message: parsed.message });
    }

    const eventType = eventTypes.create(parsed.value);
    return reply.code(201).send(eventType);
  });

  return app;
}
