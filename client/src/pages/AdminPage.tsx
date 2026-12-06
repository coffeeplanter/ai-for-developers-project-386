import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";

import { createEventType, listEventTypes, type EventType } from "../api";

type EventTypesState =
  | { status: "loading" }
  | { status: "loaded"; eventTypes: EventType[] }
  | { status: "error" };

const emptyForm = { title: "", description: "", durationMinutes: "" };

export function AdminPage() {
  const [state, setState] = useState<EventTypesState>({ status: "loading" });
  const [form, setForm] = useState(emptyForm);
  const [createError, setCreateError] = useState<string | null>(null);
  const [reloadCount, setReloadCount] = useState(0);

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
  }, [reloadCount]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreateError(null);

    const { error } = await createEventType({
      body: {
        title: form.title,
        description: form.description,
        durationMinutes: Number(form.durationMinutes),
      },
    });

    if (error) {
      setCreateError(error.message);
      return;
    }

    setForm(emptyForm);
    setReloadCount((count) => count + 1);
  }

  return (
    <main>
      <h1>Страница владельца</h1>

      {state.status === "loading" && <p>Загрузка…</p>}
      {state.status === "error" && <p>Не удалось загрузить типы встреч. Попробуйте позже.</p>}
      {state.status === "loaded" &&
        (state.eventTypes.length === 0 ? (
          <p>Типов встреч пока нет — создайте первый</p>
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

      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="event-type-title">Название</label>
          <input
            id="event-type-title"
            type="text"
            value={form.title}
            onChange={(event) => setForm({ ...form, title: event.target.value })}
          />
        </div>
        <div>
          <label htmlFor="event-type-description">Описание</label>
          <textarea
            id="event-type-description"
            value={form.description}
            onChange={(event) => setForm({ ...form, description: event.target.value })}
          />
        </div>
        <div>
          <label htmlFor="event-type-duration">Длительность в минутах</label>
          <input
            id="event-type-duration"
            type="number"
            value={form.durationMinutes}
            onChange={(event) => setForm({ ...form, durationMinutes: event.target.value })}
          />
        </div>
        <button type="submit">Создать</button>
      </form>
      {createError !== null && (
        <p className="form-error" role="alert">
          {createError}
        </p>
      )}

      <Link to="/">← На главную</Link>
    </main>
  );
}
