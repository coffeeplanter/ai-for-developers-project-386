import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { listEventTypes, type EventType } from "../api";

type EventTypesState =
  | { status: "loading" }
  | { status: "loaded"; eventTypes: EventType[] }
  | { status: "error" };

export function BookPage() {
  const [state, setState] = useState<EventTypesState>({ status: "loading" });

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
              </li>
            ))}
          </ul>
        ))}
      <Link to="/">← На главную</Link>
    </main>
  );
}
