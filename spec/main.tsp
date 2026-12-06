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
 * Данные для создания типа встречи; идентификатор назначает сервер.
 */
model CreateEventTypeRequest {
  /**
   * Название типа встречи: от 1 до 200 символов после обрезки пробелов.
   */
  title: string;

  /**
   * Описание типа встречи: можно опустить, пустая строка допустима.
   */
  description?: string;

  /**
   * Длительность встречи в минутах: целое число от 15 до 540.
   */
  durationMinutes: int32;
}

/**
 * Тело любой ошибки API: человекочитаемое сообщение.
 */
model ApiError {
  /**
   * Человекочитаемое описание ошибки.
   */
  message: string;
}

/**
 * Успешное создание: 201 с созданным типом встречи.
 */
model CreatedEventType {
  @statusCode
  statusCode: 201;

  @body
  body: EventType;
}

/**
 * Нарушены правила полей создания типа встречи: 400 с сообщением об ошибке.
 */
@error
model BadRequest {
  @statusCode
  statusCode: 400;

  @body
  body: ApiError;
}

/**
 * Возвращает список типов встреч; на чистом состоянии — пустой массив.
 */
@route("/api/event-types")
@get
op listEventTypes(): EventType[];

/**
 * Создаёт тип встречи и возвращает созданную сущность с серверным идентификатором.
 */
@route("/api/event-types")
@post
op createEventType(@body body: CreateEventTypeRequest): CreatedEventType | BadRequest;
