interface CreateEventTypeInput {
  title: string;
  description: string;
  durationMinutes: number;
}

export type CreateEventTypeRequestResult =
  | { ok: true; value: CreateEventTypeInput }
  | { ok: false; message: string };

/**
 * Validates and normalizes an incoming create-event-type request body:
 * the title is trimmed, a missing description becomes an empty string.
 */
export function parseCreateEventTypeRequest(body: unknown): CreateEventTypeRequestResult {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { ok: false, message: "Тело запроса должно быть JSON-объектом" };
  }

  const raw = body as Record<string, unknown>;
  const knownFields = new Set(["title", "description", "durationMinutes"]);
  const unknownFields = Object.keys(raw).filter((field) => !knownFields.has(field));

  if (unknownFields.length > 0) {
    return { ok: false, message: `Недопустимые поля в запросе: ${unknownFields.join(", ")}` };
  }

  const title = typeof raw.title === "string" ? raw.title.trim() : raw.title;

  if (typeof title !== "string" || title.length < 1 || title.length > 200) {
    return { ok: false, message: "Название должно быть строкой от 1 до 200 символов" };
  }

  const description = raw.description === undefined ? "" : raw.description;

  if (typeof description !== "string") {
    return { ok: false, message: "Описание должно быть строкой" };
  }

  const durationMinutes = raw.durationMinutes;

  if (
    typeof durationMinutes !== "number" ||
    !Number.isInteger(durationMinutes) ||
    durationMinutes < 15 ||
    durationMinutes > 540
  ) {
    return { ok: false, message: "Длительность должна быть целым числом от 15 до 540 минут" };
  }

  return {
    ok: true,
    value: { title, description, durationMinutes },
  };
}
