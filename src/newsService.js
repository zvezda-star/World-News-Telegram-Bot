// Подключаю библиотеку rss-parser, чтобы читать новостные ленты интернета
const Parser = require("rss-parser");

// Создаю экземпляр парсера, через который буду делать запросы
const parser = new Parser();

/**
 * Функция, которая ищет новости по ключевому слову
 * @param {string} keyword - Слово, по которому ищем (например, "Космос")
 */
async function getLatestNews(keyword) {
  // Формирую ссылку на RSS Google Новостей.
  // Обязательно использую косые кавычки (бэктики), чтобы внутрь вставилась переменная keyword.
  // encodeURIComponent нужен, чтобы русский текст правильно закодировался в строку для ссылки.
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(keyword)}&hl=ru&gl=RU&ceid=RU:ru`;

  try {
    // Жду, пока парсер зайдет на сайт Гугла и скачает XML-страницу с новостями
    const feed = await parser.parseURL(url);

    // Гугл возвращает огромный список, но мне нужны только топ-3 свежих новостей.
    // С помощью slice(0, 3) отрезаю первые три элемента.
    const items = feed.items.slice(0, 3);

    // Перебираю эти 3 новости и вытаскиваю из них только заголовок (title) и ссылку (link)
    return items.map((item) => ({
      title: item.title,
      link: item.link,
    }));
  } catch (error) {
    // Если интернета нет или Гугл упал — вывожу ошибку в консоль, чтобы не гадать, почему не работает
    console.error("Что-то пошло не так при скачивании новостей:", error);
    // Возвращаю пустой массив, чтобы бот не сломался, а просто понял, что новостей нет
    return [];
  }
}

// Экспорт функции наружу, для вызова из файла bot.js
module.exports = { getLatestNews };
