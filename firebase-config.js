/*
  ====== FIREBASE КОНФІГ ======
  Встав сюди дані свого Web App з Firebase Console:
  Project settings → General → Your apps → Web app → "SDK setup and configuration" → Config.

  Поки apiKey / projectId порожні, гра працює без Firebase (лише localStorage).
  Ці значення НЕ є секретом — безпеку забезпечують правила Firestore (див. README.md).
*/
window.FIREBASE_CONFIG = {
  apiKey: "",
  authDomain: "",
  projectId: "",
  storageBucket: "",
  messagingSenderId: "",
  appId: ""
};
