window.F = window.F || {};
/* بوسترات مكتبة فشار الحقيقية (١٢٢ عنوان): الصور في مجلد p بحجم 300×450 */
(function (F) {
  'use strict';

  F.KINDS = [
    { id: 'all', name: 'الكل' },
    { id: 'series', name: 'مسلسلات' },
    { id: 'film', name: 'أفلام' },
    { id: 'arabic', name: 'عربي' }
  ];
  /* يطابق العنوان التصنيف؟ «عربي» يجمع الأفلام والمسلسلات العربية */
  F.inKind = function (t, k) { return k === 'all' || t.kind === k || (k === 'arabic' && t.ar); };

  var LABEL = { film: 'فيلم', series: 'مسلسل' };
  var DESC = {
    film: ['فيلم يستاهل سهرة كاملة.', 'جهّز الفشار وشغّله الليلة.', 'من الأفلام اللي الناس ترجع لها.', 'فيلم ينحكى عنه بعد ما يخلص.'],
    series: ['مسلسل تبدأ حلقة وتلقى نفسك بالموسم الثاني.', 'كل المواسم موجودة، كمّل من وين وقفت.', 'مسلسل يجمع العيلة قدام الشاشة.', 'حلقة وحدة وبتعلق.']
  };
  var RAW = [["t1", "Breaking Bad", "series", 0, 9.5], ["t2", "Stranger Things", "series", 0, 0], ["t3", "Squid Game", "series", 0, 0], ["t4", "The Shawshank Redemption", "film", 0, 9.3], ["t5", "The Godfather", "film", 0, 9.2], ["t6", "Money Heist", "series", 0, 0], ["t7", "Wednesday", "series", 0, 0], ["t8", "The Witcher", "series", 0, 0], ["t9", "The Dark Knight", "film", 0, 9.0], ["t10", "The Godfather Part II", "film", 0, 9.0], ["t11", "مدرسة الروابي للبنات", "series", 1, 0], ["t12", "رشاش", "series", 1, 0], ["t13", "العاصوف", "series", 1, 0], ["t14", "The Lord of the Rings The Return of the King", "film", 0, 9.0], ["t15", "12 Angry Men", "film", 0, 9.0], ["t16", "شارع الأعشى", "series", 1, 0], ["t17", "الهيبة", "series", 1, 0], ["t18", "بطلوع الروح", "series", 1, 0], ["t19", "Schindlers List", "film", 0, 9.0], ["t20", "The Lord of the Rings The Fellowship of the Ring", "film", 0, 0], ["t21", "House of the Dragon", "series", 0, 0], ["t22", "Game of Thrones", "series", 0, 9.2], ["t23", "The Last of Us", "series", 0, 0], ["t24", "Pulp Fiction", "film", 0, 0], ["t25", "The Lord of the Rings The Two Towers", "film", 0, 0], ["t26", "The Penguin", "series", 0, 0], ["t27", "Succession", "series", 0, 0], ["t28", "أشرف تيك", "series", 1, 0], ["t29", "Forrest Gump", "film", 0, 0], ["t30", "Fight Club", "film", 0, 0], ["t31", "The Boys", "series", 0, 0], ["t32", "Reacher", "series", 0, 0], ["t33", "Fallout", "series", 0, 0], ["t34", "Inception", "film", 0, 0], ["t35", "The Matrix", "film", 0, 0], ["t36", "The Rings of Power", "series", 0, 0], ["t37", "Invincible", "series", 0, 0], ["t38", "Jack Ryan", "series", 0, 0], ["t39", "Interstellar", "film", 0, 0], ["t40", "GoodFellas", "film", 0, 0], ["t41", "Planet Earth II", "series", 0, 9.5], ["t42", "Planet Earth", "series", 0, 9.4], ["t43", "Band of Brothers", "series", 0, 9.4], ["t44", "One Flew Over the Cuckoos Nest", "film", 0, 0], ["t45", "Its a Wonderful Life", "film", 0, 0], ["t46", "Chernobyl", "series", 0, 9.3], ["t47", "Avatar The Last Airbender", "series", 0, 9.3], ["t48", "The Wire", "series", 0, 9.3], ["t49", "The Silence of the Lambs", "film", 0, 0], ["t50", "Saving Private Ryan", "film", 0, 0], ["t51", "The Sopranos", "series", 0, 9.2], ["t52", "Blue Planet II", "series", 0, 9.2], ["t53", "Cosmos A Spacetime Odyssey", "series", 0, 9.3], ["t54", "The Green Mile", "film", 0, 0], ["t55", "Terminator 2 Judgment Day", "film", 0, 0], ["t56", "Cosmos", "series", 0, 9.3], ["t57", "Our Planet", "series", 0, 9.3], ["t58", "Bluey", "series", 0, 9.3], ["t59", "Back to the Future", "film", 0, 0], ["t60", "Gladiator", "film", 0, 0], ["t61", "The World at War", "series", 0, 9.3], ["t62", "Attack on Titan", "series", 0, 9.1], ["t63", "Fullmetal Alchemist Brotherhood", "series", 0, 9.1], ["t64", "The Pianist", "film", 0, 0], ["t65", "Psycho", "film", 0, 0], ["t66", "Life", "series", 0, 9.1], ["t67", "The Last Dance", "series", 0, 9.1], ["t68", "The Twilight Zone", "series", 0, 9.0], ["t69", "The Lion King", "film", 0, 0], ["t70", "The Departed", "film", 0, 0], ["t71", "The Vietnam War", "series", 0, 9.1], ["t72", "Rick and Morty", "series", 0, 9.1], ["t73", "Sherlock", "series", 0, 9.1], ["t74", "Whiplash", "film", 0, 0], ["t75", "The Prestige", "film", 0, 0], ["t76", "Batman The Animated Series", "series", 0, 9.0], ["t77", "Better Call Saul", "series", 0, 9.0], ["t78", "The Office", "series", 0, 9.0], ["t79", "American History X", "film", 0, 0], ["t80", "Casablanca", "film", 0, 0], ["t81", "Arcane", "series", 0, 9.0], ["t82", "Clarksons Farm", "series", 0, 9.0], ["t83", "The Blue Planet", "series", 0, 9.0], ["t84", "The Usual Suspects", "film", 0, 0], ["t85", "Django Unchained", "film", 0, 0], ["t86", "Hunter X Hunter", "series", 0, 9.0], ["t87", "Scam 1992 The Harshad Mehta Story", "series", 0, 9.2], ["t88", "Frozen Planet", "series", 0, 9.0], ["t89", "Alien", "film", 0, 0], ["t90", "Rear Window", "film", 0, 0], ["t91", "Only Fools and Horses", "series", 0, 9.0], ["t92", "Human Planet", "series", 0, 9.0], ["t93", "The Beatles Anthology", "series", 0, 9.1], ["t94", "Modern Times", "film", 0, 0], ["t95", "City Lights", "film", 0, 0], ["t96", "Dexter Resurrection", "series", 0, 0], ["t97", "The Civil War", "series", 0, 9.1], ["t98", "As If", "series", 0, 0], ["t99", "WALLE", "film", 0, 0], ["t100", "Apocalypse Now", "film", 0, 0], ["t101", "Firefly", "series", 0, 9.0], ["t102", "The Pitt", "series", 0, 0], ["t103", "Gravity Falls", "series", 0, 0], ["t104", "Memento", "film", 0, 0], ["t105", "Avengers Infinity War", "film", 0, 0], ["t106", "Death Note", "series", 0, 0], ["t107", "Taskmaster", "series", 0, 0], ["t108", "Frieren Beyond Journeys End", "series", 0, 0], ["t109", "Raiders of the Lost Ark", "film", 0, 0], ["t110", "Spider-Man Into the Spider-Verse", "film", 0, 0], ["t111", "Dekalog", "series", 0, 9.0], ["t112", "The Beatles Get Back", "series", 0, 9.1], ["t113", "Seinfeld", "series", 0, 0], ["t114", "Witness for the Prosecution", "film", 0, 0], ["t115", "Paths of Glory", "film", 0, 0], ["t116", "Cowboy Bebop", "series", 0, 0], ["t117", "True Detective", "series", 0, 0], ["t118", "Nathan for You", "series", 0, 0], ["t119", "The Shining", "film", 0, 0], ["t120", "Inglourious Basterds", "film", 0, 0], ["t121", "The Great Dictator", "film", 0, 0], ["t122", "Aliens", "film", 0, 0]];

  /* نعرض بس اللي تقييمه 9 وفوق (تقييم IMDb) */
  F.MIN_RATING = 9;
  F.TITLES = RAW.filter(function (r) { return r[4] >= F.MIN_RATING; }).map(function (r, i) {
    var kind = r[2];
    return {
      id: r[0], title: r[1], kind: kind, ar: !!r[3], rating: r[4] || null,
      img: '/assets/design-live/p/' + r[0] + '.webp',
      genre: (r[3] ? 'عربي · ' : '') + LABEL[kind],
      year: '', len: kind === 'film' ? 'نسخة كاملة' : 'كل المواسم',
      desc: DESC[kind][i % 4]
    };
  });
  /* إذا ما فيه عنوان عربي فوق 9، نشيل تبويب «عربي» عشان ما يطلع فاضي */
  if (!F.TITLES.some(function (t) { return t.ar; })) F.KINDS = F.KINDS.filter(function (k) { return k.id !== 'arabic'; });

  var BY_ID = {};
  F.TITLES.forEach(function (t) { BY_ID[t.id] = t; });

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* البوستر كصورة؛ eager للي يظهر أول الصفحة */
  F.poster = function (t, eager) {
    if (!t) return '';
    return '<img class="pimg" src="' + t.img + '" alt="' + esc(t.title) + '" width="300" height="450" decoding="async"' + (eager ? '' : ' loading="lazy"') + '>';
  };
  /* رقم قديم لعنوان تحت 9؟ نعطيه عنوان من اللي فوق 9 بدال ما يطلع فاضي */
  var RAW_IDS = RAW.map(function (r) { return r[0]; });
  function pick(id) {
    if (BY_ID[id]) return BY_ID[id];
    var i = RAW_IDS.indexOf(id);
    return i < 0 || !F.TITLES.length ? null : F.TITLES[i % F.TITLES.length];
  }
  F.posterById = function (id) { return F.poster(pick(id)); };
  F.titleById = function (id) { return pick(id); };
})(window.F);
