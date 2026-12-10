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
      residents: 'Мешканці', map_tap: 'Торкнись контейнера, щоб збудувати будинок', city_done: 'Місто збудовано!', city_done_sub: 'Усіх мешканців зібрано', roof_gold: 'Золотий дах!', roof_plain: 'Звичайний дах', plot_locked: 'Спершу збудуй усі будинки попереднього кольору', res_gain: '+{n} мешканців', people: 'Люди', score: 'Очки', floors: 'Поверхи', perfect: 'Ідеально!', miss: 'Промах!',
      game_over: 'Кінець гри', new_record: 'Новий рекорд!',
      building_done: 'Будинок збудовано!', building_failed: 'Будівництво провалено',
      new_building: 'Новий будинок:', choose_building: 'Обери будинок',
      floors_n: 'Поверхів: {n}', locked_prev: 'Збудуй попередній будинок',
      star_hint: "Золотий дах: не більше двох нерівних блоків",
      pop: 'Населення', buildings: 'Будинків',
      city_empty: 'Місто порожнє. Збудуй перший будинок!', swipe_hint: 'Свайпай, щоб оглянути місто',
      earned_stars: 'Зароблено зірок',
      sound: 'Звук і мелодія', vibration: 'Вібрація', language: 'Мова',
      on: 'УВІМК.', off: 'ВИМК.', fullscreen: 'На весь екран',
      cloud_on: 'Хмара: онлайн', cloud_off: 'Хмара: офлайн (локально)',
      loading: 'Завантаження...', lb_empty: 'Поки немає результатів',
      lb_offline: 'Офлайн: показано лише твої результати', paused: 'Пауза',
      continue_game: "Продовжити гру", new_game: "Нова гра", uneven: "Криво", gold_lost: "Без золота", demolish: "Знести місто", demolish_ok: "Точно знести? Торкнись ще раз", demolished: "Місто знесено", city_locked: "Місто закрите: збудуй попереднє", city_unlocked: "Відкрито місто: {n}", unlock_type: "Відкрито нові будинки!",
      block_color: "Колір блоків",
      quality_hint: "Кожен кривий блок зменшує кількість мешканців", plot_max: "Тут уже максимум мешканців",
      tp_blue: 'Блакитний дім', tp_red: 'Червоний дім', tp_green: 'Зелений дім', tp_orange: 'Помаранчевий дім'
    },
    en: {
      best: 'Best', stars: 'Stars',
      mode_record: 'Highscore', mode_city: 'Build a city', city: 'My city',
      leaderboard: 'Leaderboard', settings: 'Settings',
      back: 'Back', resume: 'Resume', menu: 'Menu', retry: 'Retry', to_city: 'To city',
      tap_hint: 'Tap the screen to drop the floor',
      residents: 'Residents', map_tap: 'Tap a container to build a house', city_done: 'City complete!', city_done_sub: 'All residents gathered', roof_gold: 'Golden roof!', roof_plain: 'Plain roof', plot_locked: 'Build all houses of the previous color first', res_gain: '+{n} residents', people: 'People', score: 'Score', floors: 'Floors', perfect: 'Perfect!', miss: 'Miss!',
      game_over: 'Game over', new_record: 'New record!',
      building_done: 'Building complete!', building_failed: 'Construction failed',
      new_building: 'New building:', choose_building: 'Choose a building',
      floors_n: 'Floors: {n}', locked_prev: 'Finish the previous building first',
      star_hint: "Golden roof: at most two uneven blocks",
      pop: 'Population', buildings: 'Buildings',
      city_empty: 'The city is empty. Build your first building!', swipe_hint: 'Swipe to look around the city',
      earned_stars: 'Stars earned',
      sound: 'Sound & music', vibration: 'Vibration', language: 'Language',
      on: 'ON', off: 'OFF', fullscreen: 'Fullscreen',
      cloud_on: 'Cloud: online', cloud_off: 'Cloud: offline (local)',
      loading: 'Loading...', lb_empty: 'No results yet',
      lb_offline: 'Offline: showing only your results', paused: 'Paused',
      continue_game: "Continue game", new_game: "New game", uneven: "Uneven", gold_lost: "No gold", demolish: "Demolish city", demolish_ok: "Sure? Tap again", demolished: "City demolished", city_locked: "City locked: finish the previous one", city_unlocked: "City unlocked: {n}", unlock_type: "New houses unlocked!",
      block_color: "Block color",
      quality_hint: "Every uneven block reduces the number of residents", plot_max: "Already the maximum residents here",
      tp_blue: 'Blue house', tp_red: 'Red house', tp_green: 'Green house', tp_orange: 'Orange house'
    },
    es: {
      best: 'Récord', stars: 'Estrellas',
      mode_record: 'Récord', mode_city: 'Construir ciudad', city: 'Mi ciudad',
      leaderboard: 'Clasificación', settings: 'Ajustes',
      back: 'Atrás', resume: 'Continuar', menu: 'Menú', retry: 'Reintentar', to_city: 'A la ciudad',
      tap_hint: 'Toca la pantalla para soltar el piso',
      residents: 'Habitantes', map_tap: 'Toca un contenedor para construir', city_done: '¡Ciudad completa!', city_done_sub: 'Todos los habitantes reunidos', roof_gold: '¡Tejado dorado!', roof_plain: 'Tejado normal', plot_locked: 'Construye antes todas las casas del color anterior', res_gain: '+{n} habitantes', people: 'Gente', score: 'Puntos', floors: 'Pisos', perfect: '¡Perfecto!', miss: '¡Fallo!',
      game_over: 'Fin del juego', new_record: '¡Nuevo récord!',
      building_done: '¡Edificio terminado!', building_failed: 'Construcción fallida',
      new_building: 'Nuevo edificio:', choose_building: 'Elige un edificio',
      floors_n: 'Pisos: {n}', locked_prev: 'Termina antes el edificio anterior',
      star_hint: "Tejado dorado: como máximo dos bloques torcidos",
      pop: 'Población', buildings: 'Edificios',
      city_empty: 'La ciudad está vacía. ¡Construye tu primer edificio!', swipe_hint: 'Desliza para ver la ciudad',
      earned_stars: 'Estrellas ganadas',
      sound: 'Sonido y música', vibration: 'Vibración', language: 'Idioma',
      on: 'SÍ', off: 'NO', fullscreen: 'Pantalla completa',
      cloud_on: 'Nube: en línea', cloud_off: 'Nube: sin conexión (local)',
      loading: 'Cargando...', lb_empty: 'Aún no hay resultados',
      lb_offline: 'Sin conexión: solo tus resultados', paused: 'Pausa',
      continue_game: "Continuar partida", new_game: "Nueva partida", uneven: "Torcidos", gold_lost: "Sin oro", demolish: "Demoler ciudad", demolish_ok: "¿Seguro? Toca otra vez", demolished: "Ciudad demolida", city_locked: "Ciudad bloqueada: termina la anterior", city_unlocked: "Ciudad desbloqueada: {n}", unlock_type: "¡Nuevas casas desbloqueadas!",
      block_color: "Color de los bloques",
      quality_hint: "Cada bloque torcido reduce el número de habitantes", plot_max: "Aquí ya está el máximo de habitantes",
      tp_blue: 'Casa azul', tp_red: 'Casa roja', tp_green: 'Casa verde', tp_orange: 'Casa naranja'
    },
    de: {
      best: 'Rekord', stars: 'Sterne',
      mode_record: 'Rekord', mode_city: 'Stadt bauen', city: 'Meine Stadt',
      leaderboard: 'Bestenliste', settings: 'Einstellungen',
      back: 'Zurück', resume: 'Weiter', menu: 'Menü', retry: 'Nochmal', to_city: 'Zur Stadt',
      tap_hint: 'Tippe auf den Bildschirm, um das Stockwerk fallen zu lassen',
      residents: 'Einwohner', map_tap: 'Tippe auf einen Container zum Bauen', city_done: 'Stadt fertig!', city_done_sub: 'Alle Einwohner gewonnen', roof_gold: 'Goldenes Dach!', roof_plain: 'Normales Dach', plot_locked: 'Baue zuerst alle Häuser der vorherigen Farbe', res_gain: '+{n} Einwohner', people: 'Leute', score: 'Punkte', floors: 'Stockwerke', perfect: 'Perfekt!', miss: 'Daneben!',
      game_over: 'Spiel vorbei', new_record: 'Neuer Rekord!',
      building_done: 'Gebäude fertig!', building_failed: 'Bau gescheitert',
      new_building: 'Neues Gebäude:', choose_building: 'Gebäude wählen',
      floors_n: 'Stockwerke: {n}', locked_prev: 'Baue zuerst das vorherige Gebäude',
      star_hint: "Goldenes Dach: höchstens zwei schiefe Blöcke",
      pop: 'Einwohner', buildings: 'Gebäude',
      city_empty: 'Die Stadt ist leer. Baue dein erstes Gebäude!', swipe_hint: 'Wische, um die Stadt zu erkunden',
      earned_stars: 'Verdiente Sterne',
      sound: 'Ton & Musik', vibration: 'Vibration', language: 'Sprache',
      on: 'AN', off: 'AUS', fullscreen: 'Vollbild',
      cloud_on: 'Cloud: online', cloud_off: 'Cloud: offline (lokal)',
      loading: 'Lädt...', lb_empty: 'Noch keine Ergebnisse',
      lb_offline: 'Offline: nur deine Ergebnisse', paused: 'Pause',
      continue_game: "Spiel fortsetzen", new_game: "Neues Spiel", uneven: "Schief", gold_lost: "Kein Gold", demolish: "Stadt abreißen", demolish_ok: "Sicher? Nochmal tippen", demolished: "Stadt abgerissen", city_locked: "Stadt gesperrt: baue erst die vorherige", city_unlocked: "Stadt freigeschaltet: {n}", unlock_type: "Neue Häuser freigeschaltet!",
      block_color: "Blockfarbe",
      quality_hint: "Jeder schiefe Block verringert die Zahl der Einwohner", plot_max: "Hier ist die maximale Einwohnerzahl erreicht",
      tp_blue: 'Blaues Haus', tp_red: 'Rotes Haus', tp_green: 'Grünes Haus', tp_orange: 'Oranges Haus'
    },
    fr: {
      best: 'Record', stars: 'Étoiles',
      mode_record: 'Record', mode_city: 'Bâtir la ville', city: 'Ma ville',
      leaderboard: 'Classement', settings: 'Réglages',
      back: 'Retour', resume: 'Reprendre', menu: 'Menu', retry: 'Rejouer', to_city: 'Vers la ville',
      tap_hint: 'Touche l’écran pour lâcher l’étage',
      residents: 'Habitants', map_tap: 'Touche un conteneur pour construire', city_done: 'Ville terminée !', city_done_sub: 'Tous les habitants sont là', roof_gold: 'Toit doré !', roof_plain: 'Toit normal', plot_locked: 'Construis d’abord toutes les maisons de la couleur précédente', res_gain: '+{n} habitants', people: 'Gens', score: 'Score', floors: 'Étages', perfect: 'Parfait !', miss: 'Raté !',
      game_over: 'Partie terminée', new_record: 'Nouveau record !',
      building_done: 'Bâtiment terminé !', building_failed: 'Construction échouée',
      new_building: 'Nouveau bâtiment :', choose_building: 'Choisis un bâtiment',
      floors_n: 'Étages : {n}', locked_prev: 'Termine d’abord le bâtiment précédent',
      star_hint: "Toit doré : au plus deux blocs de travers",
      pop: 'Population', buildings: 'Bâtiments',
      city_empty: 'La ville est vide. Construis ton premier bâtiment !', swipe_hint: 'Glisse pour explorer la ville',
      earned_stars: 'Étoiles gagnées',
      sound: 'Son et musique', vibration: 'Vibration', language: 'Langue',
      on: 'OUI', off: 'NON', fullscreen: 'Plein écran',
      cloud_on: 'Cloud : en ligne', cloud_off: 'Cloud : hors ligne (local)',
      loading: 'Chargement...', lb_empty: 'Pas encore de résultats',
      lb_offline: 'Hors ligne : seulement tes résultats', paused: 'Pause',
      continue_game: "Reprendre la partie", new_game: "Nouvelle partie", uneven: "De travers", gold_lost: "Plus d’or", demolish: "Démolir la ville", demolish_ok: "Sûr ? Touche encore", demolished: "Ville démolie", city_locked: "Ville verrouillée : termine la précédente", city_unlocked: "Ville débloquée : {n}", unlock_type: "Nouvelles maisons débloquées !",
      block_color: "Couleur des blocs",
      quality_hint: "Chaque bloc de travers réduit le nombre d’habitants", plot_max: "Nombre maximal d’habitants déjà atteint",
      tp_blue: 'Maison bleue', tp_red: 'Maison rouge', tp_green: 'Maison verte', tp_orange: 'Maison orange'
    },
    pt: {
      best: 'Recorde', stars: 'Estrelas',
      mode_record: 'Recorde', mode_city: 'Construir cidade', city: 'Minha cidade',
      leaderboard: 'Classificação', settings: 'Configurações',
      back: 'Voltar', resume: 'Continuar', menu: 'Menu', retry: 'Tentar de novo', to_city: 'Para a cidade',
      tap_hint: 'Toque na tela para soltar o andar',
      residents: 'Moradores', map_tap: 'Toque num contêiner para construir', city_done: 'Cidade concluída!', city_done_sub: 'Todos os moradores reunidos', roof_gold: 'Telhado dourado!', roof_plain: 'Telhado comum', plot_locked: 'Construa antes todas as casas da cor anterior', res_gain: '+{n} moradores', people: 'Pessoas', score: 'Pontos', floors: 'Andares', perfect: 'Perfeito!', miss: 'Errou!',
      game_over: 'Fim de jogo', new_record: 'Novo recorde!',
      building_done: 'Prédio concluído!', building_failed: 'Construção falhou',
      new_building: 'Novo prédio:', choose_building: 'Escolha um prédio',
      floors_n: 'Andares: {n}', locked_prev: 'Conclua antes o prédio anterior',
      star_hint: "Telhado dourado: no máximo dois blocos tortos",
      pop: 'População', buildings: 'Prédios',
      city_empty: 'A cidade está vazia. Construa seu primeiro prédio!', swipe_hint: 'Deslize para ver a cidade',
      earned_stars: 'Estrelas ganhas',
      sound: 'Som e música', vibration: 'Vibração', language: 'Idioma',
      on: 'LIG.', off: 'DESL.', fullscreen: 'Tela cheia',
      cloud_on: 'Nuvem: online', cloud_off: 'Nuvem: offline (local)',
      loading: 'Carregando...', lb_empty: 'Ainda sem resultados',
      lb_offline: 'Offline: só os seus resultados', paused: 'Pausa',
      continue_game: "Continuar jogo", new_game: "Novo jogo", uneven: "Tortos", gold_lost: "Sem ouro", demolish: "Demolir cidade", demolish_ok: "Certeza? Toque de novo", demolished: "Cidade demolida", city_locked: "Cidade bloqueada: conclua a anterior", city_unlocked: "Cidade desbloqueada: {n}", unlock_type: "Novas casas desbloqueadas!",
      block_color: "Cor dos blocos",
      quality_hint: "Cada bloco torto reduz o número de moradores", plot_max: "Aqui já está o máximo de moradores",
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
