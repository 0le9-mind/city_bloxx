# City Bloxx — Telegram Mini App (стиль Nokia X2-00)

Класична гра про будівництво веж: кран гойдає поверх, ти торкаєшся екрана, щоб скинути його.
Без фреймворків і без mp3: усе малюється на `<canvas>`, звук синтезується через Web Audio.

## Структура файлів

```
index.html           — розмітка екранів (меню, налаштування, лідери, пауза, результат)
style.css            — ретро-стиль, масштабування під екран
game.js              — гра, режими, місто, меню
audio.js             — синтезатор звуків і мелодія (Web Audio)
i18n.js              — переклади: uk (за замовчуванням), en, es, de, fr, pt
firebase-config.js   — СЮДИ вставляєш ключі Firebase
firebase.js          — Firestore + запасний варіант localStorage
README.md            — ця інструкція (на сайт заливати не обов'язково)
```

Усе лежить в одній папці, у корені репозиторію.

## Як грати

- **На рекорд**: будуй вежу якомога вищу. Дивишся на кран і торкаєшся екрана, коли поверх над вежею.
  Зміщення обрізає виступаючу частину (вежа звужується). Потрапляння майже в центр (±3 px) — «Ідеально!»,
  зірочки, комбо й множник очок. Три ідеальні поспіль повертають ширину. Повний промах — кінець спроби.
  Нові типи поверхів відкриваються з висотою: 5, 10, 15, 20, 30 поверхів.
- **Будуємо місто**: обираєш відкритий тип будинку, будуєш потрібну кількість поверхів (3 життя).
  Готовий будинок з'являється у місті, за ідеальні влучання та завершення нараховуються зірки,
  а зірки відкривають нові типи. Місто можна оглянути свайпом.

Збереження: `localStorage` (завжди) + Firebase (якщо налаштований).

## Крок 1. Перевірка локально

Відкрий `index.html` у браузері (краще через локальний сервер: `python -m http.server`).
Поза Telegram гра працює так само, лише без даних користувача. Space/Enter скидає поверх на комп'ютері.

## Крок 2. Firebase (за бажанням, гра працює і без нього)

1. <https://console.firebase.google.com> → **Add project**.
2. **Build → Firestore Database → Create database** (режим production, найближчий регіон).
3. **Project settings → General → Your apps → Web (`</>`)** → зареєструй застосунок → скопіюй об'єкт `firebaseConfig`.
4. Встав значення у `firebase-config.js` (`apiKey`, `projectId` тощо).
5. **Firestore → Rules** → встав і натисни **Publish**:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{db}/documents {
    match /players/{id} {
      allow read: if true;
      allow create, update: if request.resource.data.keys().hasOnly(
            ['name','best','bestH','stars','city','buildings','updated'])
        && request.resource.data.name is string && request.resource.data.name.size() <= 32
        && request.resource.data.best is int && request.resource.data.best >= 0
        && request.resource.data.best <= 1000000
        && request.resource.data.bestH is int && request.resource.data.bestH <= 1000
        && request.resource.data.stars is int && request.resource.data.stars <= 1000000
        && request.resource.data.city is list && request.resource.data.city.size() <= 60;
      allow delete: if false;
    }
  }
}
```

Що зберігається: документ `players/tg_<id>` з полями `name`, `best`, `bestH`, `stars`, `city`, `buildings`.
Лідерборд читає топ-20 за `best`.

**Важливо про безпеку.** Мініап не перевіряє підпис Telegram (`initData`), тому технічно
вправний користувач може записати собі фальшивий рекорд. Правила вище лише обмежують розмір і формат даних.
Для чесного рейтингу потрібна перевірка `initData` на сервері (наприклад, Cloud Function), а це вже окрема робота.

Якщо Firebase не налаштований або немає мережі, гра мовчки працює з `localStorage`,
а лідерборд показує твої найкращі результати.

## Крок 3. GitHub Pages

1. На <https://github.com> → **New repository** (наприклад, `city-bloxx`, **Public**).
2. **Add file → Upload files** → перетягни всі файли (без папок) → **Commit changes**.
3. **Settings → Pages → Build and deployment**: Source = **Deploy from a branch**,
   Branch = **main**, папка **/ (root)** → **Save**.
4. Через 1–2 хвилини сайт буде за адресою `https://<твій-логін>.github.io/city-bloxx/`.
   Telegram вимагає **https**, GitHub Pages його надає.

## Крок 4. Підключення до бота через @BotFather

Якщо бота ще немає: `/newbot` → ім'я → username (має закінчуватись на `bot`).

**Варіант A — кнопка меню (найпростіше):**
1. `/mybots` → обери бота → **Bot Settings → Menu Button → Configure menu button**.
2. Надішли URL гри (`https://<логін>.github.io/city-bloxx/`) і назву кнопки, наприклад «Грати».

**Варіант B — окремий Mini App з посиланням:**
1. `/newapp` → обери бота → назва, опис, фото 640×360, (GIF можна пропустити `/empty`).
2. Надішли URL гри → придумай коротке ім'я.
3. Посилання буде виду `https://t.me/<бот>/<ім'я>`.

Після змін у файлах на GitHub почекай хвилину й повністю закрий та знову відкрий мініап:
Telegram агресивно кешує сторінки.

## Що легко підкрутити (у `game.js`)

- `TYPES` — типи будинків: кількість поверхів, пороги відкриття (`needH` у поверхах, `needS` у зірках), кольори.
- `BASEW` — стартова ширина поверху; `ROPE`, `GRAV` — вигляд крана та швидкість падіння.
- У `updateGame`: `amp` (розмах), `per` (період гойдання, чим менше, тим швидше).
- Мелодія та тембри: масиви `MEL`, `ROOT`, `FIFTH` і `STEP` у `audio.js`.

## Примітки

- Мелодія оригінальна: це чіптюн у дусі Nokia-поліфонії, а не точна копія теми оригінальної гри.
- Гра рахує масштаб під ширину екрана; на дуже високих телефонах додається зручна висота, на десктопі видно рамку-телефон.
- «На весь екран» у налаштуваннях з'являється лише в Telegram 8.0+.
- Вібрація йде через `Telegram.WebApp.HapticFeedback`, поза Telegram — через `navigator.vibrate` (де підтримується).
