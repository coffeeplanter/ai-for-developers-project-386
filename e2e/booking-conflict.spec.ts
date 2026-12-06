import { expect, test } from "@playwright/test";

import { createBooking, createEventType, listAvailabilities } from "./api";

test("Гость видит сообщение о занятом слоте, если слот заняли напрямую через API", async ({
  page,
}) => {
  const eventType = await createEventType({
    title: "Консультация",
    description: "Разбор конкретной задачи",
    durationMinutes: 45,
  });

  // Гость открыл страницу записи и выбрал тип: список свободных слотов у него в руках.
  await page.goto("/book");
  await page
    .getByRole("listitem")
    .filter({ has: page.getByRole("heading", { level: 2, name: eventType.title }) })
    .getByRole("button", { name: "Выбрать" })
    .click();

  const availabilities = page.getByRole("region", { name: "Свободные слоты" });
  const firstSlotButton = availabilities.getByRole("button").first();

  // Первый слот в UI — первый слот ответа /api/availabilities: сервер отдаёт
  // дни и слоты по возрастанию, UI рендерит их в том же порядке.
  const days = await listAvailabilities(eventType.id);
  const occupiedSlot = days.at(0)?.slots.at(0);
  if (occupiedSlot === undefined) {
    throw new Error("В окне записи нет свободных слотов для захвата");
  }

  // Слот занимает другой клиент напрямую через API, минуя UI.
  await createBooking({
    eventTypeId: eventType.id,
    start: occupiedSlot.start,
    guestName: "Другой гость",
  });

  // Гость кликает уже загруженный слот и отправляет форму.
  await firstSlotButton.click();

  const bookingForm = page.getByRole("region", { name: "Бронирование" });
  await bookingForm.getByLabel("Имя").fill("Илья");
  await bookingForm.getByRole("button", { name: "Забронировать" }).click();

  await expect(page.getByRole("alert")).toHaveText("Это время уже занято, выберите другой слот");
});
