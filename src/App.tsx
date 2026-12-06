import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";

interface Tab {
  id: string;
  title: string;
  url: string;
}

function App() {
  const [tabs, setTabs] = useState<Tab[]>([
    { id: "tab-1", title: "Google", url: "https://google.com" },
  ]);
  const [activeTabId, setActiveTabId] = useState<string>("tab-1");
  const [urlInput, setUrlInput] = useState<string>("https://google.com");
  const [tabCounter, setTabCounter] = useState<number>(2);

  // 1. Создание новой вкладки по кнопке "+"
  async function handleCreateTab() {
    const newId = `tab-${tabCounter}`;
    const defaultUrl = "https://google.com";

    setTabCounter((prev) => prev + 1);
    setTabs((prev) => [...prev, { id: newId, title: `Вкладка ${tabCounter}`, url: defaultUrl }]);
    setActiveTabId(newId);
    setUrlInput(defaultUrl);

    try {
      await invoke("vkladish", { tabId: newId });
      await invoke("switch_tab", { tabId: newId });
    } catch (error) {
      console.error("Ошибка создания вкладки:", error);
    }
  }

  // 2. Переключение между вкладками
  async function handleSelectTab(tab: Tab) {
    setActiveTabId(tab.id);
    setUrlInput(tab.url);

    try {
      await invoke("switch_tab", { tabId: tab.id });
    } catch (error) {
      console.error("Ошибка переключения вкладки:", error);
    }
  }

  // 3. Закрытие вкладки и освобождение ОЗУ через webview.close()
  async function handleCloseTab(e: React.MouseEvent, tabIdToClose: string) {
    e.stopPropagation(); // Не даём клику по крестику сработать как клик по самой вкладке

    // Не закрываем последнюю оставшуюся вкладку (или можно закрывать окно целиком)
    if (tabs.length === 1) return;

    const updatedTabs = tabs.filter((t) => t.id !== tabIdToClose);
    setTabs(updatedTabs);

    try {
      // Вызываем вашу функцию close в Rust — процесс WebKit/WebView2 сразу выгружается из памяти
      await invoke("close", { tabId: tabIdToClose });

      // Если закрыли текущую активную вкладку — переключаемся на последнюю из оставшихся
      if (activeTabId === tabIdToClose) {
        const nextTab = updatedTabs[updatedTabs.length - 1];
        setActiveTabId(nextTab.id);
        setUrlInput(nextTab.url);
        await invoke("switch_tab", { tabId: nextTab.id });
      }
    } catch (error) {
      console.error("Ошибка закрытия вкладки:", error);
    }
  }

  // 4. Переход по адресу
  async function handleNavigate(e: React.FormEvent) {
    e.preventDefault();

    let formattedUrl = urlInput.trim();
    if (!formattedUrl.startsWith("http://") && !formattedUrl.startsWith("https://")) {
      formattedUrl = `https://${formattedUrl}`;
      setUrlInput(formattedUrl);
    }

    setTabs((prev) =>
      prev.map((tab) =>
        tab.id === activeTabId
          ? { ...tab, url: formattedUrl, title: formattedUrl.replace(/^https?:\/\//, "").split("/")[0] }
          : tab
      )
    );

    try {
      await invoke("navigate", { url: formattedUrl, tabId: activeTabId });
    } catch (error) {
      console.error("Ошибка перехода:", error);
    }
  }

  // 5. Перезагрузка текущей вкладки
  async function handleReload() {
    try {
      await invoke("reload", { tabId: activeTabId });
    } catch (error) {
      console.error("Ошибка перезагрузки:", error);
    }
  }

  // 6. Возврат на домашнюю страницу
  async function handleHome() {
    const homeUrl = "https://google.com";
    setUrlInput(homeUrl);

    setTabs((prev) =>
      prev.map((tab) => (tab.id === activeTabId ? { ...tab, url: homeUrl, title: "Google" } : tab))
    );

    try {
      await invoke("home", { tabId: activeTabId });
    } catch (error) {
      console.error("Ошибка перехода домой:", error);
    }
  }

  const navButtonStyle: React.CSSProperties = {
    padding: "4px 10px",
    fontSize: "14px",
    borderRadius: "6px",
    border: "1px solid #444",
    backgroundColor: "#2d2d2d",
    color: "#fff",
    cursor: "pointer",
  };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100vh",
        backgroundColor: "#181818",
        padding: "6px 10px",
        boxSizing: "border-box",
        gap: "6px",
        userSelect: "none",
      }}
    >
      {/* Верхний ряд: полоска вкладок с кнопкой закрытия и "+" */}
      <div style={{ display: "flex", alignItems: "center", gap: "4px", overflowX: "auto" }}>
        {tabs.map((tab) => {
          const isActive = tab.id === activeTabId;
          return (
            <div
              key={tab.id}
              onClick={() => handleSelectTab(tab)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                padding: "4px 8px 4px 12px",
                fontSize: "12px",
                borderRadius: "6px",
                backgroundColor: isActive ? "#333333" : "#222222",
                color: isActive ? "#ffffff" : "#999999",
                cursor: "pointer",
                maxWidth: "160px",
              }}
            >
              <span
                style={{
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {tab.title}
              </span>

              {tabs.length > 1 && (
                <button
                  type="button"
                  onClick={(e) => handleCloseTab(e, tab.id)}
                  title="Закрыть вкладку"
                  style={{
                    border: "none",
                    background: "transparent",
                    color: "#888",
                    cursor: "pointer",
                    padding: "0 2px",
                    fontSize: "13px",
                    lineHeight: 1,
                  }}
                >
                  ×
                </button>
              )}
            </div>
          );
        })}

        <button
          type="button"
          onClick={handleCreateTab}
          title="Новая вкладка"
          style={{
            padding: "2px 8px",
            fontSize: "16px",
            borderRadius: "6px",
            border: "none",
            backgroundColor: "transparent",
            color: "#cccccc",
            cursor: "pointer",
          }}
        >
          +
        </button>
      </div>

      {/* Нижний ряд: кнопки управления и адресная строка */}
      <form onSubmit={handleNavigate} style={{ display: "flex", gap: "6px", alignItems: "center" }}>
        <button type="button" onClick={handleReload} style={navButtonStyle} title="Обновить">
          ↻
        </button>

        <button type="button" onClick={handleHome} style={navButtonStyle} title="Домой">
          🏠
        </button>

        <input
          type="text"
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          placeholder="Введите адрес сайта..."
          style={{
            flex: 1,
            padding: "5px 10px",
            fontSize: "13px",
            borderRadius: "6px",
            border: "1px solid #444",
            backgroundColor: "#2d2d2d",
            color: "#fff",
            outline: "none",
          }}
        />

        <button
          type="submit"
          style={{
            padding: "5px 14px",
            fontSize: "13px",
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
    </div>
  );
}

export default App;
