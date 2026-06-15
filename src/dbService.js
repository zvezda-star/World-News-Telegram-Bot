// Подключение встроенных модулей Node.js для работы с файловой системой и путями
const fs = require("fs");
const path = require("path");

// Определение абсолютного пути к файлу базы данных users.json в корне проекта
const dbPath = path.join(__dirname, "../users.json");

// Функция считывания данных из JSON-файла
function readDB() {
  try {
    // Проверка существования файла. Если файла нет, создается пустой объект
    if (!fs.existsSync(dbPath)) {
      fs.writeFileSync(dbPath, JSON.stringify({}), "utf8");
    }
    const data = fs.readFileSync(dbPath, "utf8");
    // Парсинг строки в объект JavaScript. Если файл пуст, возвращается пустой объект
    return JSON.parse(data || "{}");
  } catch (error) {
    console.error("Ошибка при чтении файла базы данных:", error);
    return {};
  }
}

// Функция записи обновленных данных в JSON-файл
function writeDB(data) {
  try {
    // Запись данных с форматированием в 2 пробела для читаемости структуры
    fs.writeFileSync(dbPath, JSON.stringify(data, null, 2), "utf8");
  } catch (error) {
    console.error("Ошибка при записи в файл базы данных:", error);
  }
}

// Функция получения настроек конкретного пользователя или создание дефолтных
function getUser(userId) {
  const db = readDB();
  // Если пользователь отсутствует в базе, инициализируется структура по умолчанию
  if (!db[userId]) {
    db[userId] = {
      newsCount: 3, // Начальный лимит новостей по умолчанию
      subscribe: {
        enabled: false, // Флаг активности утренней рассылки
        topic: "", // Ключевое слово для утренней рассылки
        time: "10:00", // Зафиксированное время отправки новостей
      },
    };
    writeDB(db);
  }
  return db[userId];
}

// Функция обновления конкретных параметров пользователя без перезаписи остальных полей
function updateUser(userId, updatedFields) {
  const db = readDB();
  db[userId] = { ...getUser(userId), ...updatedFields };
  writeDB(db);
}

// Функция выгрузки всей базы данных для работы планировщика рассылок
function getAllUsers() {
  return readDB();
}

// Экспорт функций модуля для использования в основном коде бота
module.exports = {
  getUser,
  updateUser,
  getAllUsers,
};
