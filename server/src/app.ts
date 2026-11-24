import fastify from "fastify";

export function buildApp() {
  const app = fastify({ logger: process.env.NODE_ENV !== "test" });

  app.get("/health", async () => ({ status: "ok" }));

  return app;
}
