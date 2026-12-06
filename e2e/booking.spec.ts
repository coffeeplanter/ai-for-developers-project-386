import { expect, test } from "@playwright/test";

import { createEventType } from "./api";

test("Гость проходит запись целиком: главная → тип встречи → слот → имя → подтверждение", async ({
  page,
}) => {
  const eventType = await createEventType({
    title: "Вводный звонок",
    description: "Знакомство и обсуждение задач",
    durationMinutes: 30,
  });

  await page.goto("/");

  await page.getByRole("link", { name: "Записаться на звонок" }).click();

  await expect(page).toHaveURL(/\/book$/);
  await page
    .getByRole("listitem")
    .filter({ has: page.getByRole("heading", { level: 2, name: eventType.title }) })
    .getByRole("button", { name: "Выбрать" })
    .click();

  // Календарь окна записи: первый свободный слот первого дня.
  const availabilities = page.getByRole("region", { name: "Свободные слоты" });
  await availabilities.getByRole("button").first().click();

  const bookingForm = page.getByRole("region", { name: "Бронирование" });
  await bookingForm.getByLabel("Имя").fill("Илья");
  await bookingForm.getByRole("button", { name: "Забронировать" }).click();

  const confirmation = page.getByRole("region", { name: "Бронирование создано" });
  await expect(confirmation).toBeVisible();
  await expect(confirmation.getByText(eventType.title)).toBeVisible();
});
