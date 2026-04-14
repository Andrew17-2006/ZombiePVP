# 🧟 Zombie Arena

Легка 2D браузерна гра на React + TS + Node.js(Express), де ти відбиваєшся від хвиль зомбі ⚔️

---

## 🎮 Геймплей

* 👤 Керуєш персонажем (A / D)
* ⚔️ Атакуєш мечем (J або кнопка миші)
* 🧟 Зомбі спавняться з обох сторін
* 💀 Вбивай зомбі → отримуй монети
* 🏆 Топ гравців по кількості вбивств

---

## ⌨️ Управління

| Дія               |  Клавіша     |
| ----------------- | ------------ |
| Рух               | A / D        |
| Атака             | J / Left M   |
| (опц.) Стрибок    | W / Space    |
| (опц.) Присідання | Shift        |
| (опц.) Кувирок    | 2x A || 2x D |

---

## ⚙️ Технології

* ⚛️ React + TS(Frontend)
* 🌐 Node.js + Express (Backend)
* 🎨 TailwindCSS
* 🎞️ GIF анімації

---

## 🚀 Запуск проекту

### 1. Клонування

```bash
git clone https://github.com/Andrew17-2006/ZobbiePVP.git
cd ZobbiePVP
```

---

## 🔥 Backend

Перейди в папку сервера:

```bash
cd server
npm install
npm run dev
```

або:

```bash
npm start
```

Сервер запуститься на:

```
http://localhost:3000
```

---

## 🎮 Frontend

В іншому терміналі:

```bash
npm install
npm run dev
```

Відкрий:

```
http://localhost:5173
```

---

## 📡 API

| Endpoint         | Опис              |
| ---------------- | ----------------- |
| POST /player     | створення гравця  |
| POST /fight      | отримати нагороду |
| GET /leaderboard | топ гравців       |

---

## 🏆 Leaderboard

Leaderboard відображає:

* 💀 кількість вбивств
* 👤 username

---

## 🧠 Особливості

* 🔥 Smooth рух (game loop ~60fps)
* ⚔️ Комбо атаки (декілька анімацій)
* 🧟 AI зомбі (йдуть за гравцем)
* 💀 Анімації смерті + fade
* 📱 Кнопки для мобілки

---

## 📁 Структура

```
/src
  /assets
  /components
    GameScene.tsx
  App.tsx

/server
  index.js
```

---

## 👑 Автор

Andriy Veretelnyk (Andrew17-2006)

---

## ⭐ Якщо подобається

Постав ⭐ на репозиторій 😉
