import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { listAvailabilities, listEventTypes, type AvailabilityDay, type EventType } from "../api";

type EventTypesState =
  | { status: "loading" }
  | { status: "loaded"; eventTypes: EventType[] }
  | { status: "error" };

type AvailabilitiesState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "loaded"; days: AvailabilityDay[] }
  | { status: "error" };

const dayFormatter = new Intl.DateTimeFormat("ru-RU", {
  timeZone: "Europe/Moscow",
  weekday: "long",
  day: "numeric",
  month: "long",
});

const timeFormatter = new Intl.DateTimeFormat("ru-RU", {
  timeZone: "Europe/Moscow",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

export function BookPage() {
  const [state, setState] = useState<EventTypesState>({ status: "loading" });
  const [selectedEventTypeId, setSelectedEventTypeId] = useState<string | null>(null);
  const [availabilities, setAvailabilities] = useState<AvailabilitiesState>({ status: "idle" });

  useEffect(() => {
    let cancelled = false;

    listEventTypes()
      .then((response) => {
        if (!cancelled) {
          setState({ status: "loaded", eventTypes: response.data ?? [] });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setState({ status: "error" });
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (selectedEventTypeId === null) {
      setAvailabilities({ status: "idle" });
      return;
    }

    let cancelled = false;
    setAvailabilities({ status: "loading" });

    listAvailabilities({ query: { eventTypeId: selectedEventTypeId } })
      .then((response) => {
        if (cancelled) {
          return;
        }

        if (response.error) {
          setAvailabilities({ status: "error" });
          return;
        }

        setAvailabilities({ status: "loaded", days: response.data ?? [] });
      })
      .catch(() => {
        if (!cancelled) {
          setAvailabilities({ status: "error" });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [selectedEventTypeId]);

  return (
    <main>
      <h1>Запись на звонок</h1>
      {state.status === "loading" && <p>Загрузка…</p>}
      {state.status === "error" && <p>Не удалось загрузить типы встреч. Попробуйте позже.</p>}
      {state.status === "loaded" &&
        (state.eventTypes.length === 0 ? (
          <p>Типов встреч пока нет</p>
        ) : (
          <ul className="event-types-list">
            {state.eventTypes.map((eventType) => (
              <li key={eventType.id}>
                <h2>{eventType.title}</h2>
                {eventType.description !== "" && <p>{eventType.description}</p>}
                <p className="event-type-duration">{eventType.durationMinutes} мин</p>
                <button
                  aria-pressed={selectedEventTypeId === eventType.id}
                  className="select-event-type"
                  type="button"
                  onClick={() => setSelectedEventTypeId(eventType.id)}
                >
                  Выбрать
                </button>
              </li>
            ))}
          </ul>
        ))}

      {selectedEventTypeId !== null && (
        <section aria-label="Свободные слоты" className="availability">
          <h2>Свободные слоты</h2>
          {availabilities.status === "loading" && <p>Загрузка слотов…</p>}
          {availabilities.status === "error" && (
            <p>Не удалось загрузить свободные слоты. Попробуйте позже.</p>
          )}
          {availabilities.status === "loaded" &&
            (availabilities.days.length === 0 ? (
              <p>Свободных слотов нет. Выберите другой тип встречи.</p>
            ) : (
              <ul className="availability-days">
                {availabilities.days.map((day) => (
                  <li key={day.date}>
                    <h3>{dayFormatter.format(new Date(day.date + "T00:00:00Z"))}</h3>
                    <ul className="slot-list">
                      {day.slots.map((slot) => (
                        <li key={slot.start}>
                          <button type="button">
                            {timeFormatter.format(new Date(slot.start))}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            ))}
        </section>
      )}

      <Link to="/">← На главную</Link>
    </main>
  );
}
