import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import { BookPage } from "./pages/BookPage";
import { HomePage } from "./pages/HomePage";

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<HomePage />} path="/" />
        <Route element={<BookPage />} path="/book" />
        <Route element={<Navigate replace to="/" />} path="*" />
      </Routes>
    </BrowserRouter>
  );
}
