import { randomUUID } from "node:crypto";

/**
 * Бронирование: занятый Гостем интервал рабочего дня. Интервалы двух
 * бронирований не пересекаются, даже для разных типов встреч.
 */
export interface Booking {
  start: Date;
  end: Date;
}

/**
 * In-memory store of bookings (ADR-0002): a plain Map living in the server
 * process, so state resets on restart. Пока наполняется только напрямую
 * (тестами); создание броней через POST /api/bookings появится в #14.
 */
export function createBookingStore() {
  const bookings = new Map<string, Booking>();

  return {
    list(): Booking[] {
      return [...bookings.values()];
    },

    add(booking: Booking): void {
      bookings.set(randomUUID(), booking);
    },
  };
}

export type BookingStore = ReturnType<typeof createBookingStore>;
