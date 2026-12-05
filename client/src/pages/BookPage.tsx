import { Link } from "react-router-dom";

export function BookPage() {
  return (
    <main>
      <h1>Запись на звонок</h1>
      <p>
        Бронирование в разработке: после этапа проектирования здесь появится выбор типов встреч и
        свободного времени.
      </p>
      <Link to="/">← На главную</Link>
    </main>
  );
}
