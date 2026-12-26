window.F = window.F || {};

(function (F) {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // نص مُهرَّب، ثم كل [[...]] يتحول إلى فراغ ظاهر من فراغات المسودة
  var BLANK_STYLE = 'display:inline-block;padding:0 8px;margin:0 2px;border-radius:8px;' +
    'border:1px dashed currentColor;background:color-mix(in srgb,#FFC83D 22%,transparent);' +
    'color:var(--ink);font-size:.92em;white-space:nowrap';
  function txt(s) {
    return esc(s).replace(/\[\[(.+?)\]\]/g, function (m, label) {
      return '<span class="tbd" style="' + BLANK_STYLE + '" title="يُستكمل قبل النشر">' + label + '</span>';
    });
  }

  function reduced() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  /* ---------- محتوى الصفحات القانونية ---------- */

  var DOCS = {
    terms: {
      name: 'الشروط والأحكام',
      lead: 'هذي الشروط تنظم استخدامك لمتجر فشار واشتراكاتك فيه. اقرأها قبل الشراء، وأي سؤال فريق الدعم يوضحه لك.',
      sections: [
        { t: 'طبيعة الخدمة', p: [
          'فشار يبيع اشتراكات رقمية لخدمة مشاهدة عبر الإنترنت. ما فيه منتج مادي يُشحن لك، والاشتراك يُفعَّل على أجهزتك المتوافقة بعد إتمام الطلب.',
          'الجهة المشغلة للمتجر: [[اسم المنشأة، يُحدد لاحقًا]]، رقم السجل: [[يُحدد لاحقًا]].'
        ] },
        { t: 'الطلب واستلام كود التفعيل', p: [
          'بعد تأكيد الدفع يوصلك كود التفعيل وتعليمات التشغيل عبر وسيلة التواصل اللي سجلتها في الطلب.'
        ], ul: [
          'المدة المتوقعة لوصول الكود: [[تُحدد لاحقًا]].',
          'تأكد إن رقم الجوال أو البريد اللي كتبته صحيح، لأن الكود يُرسل عليه.',
          'إذا ما وصلك الكود خلال المدة المذكورة تواصل مع الدعم برقم الطلب.'
        ] },
        { t: 'استخدام الحساب', p: [
          'كل اشتراك مخصص لحساب واحد، ويُستخدم حسب عدد الأجهزة الموضح في وصف الباقة.'
        ], ul: [
          'لا تشارك كود التفعيل أو بيانات الحساب مع غيرك.',
          'الاستخدام المتزامن فوق الحد المسموح ممكن يوقف الحساب مؤقتًا.',
          'أنت مسؤول عن حفظ الكود وعدم نشره.'
        ] },
        { t: 'المحتوى المتاح', p: [
          'نحاول نوفر مكتبة كبيرة ونحدّثها، لكن القنوات والأفلام والمسلسلات المتاحة ممكن تتغير من وقت لآخر بسبب حقوق البث أو مزودي المحتوى، وهذا ما يُعتبر إخلالًا بالاشتراك.',
          'جودة المشاهدة تعتمد كذلك على سرعة الإنترنت عندك ونوع جهازك.'
        ] },
        { t: 'الاستخدامات الممنوعة', listFirst: true, ul: [
          'إعادة بيع الاشتراكات أو الأكواد أو تأجيرها لطرف ثالث.',
          'نسخ المحتوى أو إعادة بثه أو نشره خارج التطبيق.',
          'محاولة التحايل على أنظمة التفعيل أو الحماية.'
        ], p: [
          'مخالفة هذي البنود تعطينا الحق في إيقاف الاشتراك بدون استرجاع.'
        ] },
        { t: 'الدعم والتواصل', p: [
          'فريق الدعم يساعدك في التثبيت والتشغيل وأي مشكلة في الاشتراك. تقدر تتواصل معنا عبر الواتساب أو البريد.',
          'رقم الواتساب: [[يُحدد لاحقًا]]. البريد: [[يُحدد لاحقًا]]. أوقات الدعم: [[تُحدد لاحقًا]].'
        ] },
        { t: 'تعديل الشروط', p: [
          'ممكن نحدّث هذي الشروط إذا تغيرت الخدمة أو الأنظمة. ننشر النسخة الجديدة في هذي الصفحة مع تاريخ آخر تحديث، واستمرارك في استخدام الخدمة يعني موافقتك عليها.',
          'آخر تحديث: [[يُحدد لاحقًا]].'
        ] }
      ]
    },

    refund: {
      name: 'سياسة الاسترجاع',
      lead: 'الاشتراك منتج رقمي، فالاسترجاع له حالات محددة. هنا نوضح متى يحق لك الاسترجاع وكيف تطلبه.',
      sections: [
        { t: 'طبيعة المنتج الرقمي', p: [
          'بمجرد تفعيل الكود واستخدامه يكون المنتج قد استُهلك، لذلك ما نقدر نسترجعه مثل المنتجات المادية. لكن حقك محفوظ إذا ما وصلتك الخدمة أو ما اشتغلت.'
        ] },
        { t: 'متى يحق لك الاسترجاع', ul: [
          'إذا ما وصلك كود التفعيل خلال [[المدة، تُحدد لاحقًا]] من تأكيد الدفع.',
          'إذا الخدمة ما اشتغلت عندك، وحاول فريق الدعم يحل المشكلة خلال [[عدد الأيام]] وما انحلت.',
          'إذا انخصم المبلغ أكثر من مرة لنفس الطلب.'
        ] },
        { t: 'متى ما يحق الاسترجاع', ul: [
          'بعد تفعيل الاشتراك بنجاح واستخدامه.',
          'إذا تغيّر رأيك بعد التفعيل.',
          'إذا كانت المشكلة من سرعة الإنترنت أو جهاز غير متوافق مع الخدمة الموضحة في وصف الباقة.',
          'إذا أُوقف الاشتراك بسبب مخالفة الشروط والأحكام.'
        ] },
        { t: 'كيف تطلب الاسترجاع', p: [
          'تواصل معنا على الواتساب أو البريد واذكر:'
        ], ul: [
          'رقم الطلب.',
          'الاسم ورقم الجوال المستخدم في الطلب.',
          'وصف مختصر للمشكلة، ولقطة شاشة إن وُجدت.'
        ] },
        { t: 'مدة معالجة الطلب', p: [
          'نراجع الطلب ونرد عليك بأسرع وقت. إذا انقبل الاسترجاع يرجع المبلغ لنفس وسيلة الدفع، ووقت ظهوره في حسابك يختلف حسب البنك أو مزود الدفع.',
          'مدة المراجعة: [[تُحدد لاحقًا]].'
        ] },
        { t: 'التواصل', p: [
          'رقم الواتساب: [[يُحدد لاحقًا]]. البريد: [[يُحدد لاحقًا]].'
        ] }
      ]
    },

    privacy: {
      name: 'سياسة الخصوصية',
      lead: 'هنا نوضح وش البيانات اللي نجمعها وليش، ومع مين نشاركها، ووش حقوقك عليها.',
      sections: [
        { t: 'البيانات اللي نجمعها', ul: [
          'الاسم.',
          'رقم الجوال.',
          'البريد الإلكتروني.',
          'تفاصيل الطلب: الباقة، المبلغ، تاريخ الطلب وحالته.'
        ] },
        { t: 'ليش نجمعها', ul: [
          'لتنفيذ طلبك وإرسال كود التفعيل.',
          'للتواصل معك بخصوص الطلب والدعم الفني.',
          'لتحسين الخدمة والمتجر.',
          'للوفاء بالمتطلبات النظامية والمحاسبية.'
        ] },
        { t: 'الدفع', p: [
          'عمليات الدفع تتم عن طريق مزودي دفع معتمدين. ما نحفظ أرقام البطاقات ولا بياناتها الكاملة على أنظمتنا، ونستلم فقط تأكيد نجاح العملية.'
        ] },
        { t: 'ملفات تعريف الارتباط (الكوكيز)', p: [
          'نستخدم الكوكيز لحفظ السلة وتفضيلاتك مثل الوضع الليلي، ولقياس استخدام الموقع بشكل عام. تقدر توقفها من إعدادات متصفحك، لكن بعض المزايا ممكن ما تشتغل صح.'
        ] },
        { t: 'مشاركة البيانات', p: [
          'ما نبيع بياناتك. نشاركها فقط مع مزودي الخدمات اللي نحتاجهم لتشغيل المتجر، مثل مزود الدفع ومزود الرسائل والاستضافة، وبالقدر اللازم لأداء الخدمة، أو إذا طلبتها جهة نظامية مختصة.'
        ] },
        { t: 'حقوقك', ul: [
          'تطلب نسخة من بياناتك.',
          'تطلب تصحيح أي بيانات غير صحيحة.',
          'تطلب حذف بياناتك متى ما ما عاد فيه حاجة نظامية لحفظها.',
          'توقف الرسائل التسويقية في أي وقت.'
        ] },
        { t: 'التواصل بخصوص الخصوصية', p: [
          'لأي طلب أو استفسار عن بياناتك تواصل معنا: البريد [[يُحدد لاحقًا]]، الواتساب [[يُحدد لاحقًا]].',
          'آخر تحديث: [[يُحدد لاحقًا]].'
        ] }
      ]
    }
  };

  function sectionHTML(id, s) {
    var h = '<section id="' + esc(id) + '"><h2>' + esc(s.t) + '</h2>';
    // الترتيب: الفقرات ثم القائمة، إلا إذا كانت القائمة هي المحتوى الأساسي وتليها ملاحظة
    var pFirst = !(s.ul && s.p && s.listFirst);
    var ps = (s.p || []).map(function (p) { return '<p>' + txt(p) + '</p>'; }).join('');
    var ul = s.ul ? '<ul>' + s.ul.map(function (li) { return '<li>' + txt(li) + '</li>'; }).join('') + '</ul>' : '';
    h += pFirst ? ps + ul : ul + ps;
    return h + '</section>';
  }

  function docHTML(key) {
    var d = DOCS[key];
    var toc = '', body = '';
    d.sections.forEach(function (s, i) {
      var id = key + '-' + (i + 1);
      toc += '<a href="#' + esc(id) + '" data-to="' + esc(id) + '">' + esc(s.t) + '</a>';
      body += sectionHTML(id, s);
    });
    return '<div class="wrap">' +
      '<nav class="crumbs"><a href="#">الرئيسية</a>›<span>' + esc(d.name) + '</span></nav>' +
      '<h1>' + esc(d.name) + '</h1>' +
      '<p class="lead">' + esc(d.lead) + '</p>' +
      '<p class="draft">نص مبدئي للنموذج، يراجعه مختص قبل النشر. الفراغات المظللة تُستكمل لاحقًا.</p>' +
      '<div class="doc"><nav class="toc" aria-label="محتويات الصفحة">' + toc + '</nav>' +
      '<article>' + body + '</article></div>' +
      '</div>';
  }

  function bindToc(root) {
    var links = root.querySelectorAll('.toc a[data-to]');
    Array.prototype.forEach.call(links, function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation(); // الراوتر يعتمد على الهاش، فلا نغيّره
        var t = document.getElementById(a.getAttribute('data-to'));
        if (!t) return;
        t.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
        if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1');
        try { t.focus({ preventScroll: true }); } catch (err) { /* متصفحات قديمة */ }
      });
    });
  }

  /* ---------- أدلة التشغيل ---------- */

  var GUIDES = {
    apple: [
      ['افتح App Store', 'من الشاشة الرئيسية في Apple TV افتح متجر التطبيقات App Store.'],
      ['ابحث عن التطبيق وثبّته', 'ابحث عن التطبيق المذكور في رسالة التفعيل، واضغط «تحميل» وانتظر لين يكتمل التثبيت.'],
      ['افتح التطبيق وأدخل الكود', 'شغّل التطبيق وأدخل كود التفعيل اللي وصلك بعد الدفع كما هو، بدون مسافات زيادة.'],
      ['اختر الجودة وابدأ', 'اختر جودة العرض المناسبة لسرعة الإنترنت عندك، وبعدها اختر اللي تبي تشوفه.']
    ],
    smart: [
      ['افتح متجر تطبيقات التلفزيون', 'في سامسونج افتح Smart Hub، وفي إل جي افتح LG Content Store، وفي أجهزة أندرويد تي في افتح Google Play.'],
      ['ثبّت التطبيق', 'ابحث عن التطبيق المذكور في رسالة التفعيل وثبّته على التلفزيون.'],
      ['أدخل كود التفعيل', 'افتح التطبيق وأدخل الكود اللي وصلك بعد الدفع، وانتظر لين تظهر القائمة الرئيسية.'],
      ['اضبط الجودة وابدأ المشاهدة', 'من الإعدادات اختر الجودة المناسبة لسرعة الإنترنت، وبعدها ابدأ المشاهدة.'],
      ['ما لقيت التطبيق؟', 'بعض الموديلات ما يظهر فيها التطبيق بالمتجر. كلم الدعم على الواتساب وعطهم موديل التلفزيون، ويرشدونك لطريقة التشغيل المناسبة.']
    ]
  };

  function guideHTML(steps) {
    return steps.map(function (s) {
      return '<div class="gstep"><div><h3>' + esc(s[0]) + '</h3><p>' + esc(s[1]) + '</p></div></div>';
    }).join('');
  }

  /* ---------- أشرطة المقارنة ---------- */

  function barsHTML(PKGS) {
    var rows = (PKGS || []).filter(function (p) {
      return p && Number(p.months) > 0 && isFinite(Number(p.price));
    }).map(function (p) {
      // تكلفة الشهر بس، ما نعرض تكلفة اليوم
      var perMonth = Math.round(Number(p.price) / Number(p.months));
      return { p: p, perMonth: perMonth };
    });
    var max = rows.reduce(function (m, r) { return Math.max(m, r.perMonth); }, 0) || 1;
    return rows.map(function (r) {
      var pct = Math.round((r.perMonth / max) * 1000) / 10;
      return '<div class="bar">' +
        '<div><b>' + esc(r.p.name) + '</b><small>' + esc(r.p.price) + ' ر.س</small></div>' +
        '<div class="tr" role="img" aria-label="' + esc(r.p.name + ': الشهر يطلع بـ ' + r.perMonth + ' ر.س') + '"><i data-w="' + pct + '"></i></div>' +
        '<div><b>' + esc(r.perMonth) + '</b><small>ر.س بالشهر</small></div>' +
        '</div>';
    }).join('');
  }

  F.animateBars = function () {
    var bars = document.querySelectorAll('#bars i[data-w]');
    if (!bars.length) return;
    var noMotion = reduced();
    Array.prototype.forEach.call(bars, function (i) {
      if (noMotion) { i.style.transition = 'none'; }
      i.style.width = '0';
    });
    var raf = window.requestAnimationFrame || function (cb) { return setTimeout(cb, 16); };
    raf(function () {
      // إطار ثاني حتى يسجّل المتصفح العرض صفر قبل الحركة
      raf(function () {
        Array.prototype.forEach.call(bars, function (i) {
          var w = parseFloat(i.getAttribute('data-w')) || 0;
          i.style.width = Math.max(0, Math.min(100, w)) + '%';
        });
      });
    });
  };

  /* ---------- نقطة الدخول ---------- */

  F.renderPages = function (PKGS) {
    Array.prototype.forEach.call(document.querySelectorAll('main[data-doc]'), function (m) {
      var key = m.getAttribute('data-doc');
      if (!DOCS[key]) return;
      m.innerHTML = docHTML(key);
      bindToc(m);
    });

    Array.prototype.forEach.call(document.querySelectorAll('.guide[data-guide]'), function (g) {
      var steps = GUIDES[g.getAttribute('data-guide')];
      if (steps) g.innerHTML = guideHTML(steps);
    });

    var bars = document.getElementById('bars');
    if (bars) bars.innerHTML = barsHTML(PKGS);
  };
})(window.F);
