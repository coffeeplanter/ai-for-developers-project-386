import fastify from "fastify";

import { formatUtcInstant, listAvailableDays } from "./availabilities.js";
import { createBooking } from "./bookings.js";
import { createBookingStore, type BookingStore } from "./store/bookings.js";
import { createEventTypeStore } from "./store/eventTypes.js";
import { parseCreateEventTypeRequest } from "./validation/eventTypes.js";

/**
 * Опции сборки приложения: «сегодня» окна записи и хранилище броней
 * вынесены аргументами для тестируемости; продакшен использует реальные
 * часы и собственное хранилище.
 */
export interface BuildAppOptions {
  today?: () => Date;
  bookings?: BookingStore;
}

export function buildApp(options: BuildAppOptions = {}) {
  const app = fastify({ logger: process.env.NODE_ENV !== "test" });
  const eventTypes = createEventTypeStore();
  const bookings = options.bookings ?? createBookingStore();
  const getToday = options.today ?? (() => new Date());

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

  app.get("/api/availabilities", async (request, reply) => {
    const eventTypeId = (request.query as Record<string, unknown>).eventTypeId;
    const eventType = typeof eventTypeId === "string" ? eventTypes.get(eventTypeId) : undefined;

    if (eventType === undefined) {
      return reply.code(404).send({ message: "Тип встречи не найден" });
    }

    return listAvailableDays({
      today: getToday(),
      durationMinutes: eventType.durationMinutes,
      bookings: bookings.list(),
    });
  });

  app.get("/api/bookings", async () => {
    const bookingListItems = bookings
      .list()
      .toSorted((a, b) => a.start.getTime() - b.start.getTime())
      .map((booking) => ({
        id: booking.id,
        eventTypeId: booking.eventTypeId,
        // Брони ссылаются только на существующие типы; empty string — на случай невозможного рассинхрона
        eventTypeTitle: eventTypes.get(booking.eventTypeId)?.title ?? "",
        start: formatUtcInstant(booking.start),
        end: formatUtcInstant(booking.end),
        guestName: booking.guestName,
      }));

    return bookingListItems;
  });

  app.post("/api/bookings", async (request, reply) => {
    const result = createBooking({
      body: request.body,
      today: getToday(),
      eventTypes,
      bookings,
    });

    if (!result.ok) {
      return reply.code(result.status).send({ message: result.message });
    }

    return reply.code(201).send({
      id: result.booking.id,
      eventTypeId: result.booking.eventTypeId,
      start: formatUtcInstant(result.booking.start),
      end: formatUtcInstant(result.booking.end),
      guestName: result.booking.guestName,
    });
  });

  return app;
}
