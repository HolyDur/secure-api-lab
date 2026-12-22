# Secure API Lab (ЛПР №3)

Навчальний REST API на **Node.js** та **Express**, який демонструє маршрутизацію, middleware логування, автентифікацію через HTTP-заголовки (`X-Login`, `X-Password`), рольову авторизацію (`admin`) та обробку HTTP-статусів (`200`, `201`, `204`, `400`, `401`, `403`, `404`).

## Встановлення та запуск

```sh
npm install
npm start
```

Сервер працює на `http://localhost:3000` (порт можна змінити змінною середовища `PORT`).

Для автоматичної перевірки всіх маршрутів і статусів запустіть у другому терміналі:

```sh
npm test
```

## Облікові дані

| Роль | `X-Login` | `X-Password` |
| --- | --- | --- |
| User | `user1` | `password123` |
| Admin | `admin1` | `password123` |

## Архітектура Middleware

1. `loggingMiddleware` — логує дату, HTTP-метод і URL кожного запиту.
2. `authMiddleware` — перевіряє заголовки `X-Login` та `X-Password`; у разі відсутності або невалідних даних повертає `401 Unauthorized`.
3. `adminOnlyMiddleware` — перевіряє `req.user.role === 'admin'`; для звичайного користувача повертає `403 Forbidden`.
4. Fallback 404 та JSON error handler — повертають структуровані JSON-відповіді для невідомих маршрутів (`404`) та пошкодженого JSON (`400`).

```js
const authMiddleware = (req, res, next) => {
  const login = req.get('X-Login');
  const password = req.get('X-Password');
  const user = users.find((candidate) => candidate.login === login && candidate.password === password);

  if (!user) {
    return res.status(401).json({
      message: 'Authentication failed. Provide valid credentials in the X-Login and X-Password headers.',
    });
  }

  req.user = { login: user.login, role: user.role };
  return next();
};

const adminOnlyMiddleware = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Access denied. Admin role required.' });
  }

  return next();
};
```

## Ендпоїнти API

| Метод і маршрут | Доступ | Опис | Статуси |
| --- | --- | --- | --- |
| `GET /` | Публічний | Перевірка працездатності сервера | `200` |
| `GET /documents` | User, Admin | Отримати список документів | `200`, `401` |
| `POST /documents` | User, Admin | Створити новий документ (`title`, `content`) | `201`, `400`, `401` |
| `DELETE /documents/:id` | User, Admin | Видалити документ за ID | `204`, `404`, `401` |
| `GET /employees` | Лише Admin | Отримати список співробітників | `200`, `401`, `403` |
| `GET /non-existent` | Будь-хто | Неіснуючий маршрут | `404` |

## Скріншоти тестування в Postman

### 1. Успішний запит (`200 OK`) — `GET /documents` (з заголовками `user1`)

![Postman 200 OK GET /documents](docs/screenshots/01-get-documents-200.png)

```json
[
  {
    "id": 1,
    "title": "Company Policy v1.0",
    "content": "All employees must adhere to the company policy."
  },
  {
    "id": 2,
    "title": "Onboarding Guide for New Hires",
    "content": "Welcome to our company! Here are the first steps..."
  }
]
```

### 2. Помилка автентифікації (`401 Unauthorized`) — `GET /documents` без заголовків

![Postman 401 Unauthorized](docs/screenshots/02-unauthorized-401.png)

```json
{
  "message": "Authentication failed. Provide valid credentials in the X-Login and X-Password headers."
}
```

### 3. Помилка авторизації (`403 Forbidden`) — `GET /employees` із правами `user1`

![Postman 403 Forbidden](docs/screenshots/03-forbidden-403.png)

```json
{
  "message": "Access denied. Admin role required."
}
```

### 4. Неіснуючий маршрут (`404 Not Found`) — `GET /non-existent`

![Postman 404 Not Found](docs/screenshots/04-not-found-404.png)

```json
{
  "message": "Route not found."
}
```

## Postman-колекція

Колекція для тестування всіх сценаріїв розташована у файлі [`postman/secure-api-lab.postman_collection.json`](postman/secure-api-lab.postman_collection.json).
