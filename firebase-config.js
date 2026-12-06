/*
  ====== FIREBASE (Realtime Database) ======
  Встав СЮДИ лише одне: посилання на свою базу між лапками.
  Воно є у Firebase Console → Build → Realtime Database → угорі сторінки, наприклад:
    https://мій-проєкт-default-rtdb.europe-west1.firebasedatabase.app
  Без слеша в кінці. Якщо залишити порожнім, гра працює без Firebase (лише на телефоні).
*/
window.FIREBASE_CONFIG = {
  databaseURL: "https://city-bloxx-default-rtdb.europe-west1.firebasedatabase.app/"
};
