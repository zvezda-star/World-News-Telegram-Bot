// Подключение парсера RSS-лент
const Parser = require("rss-parser");
const parser = new Parser();

// Вспомогательная функция для очистки текста от спецсимволов HTML, ломающих парсинг Telegram
function escapeHtml(text) {
  if (!text) return "";
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

// Запрос новостных материалов с ограничением по количеству
async function getLatestNews(query, count = 3) {
  try {
    const encodedQuery = encodeURIComponent(query);
    const url = `https://news.google.com/rss/search?q=${encodedQuery}&hl=ru&gl=RU&ceid=RU:ru`;

    const feed = await parser.parseURL(url);

    if (!feed.items || feed.items.length === 0) {
      return [];
    }

    const limitedItems = feed.items.slice(0, count);

    // Экранирование заголовков перед передачей в бота во избежание сбоев разметки HTML
    return limitedItems.map((item) => ({
      title: escapeHtml(item.title),
      link: item.link,
    }));
  } catch (error) {
    console.error("Ошибка в модуле newsService:", error);
    throw error;
  }
}

module.exports = { getLatestNews };
