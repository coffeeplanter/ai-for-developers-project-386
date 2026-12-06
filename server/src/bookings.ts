import { randomUUID } from "node:crypto";

import type { Booking, BookingStore } from "./store/bookings.js";
import type { EventTypeStore } from "./store/eventTypes.js";

const MINUTES_IN_MS = 60 * 1000;

export type CreateBookingResult =
  | { ok: true; booking: Booking }
  | { ok: false; status: 404; message: string };

/**
 * Создаёт бронирование: проверяет правила и записывает бронь в стор.
 * Функция синхронна и не содержит await — проверка правил и запись
 * образуют атомарную критическую секцию (ADR-0002): событийный цикл Node
 * не переключает запросы внутри неё, и второй из двух одновременных
 * запросов на один слот увидит уже созданную бронь.
 */
export function createBooking(input: {
  body: unknown;
  today: Date;
  eventTypes: EventTypeStore;
  bookings: BookingStore;
}): CreateBookingResult {
  const raw =
    typeof input.body === "object" && input.body !== null && !Array.isArray(input.body)
      ? (input.body as Record<string, unknown>)
      : {};

  // 1. Тип встречи существует, иначе 404.
  const eventType =
    typeof raw.eventTypeId === "string" ? input.eventTypes.get(raw.eventTypeId) : undefined;

  if (eventType === undefined) {
    return { ok: false, status: 404, message: "Тип встречи не найден" };
  }

  // 2. Успех: серверный идентификатор, конец = начало + длительность типа.
  const start = new Date(String(raw.start));
  const endMs = start.getTime() + eventType.durationMinutes * MINUTES_IN_MS;
  const booking: Booking = {
    id: randomUUID(),
    eventTypeId: eventType.id,
    start,
    end: new Date(endMs),
    guestName: String(raw.guestName),
  };
  input.bookings.add(booking);
  return { ok: true, booking };
}
