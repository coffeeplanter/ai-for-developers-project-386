import { describe, expect, it } from "vitest";

import { buildApp } from "../src/app.js";
import { createBookingStore } from "../src/store/bookings.js";

// Фиксированное «сегодня»: 15:00 Europe/Moscow, воскресенье 6 декабря 2026.
// Окно записи — с понедельника 2026-12-07, рабочие часы 09:00–18:00 MSK.
const TODAY = new Date("2026-12-06T12:00:00Z");

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

type TestApp = ReturnType<typeof buildApp>;

interface EventTypeJson {
  id: string;
  durationMinutes: number;
}

interface DayJson {
  date: string;
  slots: { start: string; end: string }[];
}

async function createEventTypeViaApi(
  app: TestApp,
  durationMinutes: number,
): Promise<EventTypeJson> {
  const response = await app.inject({
    method: "POST",
    url: "/api/event-types",
    payload: { title: "Звонок", description: "", durationMinutes },
  });

  expect(response.statusCode).toBe(201);
  return response.json() as EventTypeJson;
}

function postBooking(app: TestApp, payload: Record<string, unknown>) {
  return app.inject({ method: "POST", url: "/api/bookings", payload });
}

describe("POST /api/bookings", () => {
  it("creates a booking: 201, server-generated id, end = start + type duration", async () => {
    const bookings = createBookingStore();
    const app = buildApp({ today: () => TODAY, bookings });
    const eventType = await createEventTypeViaApi(app, 30);

    const response = await postBooking(app, {
      eventTypeId: eventType.id,
      start: "2026-12-08T06:00:00Z",
      guestName: "Илья",
    });

    expect(response.statusCode).toBe(201);
    const created = response.json();
    expect(created).toEqual({
      id: expect.stringMatching(UUID_PATTERN),
      eventTypeId: eventType.id,
      start: "2026-12-08T06:00:00Z",
      end: "2026-12-08T06:30:00Z",
      guestName: "Илья",
    });

    expect(bookings.list()).toEqual([
      {
        id: created.id,
        eventTypeId: eventType.id,
        start: new Date("2026-12-08T06:00:00Z"),
        end: new Date("2026-12-08T06:30:00Z"),
        guestName: "Илья",
      },
    ]);
  });

  it("removes the booked slot from the availabilities calendar", async () => {
    const app = buildApp({ today: () => TODAY });
    const eventType = await createEventTypeViaApi(app, 60);

    const booking = await postBooking(app, {
      eventTypeId: eventType.id,
      start: "2026-12-07T06:00:00Z",
      guestName: "Гость",
    });
    expect(booking.statusCode).toBe(201);

    const availabilities = await app.inject({
      method: "GET",
      url: "/api/availabilities",
      query: { eventTypeId: eventType.id },
    });
    const tomorrow = (availabilities.json() as DayJson[]).find((day) => day.date === "2026-12-07");

    expect(tomorrow?.slots.map((slot) => slot.start)).not.toContain("2026-12-07T06:00:00Z");
    expect(tomorrow?.slots.map((slot) => slot.start)).toContain("2026-12-07T07:00:00Z");
  });

  it("responds 404 with a message when the event type does not exist", async () => {
    const app = buildApp({ today: () => TODAY });

    const response = await postBooking(app, {
      eventTypeId: "00000000-0000-4000-8000-000000000000",
      start: "2026-12-07T06:00:00Z",
      guestName: "Илья",
    });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ message: "Тип встречи не найден" });
  });
});
