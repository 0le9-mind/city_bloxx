/* City Bloxx — переклади (uk, en, es, de, fr, pt) */
(function () {
  'use strict';

  var D = {
    uk: {
      best: 'Рекорд', stars: 'Зірки',
      mode_record: 'На рекорд', mode_city: 'Будуємо місто', city: 'Моє місто',
      leaderboard: 'Лідери', settings: 'Налаштування',
      back: 'Назад', resume: 'Продовжити', menu: 'Меню', retry: 'Ще раз', to_city: 'У місто',
      tap_hint: 'Торкнись екрана, щоб скинути поверх',
      people: 'Люди', score: 'Очки', floors: 'Поверхи', perfect: 'Ідеально!', miss: 'Промах!',
      game_over: 'Кінець гри', new_record: 'Новий рекорд!',
      building_done: 'Будинок збудовано!', building_failed: 'Будівництво провалено',
      new_building: 'Новий будинок:', choose_building: 'Обери будинок',
      floors_n: 'Поверхів: {n}', locked_prev: 'Збудуй попередній будинок',
      star_hint: 'Без втрачених життів дах стане золотим',
      pop: 'Населення', buildings: 'Будинків',
      city_empty: 'Місто порожнє. Збудуй перший будинок!', swipe_hint: 'Свайпай, щоб оглянути місто',
      earned_stars: 'Зароблено зірок',
      sound: 'Звук і мелодія', vibration: 'Вібрація', language: 'Мова',
      on: 'УВІМК.', off: 'ВИМК.', fullscreen: 'На весь екран',
      cloud_on: 'Хмара: онлайн', cloud_off: 'Хмара: офлайн (локально)',
      loading: 'Завантаження...', lb_empty: 'Поки немає результатів',
      lb_offline: 'Офлайн: показано лише твої результати', paused: 'Пауза',
      tp_blue: 'Блакитний дім', tp_red: 'Червоний дім', tp_green: 'Зелений дім', tp_orange: 'Помаранчевий дім'
    },
    en: {
      best: 'Best', stars: 'Stars',
      mode_record: 'Highscore', mode_city: 'Build a city', city: 'My city',
      leaderboard: 'Leaderboard', settings: 'Settings',
      back: 'Back', resume: 'Resume', menu: 'Menu', retry: 'Retry', to_city: 'To city',
      tap_hint: 'Tap the screen to drop the floor',
      people: 'People', score: 'Score', floors: 'Floors', perfect: 'Perfect!', miss: 'Miss!',
      game_over: 'Game over', new_record: 'New record!',
      building_done: 'Building complete!', building_failed: 'Construction failed',
      new_building: 'New building:', choose_building: 'Choose a building',
      floors_n: 'Floors: {n}', locked_prev: 'Finish the previous building first',
      star_hint: 'Lose no lives for a golden roof',
      pop: 'Population', buildings: 'Buildings',
      city_empty: 'The city is empty. Build your first building!', swipe_hint: 'Swipe to look around the city',
      earned_stars: 'Stars earned',
      sound: 'Sound & music', vibration: 'Vibration', language: 'Language',
      on: 'ON', off: 'OFF', fullscreen: 'Fullscreen',
      cloud_on: 'Cloud: online', cloud_off: 'Cloud: offline (local)',
      loading: 'Loading...', lb_empty: 'No results yet',
      lb_offline: 'Offline: showing only your results', paused: 'Paused',
      tp_blue: 'Blue house', tp_red: 'Red house', tp_green: 'Green house', tp_orange: 'Orange house'
    },
    es: {
      best: 'Récord', stars: 'Estrellas',
      mode_record: 'Récord', mode_city: 'Construir ciudad', city: 'Mi ciudad',
      leaderboard: 'Clasificación', settings: 'Ajustes',
      back: 'Atrás', resume: 'Continuar', menu: 'Menú', retry: 'Reintentar', to_city: 'A la ciudad',
      tap_hint: 'Toca la pantalla para soltar el piso',
      people: 'Gente', score: 'Puntos', floors: 'Pisos', perfect: '¡Perfecto!', miss: '¡Fallo!',
      game_over: 'Fin del juego', new_record: '¡Nuevo récord!',
      building_done: '¡Edificio terminado!', building_failed: 'Construcción fallida',
      new_building: 'Nuevo edificio:', choose_building: 'Elige un edificio',
      floors_n: 'Pisos: {n}', locked_prev: 'Termina antes el edificio anterior',
      star_hint: 'Sin perder vidas, el tejado será dorado',
      pop: 'Población', buildings: 'Edificios',
      city_empty: 'La ciudad está vacía. ¡Construye tu primer edificio!', swipe_hint: 'Desliza para ver la ciudad',
      earned_stars: 'Estrellas ganadas',
      sound: 'Sonido y música', vibration: 'Vibración', language: 'Idioma',
      on: 'SÍ', off: 'NO', fullscreen: 'Pantalla completa',
      cloud_on: 'Nube: en línea', cloud_off: 'Nube: sin conexión (local)',
      loading: 'Cargando...', lb_empty: 'Aún no hay resultados',
      lb_offline: 'Sin conexión: solo tus resultados', paused: 'Pausa',
      tp_blue: 'Casa azul', tp_red: 'Casa roja', tp_green: 'Casa verde', tp_orange: 'Casa naranja'
    },
    de: {
      best: 'Rekord', stars: 'Sterne',
      mode_record: 'Rekord', mode_city: 'Stadt bauen', city: 'Meine Stadt',
      leaderboard: 'Bestenliste', settings: 'Einstellungen',
      back: 'Zurück', resume: 'Weiter', menu: 'Menü', retry: 'Nochmal', to_city: 'Zur Stadt',
      tap_hint: 'Tippe auf den Bildschirm, um das Stockwerk fallen zu lassen',
      people: 'Leute', score: 'Punkte', floors: 'Stockwerke', perfect: 'Perfekt!', miss: 'Daneben!',
      game_over: 'Spiel vorbei', new_record: 'Neuer Rekord!',
      building_done: 'Gebäude fertig!', building_failed: 'Bau gescheitert',
      new_building: 'Neues Gebäude:', choose_building: 'Gebäude wählen',
      floors_n: 'Stockwerke: {n}', locked_prev: 'Baue zuerst das vorherige Gebäude',
      star_hint: 'Ohne Leben zu verlieren wird das Dach golden',
      pop: 'Einwohner', buildings: 'Gebäude',
      city_empty: 'Die Stadt ist leer. Baue dein erstes Gebäude!', swipe_hint: 'Wische, um die Stadt zu erkunden',
      earned_stars: 'Verdiente Sterne',
      sound: 'Ton & Musik', vibration: 'Vibration', language: 'Sprache',
      on: 'AN', off: 'AUS', fullscreen: 'Vollbild',
      cloud_on: 'Cloud: online', cloud_off: 'Cloud: offline (lokal)',
      loading: 'Lädt...', lb_empty: 'Noch keine Ergebnisse',
      lb_offline: 'Offline: nur deine Ergebnisse', paused: 'Pause',
      tp_blue: 'Blaues Haus', tp_red: 'Rotes Haus', tp_green: 'Grünes Haus', tp_orange: 'Oranges Haus'
    },
    fr: {
      best: 'Record', stars: 'Étoiles',
      mode_record: 'Record', mode_city: 'Bâtir la ville', city: 'Ma ville',
      leaderboard: 'Classement', settings: 'Réglages',
      back: 'Retour', resume: 'Reprendre', menu: 'Menu', retry: 'Rejouer', to_city: 'Vers la ville',
      tap_hint: 'Touche l’écran pour lâcher l’étage',
      people: 'Gens', score: 'Score', floors: 'Étages', perfect: 'Parfait !', miss: 'Raté !',
      game_over: 'Partie terminée', new_record: 'Nouveau record !',
      building_done: 'Bâtiment terminé !', building_failed: 'Construction échouée',
      new_building: 'Nouveau bâtiment :', choose_building: 'Choisis un bâtiment',
      floors_n: 'Étages : {n}', locked_prev: 'Termine d’abord le bâtiment précédent',
      star_hint: 'Sans perdre de vie, le toit sera doré',
      pop: 'Population', buildings: 'Bâtiments',
      city_empty: 'La ville est vide. Construis ton premier bâtiment !', swipe_hint: 'Glisse pour explorer la ville',
      earned_stars: 'Étoiles gagnées',
      sound: 'Son et musique', vibration: 'Vibration', language: 'Langue',
      on: 'OUI', off: 'NON', fullscreen: 'Plein écran',
      cloud_on: 'Cloud : en ligne', cloud_off: 'Cloud : hors ligne (local)',
      loading: 'Chargement...', lb_empty: 'Pas encore de résultats',
      lb_offline: 'Hors ligne : seulement tes résultats', paused: 'Pause',
      tp_blue: 'Maison bleue', tp_red: 'Maison rouge', tp_green: 'Maison verte', tp_orange: 'Maison orange'
    },
    pt: {
      best: 'Recorde', stars: 'Estrelas',
      mode_record: 'Recorde', mode_city: 'Construir cidade', city: 'Minha cidade',
      leaderboard: 'Classificação', settings: 'Configurações',
      back: 'Voltar', resume: 'Continuar', menu: 'Menu', retry: 'Tentar de novo', to_city: 'Para a cidade',
      tap_hint: 'Toque na tela para soltar o andar',
      people: 'Pessoas', score: 'Pontos', floors: 'Andares', perfect: 'Perfeito!', miss: 'Errou!',
      game_over: 'Fim de jogo', new_record: 'Novo recorde!',
      building_done: 'Prédio concluído!', building_failed: 'Construção falhou',
      new_building: 'Novo prédio:', choose_building: 'Escolha um prédio',
      floors_n: 'Andares: {n}', locked_prev: 'Conclua antes o prédio anterior',
      star_hint: 'Sem perder vidas, o telhado fica dourado',
      pop: 'População', buildings: 'Prédios',
      city_empty: 'A cidade está vazia. Construa seu primeiro prédio!', swipe_hint: 'Deslize para ver a cidade',
      earned_stars: 'Estrelas ganhas',
      sound: 'Som e música', vibration: 'Vibração', language: 'Idioma',
      on: 'LIG.', off: 'DESL.', fullscreen: 'Tela cheia',
      cloud_on: 'Nuvem: online', cloud_off: 'Nuvem: offline (local)',
      loading: 'Carregando...', lb_empty: 'Ainda sem resultados',
      lb_offline: 'Offline: só os seus resultados', paused: 'Pausa',
      tp_blue: 'Casa azul', tp_red: 'Casa vermelha', tp_green: 'Casa verde', tp_orange: 'Casa laranja'
    }
  };

  var NAMES = { uk: 'Українська', en: 'English', es: 'Español', de: 'Deutsch', fr: 'Français', pt: 'Português' };
  var LANGS = ['uk', 'en', 'es', 'de', 'fr', 'pt'];
  var lang = 'uk';

  function t(key, vars) {
    var s = (D[lang] && D[lang][key]) || D.en[key] || key;
    if (vars) for (var k in vars) s = s.split('{' + k + '}').join(vars[k]);
    return s;
  }

  function setLang(l) {
    if (!D[l]) l = 'uk';
    lang = l;
    document.documentElement.lang = l;
    var els = document.querySelectorAll('[data-i]');
    for (var i = 0; i < els.length; i++) els[i].textContent = t(els[i].getAttribute('data-i'));
  }

  window.CBI18N = { t: t, setLang: setLang, getLang: function () { return lang; }, LANGS: LANGS, NAMES: NAMES, D: D };
})();
