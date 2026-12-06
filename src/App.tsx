import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";

function App() {
  // Храним текст из адресной строки в памяти компонента
  const [url, setUrl] = useState("https://google.com");

  // 1. Функция для перехода по адресу из строки
  async function handleNavigate(e: React.FormEvent) {
    e.preventDefault(); // Не даём самой панели toolbar перезагрузиться при отправке формы
    try {
      await invoke("navigate", { url }); // Вызываем функцию navigate в Rust
    } catch (error) {
      console.error("Ошибка перехода:", error);
    }
  }

  // 2. Функция для кнопки "Обновить"
  async function handleReload() {
    try {
      await invoke("reload"); // Вызываем функцию reload в Rust (аргументы не нужны)
    } catch (error) {
      console.error("Ошибка перезагрузки:", error);
    }
  }

  // 3. Функция для кнопки "Домой"
  async function handleHome() {
    const homeUrl = "https://google.com";
    setUrl(homeUrl); // Обновляем текст в адресной строке, чтобы он совпадал с домашней страницей
    try {
      await invoke("home"); // Вызываем функцию home в Rust
    } catch (error) {
      console.error("Ошибка перехода домой:", error);
    }
  }

  // Общие стили для кнопок навигации, чтобы не дублировать код
  const navButtonStyle: React.CSSProperties = {
    padding: "8px 12px",
    fontSize: "16px",
    borderRadius: "6px",
    border: "1px solid #444",
    backgroundColor: "#2d2d2d",
    color: "#fff",
    cursor: "pointer",
  };

  return (
    <form
      onSubmit={handleNavigate}
      style={{
        display: "flex",
        gap: "8px",
        padding: "16px",
        backgroundColor: "#1e1e1e",
        height: "100vh",
        boxSizing: "border-box",
        alignItems: "center",
      }}
    >
      {/* ВАЖНО: type="button" нужен, чтобы клик по этим кнопкам не отправлял форму (не вызывал handleNavigate) */}
      <button type="button" onClick={handleReload} style={navButtonStyle} title="Обновить страницу">
        ↻
      </button>

      <button type="button" onClick={handleHome} style={navButtonStyle} title="Домашняя страница">
        🏠
      </button>

      <input
        type="text"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        placeholder="Введите адрес сайта..."
        style={{
          flex: 1,
          padding: "8px 12px",
          fontSize: "14px",
          borderRadius: "6px",
          border: "1px solid #444",
          backgroundColor: "#2d2d2d",
          color: "#fff",
        }}
      />

      {/* У этой кнопки type="submit", поэтому она срабатывает и по клику, и по нажатию Enter в поле ввода */}
      <button
        type="submit"
        style={{
          padding: "8px 16px",
          fontSize: "14px",
          borderRadius: "6px",
          border: "none",
          backgroundColor: "#0078d4",
          color: "#fff",
          cursor: "pointer",
        }}
      >
        Перейти
      </button>
    </form>
  );
}

export default App;
