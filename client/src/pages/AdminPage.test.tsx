import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AdminPage } from "./AdminPage";

const api = vi.hoisted(() => ({
  createEventType: vi.fn(),
  listEventTypes: vi.fn(),
}));

vi.mock("../api", () => api);

function renderAdminPage() {
  return render(
    <MemoryRouter>
      <AdminPage />
    </MemoryRouter>,
  );
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("страница владельца", () => {
  it("показывает пустое состояние, когда типов встреч нет", async () => {
    api.listEventTypes.mockResolvedValue({ data: [] });

    renderAdminPage();

    expect(screen.getByRole("heading", { level: 1, name: "Страница владельца" })).toBeTruthy();
    await waitFor(() => {
      expect(screen.getByText("Типов встреч пока нет — создайте первый")).toBeTruthy();
    });
    expect(screen.getByRole("link", { name: "← На главную" }).getAttribute("href")).toBe("/");
  });

  it("создаёт тип встречи и перезагружает список", async () => {
    const createdType = {
      id: "3e6ac1b8-5f4c-4d1e-9a3f-2b5d1f0a9c88",
      title: "Знакомство",
      description: "Познакомимся и обсудим задачи",
      durationMinutes: 30,
    };
    api.listEventTypes.mockResolvedValueOnce({ data: [] });
    api.listEventTypes.mockResolvedValueOnce({ data: [createdType] });
    api.createEventType.mockResolvedValue({ data: createdType, error: undefined });

    renderAdminPage();

    fireEvent.change(screen.getByLabelText("Название"), { target: { value: "Знакомство" } });
    fireEvent.change(screen.getByLabelText("Описание"), {
      target: { value: "Познакомимся и обсудим задачи" },
    });
    fireEvent.change(screen.getByLabelText("Длительность в минутах"), { target: { value: "30" } });
    fireEvent.click(screen.getByRole("button", { name: "Создать" }));

    await waitFor(() => {
      expect(api.createEventType).toHaveBeenCalledWith({
        body: {
          title: "Знакомство",
          description: "Познакомимся и обсудим задачи",
          durationMinutes: 30,
        },
      });
    });
    await waitFor(() => {
      expect(api.listEventTypes).toHaveBeenCalledTimes(2);
    });
    await waitFor(() => {
      expect(screen.getByRole("heading", { level: 2, name: "Знакомство" })).toBeTruthy();
    });
  });

  it("показывает ошибку создания из тела ответа API", async () => {
    api.listEventTypes.mockResolvedValue({ data: [] });
    api.createEventType.mockResolvedValue({
      data: undefined,
      error: { message: "Название встречи обязательно" },
    });

    renderAdminPage();

    fireEvent.change(screen.getByLabelText("Название"), { target: { value: "Знакомство" } });
    fireEvent.change(screen.getByLabelText("Длительность в минутах"), { target: { value: "5" } });
    fireEvent.click(screen.getByRole("button", { name: "Создать" }));

    await waitFor(() => {
      expect(screen.getByText("Название встречи обязательно")).toBeTruthy();
    });
    expect(api.listEventTypes).toHaveBeenCalledTimes(1);
  });
});
