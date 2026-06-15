// Импорт библиотек, методов парсинга и функций управления конфигурациями
const { Telegraf } = require("telegraf");
const { getLatestNews } = require("./newsService");
const { getUser, updateUser, getAllUsers } = require("./dbService");
require("dotenv").config();

const bot = new Telegraf(process.env.BOT_TOKEN);

// ====================================================================
// ОБРАБОТКА ИНТЕРФЕЙСНЫХ КОМАНД
// ====================================================================

// Выполнение команды /start. Регистрация пользователя и вывод меню
bot.start((ctx) => {
  const userId = ctx.from.id;
  getUser(userId);

  ctx.reply(
    "Привет! Добро пожаловать в World News Bot.\n\n" +
      "Я выполняю функции персонального новостного агрегатора. Отправь мне любое ключевое слово или фразу (например: Космос, IT, Наука), и я выведу список актуальных мировых событий по этой теме.\n\n" +
      "Доступные команды управления системой:\n" +
      "/help - Отобразить подробную инструкцию и синтаксис команд\n" +
      "/settings - Конфигурация лимитов вывода новостей и утренней подписки\n" +
      "/about - Информация о технической составляющей проекта и авторах\n" +
      "/privacy_policy - Официальное положение о конфиденциальности",
  );
});

// Выполнение команды /help
bot.command("help", (ctx) => {
  ctx.reply(
    "Справочник по командам бота:\n\n" +
      "1. Поиск в реальном времени: Отправь в чат обычное текстовое сообщение с ключевым словом.\n" +
      "2. Настройка лимитов (/settings): Переключение режимов вывода (3, 5 или 7 новостей) и управление автоматической утренней доставкой.\n" +
      "3. Описание системы (/about): Технические параметры.\n" +
      "4. Защита данных (/privacy_policy): Информация о хранении профилей.",
  );
});

// Выполнение команды /about с использованием HTML для интеграции ссылки в текст
bot.command("about", (ctx) => {
  ctx.replyWithHTML(
    "World News Telegram Bot\n\n" +
      "Приложение функционирует как асинхронный агрегатор данных на платформе Node.js с использованием фреймворка Telegraf.\n\n" +
      "Парсинг информационных потоков осуществляется в реальном времени через открытые шлюзы RSS Google News.\n\n" +
      'Исходный код проекта открыт и размещен в репозитории на <a href="https://github.com/zvezda-star/World-News-Telegram-Bot">GitHub</a>.',
  );
});

// Выполнение команды /privacy_policy
bot.command("privacy_policy", (ctx) => {
  ctx.reply(
    "Политика конфиденциальности World News Bot\n\n" +
      "Правила обработки пользовательской информации:\n\n" +
      "1. Хранение идентификаторов: В базе данных сохраняется исключительно числовой Telegram ID пользователя для обеспечения работы индивидуальных настроек и таймера.\n" +
      "2. Приватность запросов: Система не ведет логирование текстовых сообщений, имен, фамилий или юзернеймов. Поисковые запросы обрабатываются в оперативной памяти без записи на диск.\n" +
      "3. Безопасность: Данные пользователей не передаются третьим лицам и находятся в изолированном локальном хранилище.\n" +
      "4. Сброс настроек: При блокировке или остановке бота профиль пользователя деактивируется автоматически.",
  );
});

// Вывод навигационной панели конфигурации подписок и лимитов новостей
bot.command("settings", (ctx) => {
  const userId = ctx.from.id;
  const userSettings = getUser(userId);

  const subStatus = userSettings.subscribe.enabled
    ? "Включена (Тема: " +
      userSettings.subscribe.topic +
      ", Время отправки: " +
      userSettings.subscribe.time +
      ")"
    : "Выключена";

  ctx.reply(
    "Панель конфигурации профиля\n\n" +
      "Текущий лимит новостей на запрос: " +
      userSettings.newsCount +
      "\n" +
      "Автоматическая рассылка: " +
      subStatus +
      "\n\n" +
      "Для изменения параметров используйте следующие команды:\n\n" +
      "Выбор количества выводимых новостей:\n" +
      "/set_3 - Установить лимит в 3 новости\n" +
      "/set_5 - Установить лимит в 5 новостей\n" +
      "/set_7 - Установить лимит в 7 новостей\n\n" +
      "Управление автоматической рассылкой новостей:\n" +
      "1. Для активации подписки отправьте команду и тему через пробел:\n" +
      "/subscribe название_темы (Пример: /subscribe IT)\n" +
      "2. Для изменения времени рассылки отправьте команду и время через пробел:\n" +
      "/set_time ЧЧ:ММ (Пример: /set_time 08:30 или /set_time 15:45)\n\n" +
      "Для деактивации рассылки введите:\n" +
      "/unsubscribe",
  );
});

// Изменение количественных параметров выдачи контента (запись в JSON)
bot.command("set_3", (ctx) => {
  updateUser(ctx.from.id, { newsCount: 3 });
  ctx.reply("Конфигурация обновлена. Лимит вывода установлен на 3 новости.");
});

bot.command("set_5", (ctx) => {
  updateUser(ctx.from.id, { newsCount: 5 });
  ctx.reply("Конфигурация обновлена. Лимит вывода установлен на 5 новостей.");
});

bot.command("set_7", (ctx) => {
  updateUser(ctx.from.id, { newsCount: 7 });
  ctx.reply("Конфигурация обновлена. Лимит вывода установлен на 7 новостей.");
});

