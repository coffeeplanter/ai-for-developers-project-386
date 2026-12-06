import "@typespec/http";

using TypeSpec.Http;

@service(#{ title: "Календарь звонков" })
namespace CallCalendar;

/**
 * Тип встречи — формат звонка, который публикует Владелец.
 */
model EventType {
  /**
   * Идентификатор типа встречи; генерируется сервером.
   */
  @format("uuid")
  @visibility(Lifecycle.Read)
  id: string;

  /**
   * Название типа встречи.
   */
  title: string;

  /**
   * Описание типа встречи; может быть пустым.
   */
  description: string;

  /**
   * Длительность встречи в минутах.
   */
  durationMinutes: int32;
}

/**
 * Возвращает список типов встреч; на чистом состоянии — пустой массив.
 */
@route("/api/event-types")
@get
op listEventTypes(): EventType[];
