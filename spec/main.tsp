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

/**
 * Свободный слот: интервал рабочего дня, на который Гость может записаться.
 */
model Slot {
  /**
   * Начало слота: UTC, ISO 8601 без миллисекунд (09:00 Europe/Moscow = 06:00Z).
   */
  start: utcDateTime;

  /**
   * Конец слота: UTC, ISO 8601 без миллисекунд.
   */
  end: utcDateTime;
}

/**
 * День окна записи и его свободные слоты.
 */
model AvailabilityDay {
  /**
   * Календарная дата в Europe/Moscow, формат YYYY-MM-DD.
   */
  @format("date")
  date: string;

  /**
   * Свободные слоты дня: старты от начала рабочих часов с шагом длительности
   * выбранного типа встречи; слот целиком помещается в рабочие часы.
   */
  slots: Slot[];
}

/**
 * Тип встречи не найден: 404 с сообщением об ошибке.
 */
@error
model NotFound {
  @statusCode
  statusCode: 404;

  @body
  body: ApiError;
}

/**
 * Возвращает свободные слоты на окно записи: 14 календарных дней, начиная
 * с завтрашнего, по рабочим часам 09:00–18:00 Europe/Moscow. Дни без
 * свободных слотов в ответ не включаются.
 */
@route("/api/availabilities")
@get
op listAvailabilities(
  @doc("Идентификатор выбранного типа встречи; несуществующий — 404.")
  @format("uuid")
  @query
  eventTypeId: string
): AvailabilityDay[] | NotFound;