// Настройка кастомного времени для ежедневной рассылки
bot.command("set_time", (ctx) => {
  const userId = ctx.from.id;
  const timeInput = ctx.message.text.split(" ").slice(1).join(" ").trim();

  // Регулярное выражение для проверки валидности формата времени ЧЧ:ММ
  const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;

  if (!timeInput || !timeRegex.test(timeInput)) {
    return ctx.reply(
      "Ошибка: Неверный формат времени. Введите команду в формате: /set_time 08:30",
    );
  }

  // Приведение времени к единому стандарту HH:MM (добавление ведущего нуля, если нужно)
  const [hours, minutes] = timeInput.split(":");
  const formattedTime = `${hours.padStart(2, "0")}:${minutes.padStart(2, "0")}`;

  const userSettings = getUser(userId);
  updateUser(userId, {
    subscribe: {
      ...userSettings.subscribe,
      time: formattedTime,
    },
  });

  ctx.reply(
    `Конфигурация обновлена. Время автоматической рассылки установлено на ${formattedTime}.`,
  );
});

// Активация триггера ежедневной рассылки новостей по указанной теме
bot.command("subscribe", (ctx) => {
  const userId = ctx.from.id;
  const topic = ctx.message.text.split(" ").slice(1).join(" ").trim();

  if (!topic) {
    return ctx.reply(
      "Ошибка: Не указана тема подписки. Введите команду в формате: /subscribe IT",
    );
  }

  const userSettings = getUser(userId);
  updateUser(userId, {
    subscribe: {
      ...userSettings.subscribe,
      enabled: true,
      topic: topic,
    },
  });

  ctx.reply(
    `Подписка активна. Каждое утро в ${userSettings.subscribe.time} бот пришлет свежие новости по теме: ${topic} (Лимит: ${userSettings.newsCount} шт.).`,
  );
});

// Отключение механизма автоматической рассылки для профиля
bot.command("unsubscribe", (ctx) => {
  const userId = ctx.from.id;
  const userSettings = getUser(userId);

  updateUser(userId, {
    subscribe: {
      ...userSettings.subscribe,
      enabled: false,
    },
  });

  ctx.reply("Автоматическая рассылка новостей отключена.");
});

// ====================================================================
// ПОИСКОВЫЙ ДВИЖОК (ИСПОЛЬЗОВАНИЕ РЕЖИМА HTML ДЛЯ ИНТЕГРАЦИИ ССЫЛОК)
// ====================================================================
bot.on("text", async (ctx) => {
  const query = ctx.message.text;
  const userId = ctx.from.id;

  const userSettings = getUser(userId);
  const count = userSettings.newsCount;

  await ctx.reply(
    `Выполняется поиск ${count} новостей по запросу "${query}"...`,
  );

  try {
    const news = await getLatestNews(query, count);

    if (news.length === 0) {
      return ctx.reply(
        "По данному ключевому слову новостей не найдено. Попробуйте изменить запрос.",
      );
    }

    // Формирование сообщения с HTML разметкой. Ссылка интегрирована в заголовок
    let responseMessage = `Результаты поиска по запросу "${query}":\n\n`;
    news.forEach((item, index) => {
      responseMessage += `${index + 1}. <a href="${item.link}">${item.title}</a>\n\n`;
    });

    // Отправка в режиме HTML с отключением громоздких превью-карточек сайтов
    await ctx.replyWithHTML(responseMessage, {
      link_preview_options: { is_disabled: true },
    });
  } catch (error) {
    console.error("Ошибка в обработчике текстовых сообщений бота:", error);
    await ctx.reply(
      "Произошла системная ошибка при получении данных. Попробуйте повторить запрос позже.",
    );
  }
});

// ====================================================================
// ПЛАНИРОВЩИК АВТОМАТИЧЕСКИХ РАССЫЛОК (ИНТЕРВАЛ 60 СЕКУНД)
// ====================================================================
setInterval(async () => {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(2, "0");
  const currentTime = `${hours}:${minutes}`;

  const allUsers = getAllUsers();

  for (const userId in allUsers) {
    const user = allUsers[userId];

    // Проверка совпадения динамического времени пользователя с текущим временем системы
    if (
      user.subscribe &&
      user.subscribe.enabled &&
      user.subscribe.time === currentTime
    ) {
      if (now.getSeconds() < 10) {
        try {
          const news = await getLatestNews(
            user.subscribe.topic,
            user.newsCount,
          );
          if (news.length > 0) {
            let message = `Ежедневная рассылка новостей по вашей подписке (${user.subscribe.topic}):\n\n`;
            news.forEach((item, index) => {
              message += `${index + 1}. <a href="${item.link}">${item.title}</a>\n\n`;
            });
            // Отправка рассылки в режиме HTML
            await bot.telegram.sendMessage(userId, message, {
              parse_mode: "HTML",
              link_preview_options: { is_disabled: true },
            });
          }
        } catch (err) {
          console.error(
            `Не удалось отправить автоматическую рассылку пользователю ${userId}:`,
            err,
          );
        }
      }
    }
  }
}, 60000);

bot
  .launch()
  .then(() =>
    console.log("Сетевой шлюз бота запущен. Система работает с базой JSON."),
  )
  .catch((err) => console.error("Ошибка инициализации при запуске бота:", err));

process.once("SIGINT", () => bot.stop("SIGINT"));
process.once("SIGTERM", () => bot.stop("SIGTERM"));
