/* Logoketas: hoveril võtab tasapisi hoo sisse, kursori eemaldamisel veereb
   pehmelt seisma. Kiirus liigub eksponentsiaalselt sihtväärtuse poole, nii
   et nurk ei hüppa kunagi — hoog jätkub sealt, kus ta parasjagu on.        */
(function () {
  var brand = document.querySelector('.brand');
  var disc  = document.querySelector('.brand__disc');
  if (!brand || !disc) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var TIPP = 90;      /* kraadi sekundis täiskiirusel */
  var VASTUVOTT = 1.8;/* kui kiiresti kiirus sihini jõuab */
  var nurk = 0, kiirus = 0, siht = 0, viimane = 0, raf = null;

  function samm(aeg) {
    var dt = viimane ? Math.min((aeg - viimane) / 1000, 0.05) : 0;
    viimane = aeg;
    kiirus += (siht - kiirus) * Math.min(dt * VASTUVOTT, 1);
    nurk = (nurk + kiirus * dt) % 360;
    disc.style.transform = 'rotate(' + nurk.toFixed(2) + 'deg)';
    if (siht === 0 && Math.abs(kiirus) < 0.4) {   /* seisma jäänud */
      kiirus = 0; raf = null; viimane = 0; return;
    }
    raf = requestAnimationFrame(samm);
  }
  function kaima() { if (raf === null) { viimane = 0; raf = requestAnimationFrame(samm); } }

  ['mouseenter', 'focusin'].forEach(function (e) {
    brand.addEventListener(e, function () { siht = TIPP; kaima(); });
  });
  ['mouseleave', 'focusout'].forEach(function (e) {
    brand.addEventListener(e, function () { siht = 0; kaima(); });
  });
})();
;

/* Prototüübi vaatevahetus: kõik lehed elavad ühes failis, nii et lingid ei
   sõltu failinimedest ega kaustast. Päris projektis tõsta iga .view sisu
   omaette faili ja asenda hash tavalise URL-iga.                          */
(function () {
  var vaated = document.querySelectorAll('.view');
  if (!vaated.length) return;
  var kaart = {
    '#pood':           'vaade-pood',
    '#kategooria':     'vaade-kategooria',
    '#klubi':          'vaade-klubi',
    '#arhiiv-koik':    'vaade-arhiiv',
    '#album':          'vaade-album',
    '#konto':          'vaade-konto',
    '#sisse':          'vaade-sisse',
    '#uus-parool':     'vaade-uus-parool',
    '#korv':           'vaade-korv',
    '#korv-makse':     'vaade-korv-makse',
    '#korv-tarne':     'vaade-korv-tarne',
    '#korv-kinnitus':  'vaade-korv-kinnitus',
    '#admin':          'vaade-admin',
    '#admin-kogumikud':'vaade-admin-kogumikud',
    '#admin-baas':     'vaade-admin-baas',
    '#admin-kasutajad':'vaade-admin-kasutajad',
    '#otsing':         'vaade-otsing',
    '#soovitused':     'vaade-soovitused',
    '#uued-koik':      'vaade-uued',
    '#populaarsed':    'vaade-populaarsed',
    '#album-vinuul':   'vaade-album'
  };

  /* Otselink kindlale albumile: #album/12 — kasutab sama albumi vaadet,
     aga täidab selle õigete andmetega ka väljastpoolt tulnud lingi puhul
     (nt vestlusroboti soovitustest). */
  function albumIdHashist(hash) {
    var vaste = hash.match(/^#album\/(\d+)$/);
    return vaste ? vaste[1] : null;
  }

  function naita() {
    var hash = location.hash;
    var albumId = albumIdHashist(hash);
    var siht = albumId ? 'vaade-album' : (kaart[hash] || 'vaade-avaleht');
    for (var i = 0; i < vaated.length; i++) {
      vaated[i].hidden = (vaated[i].id !== siht);
    }
    /* Albumi leht kahes variandis: ainult kaas või kaas koos vinüüliga */
    if (siht === 'vaade-album') {
      if (albumId && window.VH && window.VH.albumid) {
        var alb = window.VH.albumid.filter(function (a) { return String(a.id) === albumId; })[0];
        if (alb && window.VH.taidaAlbum) window.VH.taidaAlbum(alb);
      }
      var vinuul = (hash === '#album-vinuul');
      var plokk = document.getElementById('albumi-plokk');
      if (plokk) plokk.dataset.pilt = vinuul ? 'vinuul' : 'kaas';
      ['albumi-kaas', 'albumi-kaas-suur'].forEach(function (id) {
        var box = document.getElementById(id);
        if (!box) return;
        var kaas = box.querySelector('[data-pilt="kaas"]');
        var vin  = box.querySelector('[data-pilt="vinuul"]');
        if (kaas && vin) { kaas.hidden = vinuul; vin.hidden = !vinuul; }
      });
    }

    /* Ainult lihtne #id on ankur. Supabase'i e-kirja lingid toovad aadressi
       lõppu nt "#access_token=…&type=recovery" — querySelector viskas selle
       peale vea ja kogu vaadete loogika jooksis kokku. */
    if (siht === 'vaade-avaleht' && /^#[A-Za-z][\w-]*$/.test(hash) && hash !== '#avaleht') {
      var el = document.getElementById(hash.slice(1));
      if (el) { el.scrollIntoView({ behavior: 'smooth' }); return; }
    }
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', naita);
  window.VH = window.VH || {};
  window.VH.naitaVaadet = naita;   /* et andmebaasi laadimine saaks #album/ID lingi uuesti täita */
  naita();
})();
;

/* Tulemuste gridide (otsing, kategooria, pood, klubi jne) haldus ühes
   kohas: (1) näita korraga maksimaalselt 5 rida, ülejäänud "Näita rohkem
   tulemusi" nupu taga; (2) mobiilis (≤560px, alati täpselt 2 kaarti reas),
   kui NÄHTAVATE kaartide arv on paaritu, venib esimene kaart täisreaks,
   selle asemel et jätta pool rida tühjaks. Loeb alati filtrisüsteemi enda
   "hidden" atribuuti (mitte oma vana piirangut) baasiks, nii et filtrite
   muutmisel arvutatakse mõlemad asjad iga kord värskelt uuesti. */
(function () {
  var MAX_READU = 5;
  var BAAS = 226;
  var laiendatud = new WeakSet();

  function reaMaht(laius, vahe) {
    if (window.innerWidth <= 560) return 2;
    return Math.max(1, Math.floor((laius + vahe) / (BAAS + vahe)));
  }

  function leiaNupp(el) {
    var jargmine = el.nextElementSibling;
    if (jargmine && jargmine.classList.contains('tulemus-rohkem')) return jargmine;
    var nupp = document.createElement('button');
    nupp.type = 'button';
    nupp.className = 'tulemus-rohkem';
    nupp.addEventListener('click', function () {
      laiendatud.add(el);
      uuenda(el);
    });
    el.insertAdjacentElement('afterend', nupp);
    return nupp;
  }

  function uuenda(el) {
    if (!el || getComputedStyle(el).flexWrap !== 'wrap') return;
    var filtriJargsed = Array.prototype.filter.call(el.querySelectorAll(':scope > .card'), function (k) {
      return !k.hidden;
    });
    /* Sortimine (Järjesta) paigutab kaardid ümber CSS order'iga, mitte
       DOM-järjekorraga — kui siin arvestaks ainult DOM-järjekorda, läheks
       "Näita rohkem" piir ja allpool olev paaritu-kaardi täislaiuse trikk
       valede kaartide peale (need, mis DOM-is esimesed, mitte need, mis
       ekraanil tegelikult esimesed on). */
    filtriJargsed.sort(function (a, b) {
      return (parseInt(getComputedStyle(a).order, 10) || 0) - (parseInt(getComputedStyle(b).order, 10) || 0);
    });
    filtriJargsed.forEach(function (k) { k.style.flexBasis = ''; k.classList.remove('tulemus-piiratud'); });
    if (!filtriJargsed.length) { var tyhiNupp = leiaNupp(el); tyhiNupp.hidden = true; return; }

    var laius = el.clientWidth;
    if (!laius) return;
    var vahe = parseFloat(getComputedStyle(el).gap) || 0;
    var maht = reaMaht(laius, vahe);
    var nupp = leiaNupp(el);

    var nahtavad = filtriJargsed;
    if (!laiendatud.has(el)) {
      var piir = maht * MAX_READU;
      if (filtriJargsed.length > piir) {
        for (var i = piir; i < filtriJargsed.length; i++) filtriJargsed[i].classList.add('tulemus-piiratud');
        nahtavad = filtriJargsed.slice(0, piir);
      }
    }

    var peidetuidArv = filtriJargsed.length - nahtavad.length;
    nupp.hidden = laiendatud.has(el) || peidetuidArv <= 0;
    if (!nupp.hidden) nupp.textContent = 'Näita rohkem tulemusi (+' + peidetuidArv + ')';

    if (window.innerWidth <= 560 && nahtavad.length % 2 === 1) {
      nahtavad[0].style.flexBasis = '100%';
    }
  }

  function koikGridid() {
    return Array.prototype.filter.call(document.querySelectorAll('.grid'), function (el) {
      return getComputedStyle(el).flexWrap === 'wrap';
    });
  }
  function uuendaKoik() { koikGridid().forEach(uuenda); }

  /* Sortimisnupud muudavad ainult CSS order't (mitte DOM-i ega "hidden"
     atribuuti), nii et allolev MutationObserver ei märka seda — filtriploki
     rakenda() kutsub sortimise järel selle ise otse, iga grupi enda kaardi-
     konteineri jaoks. */
  window.VH = window.VH || {};
  window.VH.uuendaTulemusteRida = uuenda;

  var vaadeldavad = new WeakSet();
  function valvaGridid() {
    koikGridid().forEach(function (el) {
      if (vaadeldavad.has(el)) return;
      vaadeldavad.add(el);
      new MutationObserver(function () { uuenda(el); }).observe(el, {
        childList: true, subtree: true, attributes: true, attributeFilter: ['hidden']
      });
    });
    uuendaKoik();
  }

  var ajastin;
  window.addEventListener('resize', function () {
    clearTimeout(ajastin);
    ajastin = setTimeout(uuendaKoik, 150);
  });
  window.addEventListener('hashchange', function () { setTimeout(valvaGridid, 0); });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', valvaGridid);
  } else {
    valvaGridid();
  }
})();
;

/* Žanrikaartide "Näita rohkem": mobiilis (≤560px) on vaikimisi näha ainult
   4 kaarti (üks rida), ülejäänud avanevad nupuga. Nupp lisatakse igale
   .fgenres järele automaatselt, kui kaarte on rohkem kui 4 — veebivaates
   on nupp CSS-iga peidetud ja kõik kaardid niigi nähtaval. */
(function () {
  document.querySelectorAll('.fgroup--zanrid').forEach(function (grupp) {
    var fgenres = grupp.querySelector('.fgenres');
    if (!fgenres) return;
    var kaardid = fgenres.querySelectorAll('.gcard');
    if (kaardid.length <= 4) return;
    var nupp = document.createElement('button');
    nupp.type = 'button';
    nupp.className = 'fgenres__toggle';
    nupp.setAttribute('aria-expanded', 'false');
    nupp.textContent = 'Näita kõiki žanre (' + kaardid.length + ')';
    nupp.addEventListener('click', function () {
      var laiendatud = grupp.classList.toggle('laiendatud');
      nupp.setAttribute('aria-expanded', String(laiendatud));
      nupp.textContent = laiendatud ? 'Näita vähem' : 'Näita kõiki žanre (' + kaardid.length + ')';
    });
    fgenres.insertAdjacentElement('afterend', nupp);
  });
})();
;

/* Otsinguriba on alati lahti "Vinüülid" nupu kõrval; ikoon jääb riba sisse.
   Sisestatud sõna otsib otsingutulemuste ("Otsi vinüüle") kaartide seast
   pealkirja/artisti/žanri järgi (vt k.dataset.nimi täitmist ehitaKaart()
   funktsioonis) — vt VH.otsinguSona kasutust Filtriloogika sektsioonis
   (rakenda() lisatingimus). */
(function () {
  var riba = document.querySelector('.nav__search');
  if (!riba) return;
  var nupp = riba.querySelector('.nav__search-btn');
  var vali = riba.querySelector('input');
  window.VH = window.VH || {};

  function teostaOtsing() {
    var sona = vali.value.trim().toLowerCase();
    if (!sona) return;
    window.VH.otsinguSona = sona;
    location.hash = '#otsing';
    /* #otsing route ehitab kaardid alles hashchange sündmuse käigus (naita()),
       mis toimub asünkroonselt PÄRAST seda koodirida — kui filtreeriks siin
       kohe, rakenduks see enne kaartide olemasolu ja jääks vaikimisi kõik
       nähtavaks. setTimeout(0) lükkab filtreerimise sama tsükli lõppu, pärast
       hashchange käsitlejate läbimist (vt sama muster real ~7188). */
    setTimeout(function () {
      if (window.VH.varskendaFiltrid) window.VH.varskendaFiltrid();
    }, 0);
    vali.value = '';
  }

  /* Otsinguväli on alati lahti: nupp otsib, tühja välja korral viib
     kursori väljale. */
  nupp.addEventListener('click', function () {
    if (vali.value.trim()) teostaOtsing();
    else vali.focus();
  });

  vali.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { vali.value = ''; vali.blur(); }
    if (e.key === 'Enter') { teostaOtsing(); }
  });

  /* Kui lahkume otsingutulemuste lehelt, ei tohi otsingusõna teistele
     lehtedele "kummitama" jääda. */
  window.addEventListener('hashchange', function () {
    if (location.hash !== '#otsing' && window.VH.otsinguSona) {
      window.VH.otsinguSona = '';
      if (window.VH.varskendaFiltrid) window.VH.varskendaFiltrid();
    }
  });
})();
;

/* "Vinüülid" menüünupp jääb heledaks (samamoodi nagu Filtrid nupp lahtioleku
   ajal), kui kasutaja on parasjagu #pood lehel. */
(function () {
  var nupp = document.querySelector('.nav__menu');
  if (!nupp) return;
  function uuenda() {
    if (location.hash === '#pood') nupp.setAttribute('aria-current', 'page');
    else nupp.removeAttribute('aria-current');
  }
  window.addEventListener('hashchange', uuenda);
  uuenda();
})();
;

/* ==========================================================================
   Filtriloogika
   Rühmad (hind / eritooted / kategooriad) kombineeruvad JA-ga,
   rühma sees VÕI-ga. Järjestus on eraldi: mitu nuppu korraga, klikkimise
   järjekord annab esmase ja teisese võtme. Kõik rakendub kohe.
   ========================================================================== */
(function () {
  var plokid = document.querySelectorAll('.filterblock');

  for (var b = 0; b < plokid.length; b++) init(plokid[b]);

  function init(plokk) {
    var grid = document.getElementById(plokk.dataset.siht);
    if (!grid) return;

    var vaade   = plokk.closest('.view') || document;
    var meta    = vaade.querySelector('.results__meta');
    var tyhi    = vaade.querySelector('.results__empty');
    var paneel  = plokk.querySelector('.filterpanel');
    var nupp    = plokk.querySelector('.btn-filter');
    var minIn   = plokk.querySelector('.range__min');
    var maxIn   = plokk.querySelector('.range__max');
    var minOut  = plokk.querySelector('.hind-min');
    var maxOut  = plokk.querySelector('.hind-max');
    var fill    = plokk.querySelector('.range__fill');
    /* Kaarte küsitakse iga korra uuesti — admin võib neid juurde lisada */
    function kaardiList() {
      return Array.prototype.slice.call(grid.querySelectorAll('.card'));
    }
    var jarjestus = [];   /* [{nupp, votme, suund}] klikkimise järjekorras */

    /* --- paneeli avamine --- */
    nupp.addEventListener('click', function () {
      var avatud = nupp.getAttribute('aria-expanded') === 'true';
      nupp.setAttribute('aria-expanded', String(!avatud));
      paneel.hidden = avatud;
    });

    /* --- hinnavahemik: käepidemed ei tohi teineteisest mööda minna --- */
    function hind() {
      var lo = +minIn.value, hi = +maxIn.value;
      if (lo > hi) { var t = lo; lo = hi; hi = t; minIn.value = lo; maxIn.value = hi; }
      minOut.value = lo;
      maxOut.value = hi;
      var ulatus = +minIn.max - +minIn.min;
      fill.style.left  = ((lo - minIn.min) / ulatus * 100) + '%';
      fill.style.width = ((hi - lo) / ulatus * 100) + '%';
      return [lo, hi];
    }
    minIn.addEventListener('input', rakenda);
    maxIn.addEventListener('input', rakenda);

    /* Hinnalahtritesse (−/+) saab numbri ka otse kirjutada — kirjutatud
       väärtus kantakse vastavale liugurile üle ja piiratakse liuguri enda
       min/max vahemikuga (vt _seaHinnaPiirid, mis seab need andmebaasi
       odavaima/kalleima hinna järgi), enne kui filter uuesti rakendub. */
    function seoKirjutatavHind(sisend, liugur) {
      sisend.addEventListener('change', function () {
        var v = parseFloat(sisend.value);
        if (isNaN(v)) v = +liugur.value;
        v = Math.min(Math.max(v, +liugur.min), +liugur.max);
        liugur.value = v;
        rakenda();
      });
    }
    seoKirjutatavHind(minOut, minIn);
    seoKirjutatavHind(maxOut, maxIn);

    /* Admin kutsub seda kord (andmete laadimise järel), et hinnafiltri
       liugurite/lahtrite vahemik vastaks andmebaasi tegelikule odavaimale
       ja kalleimale albumile, mitte kõvasti kirjutatud 0–60-le. */
    plokk._seaHinnaPiirid = function (uusMin, uusMax) {
      minIn.min = maxIn.min = minOut.min = maxOut.min = uusMin;
      minIn.max = maxIn.max = minOut.max = maxOut.max = uusMax;
      minIn.value = uusMin;
      maxIn.value = uusMax;
      rakenda();
    };

    /* --- kiibid ja kategooriakaardid: mitmikvalik --- */
    plokk.addEventListener('click', function (e) {
      var el = e.target.closest('.fchip, .gcard');
      if (!el || !plokk.contains(el)) return;
      el.setAttribute('aria-pressed', el.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
      rakenda();
    });

    /* --- sorteerimisnupud: kolm asendit ---------------------------------------
       üleval = välja lülitatud, sorteerimist ei rakendata (vaikeasend)
       vasak  = esimene klõps: kasvav (uuemast vanemani, A–Y, odavamast kallimani)
       parem  = teine klõps: kahanev (vastupidi); kolmas klõps lülitab välja.
       ------------------------------------------------------------------------ */
    var knobid = plokk.querySelectorAll('.knob');
    for (var i = 0; i < knobid.length; i++) {
      knobid[i].addEventListener('click', function () {
        var k = this;
        var praegu = +(k.dataset.jrk || '0');
        var uus = praegu === 2 ? 0 : praegu + 1;      /* 0→1→2→0… */
        k.dataset.jrk = String(uus);
        k.setAttribute('aria-pressed', String(uus !== 0));
        k.querySelector('.knob__label').textContent = uus === 2 ? k.dataset.desc : k.dataset.asc;
        if (praegu === 0 && uus !== 0) jarjestus.push(k);
        if (uus === 0) {
          var idx = jarjestus.indexOf(k);
          if (idx > -1) jarjestus.splice(idx, 1);
        }
        for (var n = 0; n < jarjestus.length; n++) {
          jarjestus[n].querySelector('.knob__rank').textContent = n + 1;
        }
        rakenda();
      });
    }

    /* --- valikute kokkulugemine --- */
    function valitud(sel, attr) {
      var out = [], els = plokk.querySelectorAll(sel + '[aria-pressed="true"]');
      for (var i = 0; i < els.length; i++) {
        out.push({ vaartus: els[i].dataset[attr], nimi: els[i].textContent.trim() });
      }
      return out;
    }

    function rakenda() {
      var vahemik = hind();
      var zanrid  = valitud('.gcard', 'zanr');
      var erid    = valitud('.fchip', 'eri');
      var zSet = zanrid.map(function (o) { return o.vaartus; });
      var eSet = erid.map(function (o) { return o.vaartus; });

      var nahtaval = 0;
      var kaardid = kaardiList();
      function kattub(loend, valik) {
        if (!valik.length) return true;
        var omad = (loend || '').split(',');
        for (var i = 0; i < omad.length; i++) {
          if (valik.indexOf(omad[i].trim()) > -1) return true;
        }
        return false;
      }
      var sona = (window.VH && window.VH.otsinguSona) || '';
      kaardid.forEach(function (k) {
        var h = +k.dataset.hind;
        var sobib = h >= vahemik[0] && h <= vahemik[1]
                 && kattub(k.dataset.zanr, zSet)
                 && kattub(k.dataset.eri, eSet)
                 && (!sona || (k.dataset.nimi || '').indexOf(sona) > -1);
        k.hidden = !sobib;
        if (sobib) nahtaval++;
      });

      /* järjestus: esmane võti, siis teisene, siis kolmas */
      if (jarjestus.length) {
        var vordle = kaardiList().sort(function (a, b) {
          for (var i = 0; i < jarjestus.length; i++) {
            var k = jarjestus[i], v = k.dataset.sort;
            var perus = (+k.dataset.jrk === 2) ? -1 : 1;   /* 1=vasak/kasvav, 2=parem/kahanev */
            var suund = k.dataset.invert ? -perus : perus;
            var av = v === 'nimi' ? a.dataset.nimi : +a.dataset[v];
            var bv = v === 'nimi' ? b.dataset.nimi : +b.dataset[v];
            if (av < bv) return -1 * suund;
            if (av > bv) return  1 * suund;
          }
          return 0;
        });
        vordle.forEach(function (k, i) { k.style.order = i; });
      } else {
        kaardiList().forEach(function (k) { k.style.order = ''; });
      }
      /* Rea-haldus (5-realine piir, mobiilis paaritu kaardi täislaius) peab
         sortimise järel uuesti arvutama, sest see muudab ainult CSS order't,
         mida vaikimisi MutationObserver ei jälgi. */
      if (window.VH && window.VH.uuendaTulemusteRida) window.VH.uuendaTulemusteRida(grid);

      if (meta) {
        var osad = ['<b>' + nahtaval + '</b> ' + (nahtaval === 1 ? 'vinüül' : 'vinüüli')];
        if (sona) {
          var turvaline = sona.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
          osad.push('Otsing: <b>"' + turvaline + '"</b>');
        }
        if (zanrid.length) osad.push('Kategooriad: <b>' + zanrid.map(function (o) { return o.nimi; }).join('; ') + '</b>');
        if (erid.length)   osad.push('Eritooted: <b>' + erid.map(function (o) { return o.nimi; }).join('; ') + '</b>');
        osad.push('Hind: <b>' + vahemik[0] + '–' + vahemik[1] + ' €</b>');
        osad.push('Järjestus: <b>' + (jarjestus.length
          ? jarjestus.map(function (k) { return k.dataset.desc.toLowerCase(); }).join(', siis ')
          : 'vaikimisi (uuemast vanemani)') + '</b>');
        meta.innerHTML = osad.map(function (o) { return '<span>' + o + '</span>'; }).join('');
      }
      if (tyhi) tyhi.hidden = nahtaval > 0;
    }

    rakenda();
    plokk._rakenda = rakenda;     /* et admin saaks pärast kaardi lisamist värskendada */
  }

  /* Admin kutsub seda pärast andmebaasi muutmist */
  window.VH = window.VH || {};
  window.VH.varskendaFiltrid = function () {
    for (var i = 0; i < plokid.length; i++) {
      if (plokid[i]._rakenda) plokid[i]._rakenda();
    }
  };

  /* Hinnafiltri −/+ vahemik ei ole enam kõvasti kirjutatud 0–60 — see seatakse
     andmebaasi tegeliku odavaima/kalleima albumi järgi (vt admini kutset
     VH.laadiAndmebaasist()-is, pärast andmete laadimist). */
  window.VH.uuendaHinnaPiirid = function () {
    var hinnad = (window.VH.albumid || [])
      .map(function (a) { return +a.hind; })
      .filter(function (h) { return !isNaN(h); });
    if (!hinnad.length) return;
    var uusMin = Math.floor(Math.min.apply(null, hinnad));
    var uusMax = Math.ceil(Math.max.apply(null, hinnad));
    for (var i = 0; i < plokid.length; i++) {
      if (plokid[i]._seaHinnaPiirid) plokid[i]._seaHinnaPiirid(uusMin, uusMax);
    }
  };
})();
;

/* ==========================================================================
   Ostukorv: kogused, eemaldamine ja summad. Kõik vaated loevad sama seisu,
   nii et samm 4 näitab täpselt seda, mis sammus 1 kokku pandi.
   ========================================================================== */
(function () {
  window.VH = window.VH || {};
  var VH = window.VH;
  var TARNE_TASUTA = 50, TARNE_HIND = 3.90;
  var KORV_VOTI = 'vinylhub-korv';

  function loeKorv() {
    try { return JSON.parse(localStorage.getItem(KORV_VOTI)) || []; }
    catch (e) { return []; }
  }
  function salvestaKorv() { localStorage.setItem(KORV_VOTI, JSON.stringify(korv)); }
  var korv = loeKorv();                     /* [{ id, kogus }] */

  /* eesti keeles koma, inglise keeles punkt */
  function raha(n) { return n.toFixed(2).replace('.', VH.keel === 'en' ? '.' : ',') + ' €'; }
  function set(sel, vaartus) {
    var els = document.querySelectorAll(sel);
    for (var i = 0; i < els.length; i++) els[i].textContent = vaartus;
  }

  /* --- väike teavitus, kui midagi korvi lisati --- */
  var toastEl = null;
  function teata(sonum) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.setAttribute('role', 'status');
      toastEl.style.cssText = 'position:fixed;left:50%;bottom:40px;transform:translate(-50%,12px);' +
        'z-index:999;background:var(--kuld-hele);color:#2A1D08;font-family:var(--f-ui);' +
        'font-size:14px;font-weight:600;padding:16px 28px;border-radius:999px;' +
        'box-shadow:0 8px 24px rgba(0,0,0,.35);opacity:0;pointer-events:none;' +
        'transition:opacity .2s ease, transform .2s ease;';
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = sonum;
    toastEl.style.opacity = '1';
    toastEl.style.transform = 'translate(-50%,0)';
    clearTimeout(toastEl._t);
    toastEl._t = setTimeout(function () {
      toastEl.style.opacity = '0';
      toastEl.style.transform = 'translate(-50%,12px)';
    }, 1600);
  }

  /* Korvi rida loeb ainult siis, kui album on kataloogis olemas. Enne seda
     loeti märgisesse ka localStorage'isse jäänud kustutatud albumid, mistõttu
     päis näitas nt "2", aga korvi leht oli tühi. */
  function leiaAlbum(id) {
    return (VH.albumid || []).filter(function (a) { return String(a.id) === String(id); })[0];
  }
  function kehtivadRead() {
    return korv.filter(function (r) { return leiaAlbum(r.id); });
  }

  /* Kui kataloog on andmebaasist värskelt laetud, visatakse korvist välja
     albumid, mida enam pole (kustutatud). Vahemälust laetud kataloogi järgi
     seda ei tehta — see võib olla vana. */
  VH.puhastaKorv = function () {
    if (!(VH.albumid || []).length) return;
    var enne = korv.length;
    korv = kehtivadRead();
    if (korv.length !== enne) salvestaKorv();
    joonistaKorv();
  };

  /* --- päise korvi-märgis --- */
  function uuendaMarki() {
    var tk = kehtivadRead().reduce(function (s, r) { return s + r.kogus; }, 0);
    var margid = document.querySelectorAll('.korv-arv');
    for (var i = 0; i < margid.length; i++) {
      margid[i].textContent = tk;
      margid[i].hidden = tk === 0;
    }
  }

  /* --- korvi lehe ridade joonistamine päris andmetest --- */
  var nimekiri = document.querySelector('.cartlist');
  var ridaMall = nimekiri ? nimekiri.querySelector('.cartrow') : null;
  if (ridaMall) ridaMall = ridaMall.cloneNode(true);

  function joonistaKorv() {
    uuendaMarki();
    if (!nimekiri || !ridaMall) return;
    var tyhi = nimekiri.querySelector('.cartempty');
    var vanad = nimekiri.querySelectorAll('.cartrow');
    for (var i = 0; i < vanad.length; i++) vanad[i].remove();

    var albumid = VH.albumid || [];
    var tk = 0, vahe = 0;
    korv.forEach(function (kirje) {
      var alb = albumid.filter(function (a) { return String(a.id) === String(kirje.id); })[0];
      if (!alb) return;                     /* katalooog pole veel laetud või album kustutatud */
      /* VHK liikmele rakendub klubihind (kui albumil see üldse on) — kõigile
         teistele tavahind. */
      var onKlubiHind = !!(VH.onKlubi && alb.klubihind);
      var uhikuhind = onKlubiHind ? +alb.klubihind : +alb.hind;
      var rida = ridaMall.cloneNode(true);
      rida.dataset.id = alb.id;
      rida.dataset.hind = uhikuhind;
      var pilt = rida.querySelector('.cartrow__art');
      if (pilt) {
        pilt.innerHTML = alb.kaas
          ? '<img src="' + alb.kaas + '" alt="" style="width:100%;height:100%;object-fit:cover;display:block">'
          : '<svg viewBox="0 0 240 240" aria-hidden="true"><use href="#vinyylitoorik"/></svg>';
      }
      var artistEl = rida.querySelector('.cartrow__artist'); if (artistEl) artistEl.textContent = alb.artist;
      var titleEl  = rida.querySelector('.cartrow__title');  if (titleEl)  titleEl.textContent = alb.album;
      var qtyEl   = rida.querySelector('.qty__val');      if (qtyEl)   qtyEl.textContent = kirje.kogus;
      var vanaHinnaEl = rida.querySelector('.cartrow__price-old');
      if (vanaHinnaEl) {
        vanaHinnaEl.hidden = !onKlubiHind;
        if (onKlubiHind) vanaHinnaEl.textContent = raha(+alb.hind * kirje.kogus);
      }
      var hinnaEl = rida.querySelector('.cartrow__price-now');
      if (hinnaEl) {
        hinnaEl.textContent = raha(uhikuhind * kirje.kogus);
        hinnaEl.classList.toggle('cartrow__price-now--klubi', onKlubiHind);
      }
      nimekiri.insertBefore(rida, tyhi);
      tk += kirje.kogus;
      vahe += uhikuhind * kirje.kogus;
    });

    var tarne = (tk === 0 || vahe >= TARNE_TASUTA) ? 0 : TARNE_HIND;
    set('.sum-tk', tk + ' tk');
    set('.sum-vahe', raha(vahe));
    set('.sum-tarne', tarne === 0 ? 'Tasuta' : raha(tarne));
    set('.sum-kokku', raha(vahe + tarne));
    if (tyhi) tyhi.hidden = tk > 0;
  }
  VH.joonistaKorv = joonistaKorv;

  /* --- korvi olekut muutvad toimingud --- */
  VH.lisaKorvi = function (id, kogus) {
    id = String(id);
    kogus = kogus || 1;
    var rida = korv.filter(function (r) { return String(r.id) === id; })[0];
    if (rida) rida.kogus += kogus;
    else korv.push({ id: id, kogus: kogus });
    salvestaKorv();
    joonistaKorv();

    /* Ostukorvi lisamine kasvatab albumi populaarsust — Populaarsed järjestub selle järgi.
       Atomaarne DB-funktsioon, et kiired järjestikused klõpsud ei kaotaks loendust. */
    var alb = (VH.albumid || []).filter(function (a) { return String(a.id) === id; })[0];
    if (alb) {
      window.sb.rpc('increment_ostukorvi_arv', { rida_id: id }).then(function (vastus) {
        if (vastus.error) { console.error('Populaarsuse arvesti uuendamine ebaõnnestus:', vastus.error); return; }
        alb.ostukorviArv = vastus.data.ostukorvi_arv;
        if (VH.joonistaPopulaarsed) VH.joonistaPopulaarsed();
        if (VH.uuendaPopMargid) VH.uuendaPopMargid();
      });
    }
  };
  VH.eemaldaKorvist = function (id) {
    korv = korv.filter(function (r) { return String(r.id) !== String(id); });
    salvestaKorv();
    joonistaKorv();
  };
  VH.seaKorviKogus = function (id, kogus) {
    var rida = korv.filter(function (r) { return String(r.id) === String(id); })[0];
    if (!rida) return;
    rida.kogus = Math.max(1, kogus);
    salvestaKorv();
    joonistaKorv();
  };

  /* --- korvi lehel: koguse muutmine ja eemaldamine (delegeeritud, sobib uute ridadega) --- */
  if (nimekiri) {
    nimekiri.addEventListener('click', function (e) {
      var rida = e.target.closest('.cartrow');
      if (!rida) return;
      var id = rida.dataset.id;
      var samm = e.target.closest('[data-samm]');
      if (samm) {
        var kirje = korv.filter(function (r) { return String(r.id) === String(id); })[0];
        if (kirje) VH.seaKorviKogus(id, kirje.kogus + (+samm.dataset.samm));
        return;
      }
      if (e.target.closest('.cartrow__del')) return VH.eemaldaKorvist(id);
      /* Klõps mujal real (pilt, artist, pealkiri, žanr, hind) viib tagasi
         albumi enda lehele. */
      location.hash = '#album/' + id;
    });
  }

  /* --- "Lisa ostukorvi" kõigil toote-kaartidel (avaleht, pood, otsing jne) --- */
  document.addEventListener('click', function (e) {
    var nupp = e.target.closest('.btn-cart');
    if (!nupp) return;
    var kaart = nupp.closest('[data-album-id]');
    if (!kaart) return;
    var alb = (VH.albumid || []).filter(function (a) { return String(a.id) === kaart.dataset.albumId; })[0];
    VH.lisaKorvi(kaart.dataset.albumId, 1);
    teata(alb ? 'Lisatud: ' + alb.artist + ' — ' + alb.album : 'Lisatud ostukorvi');
  });

  /* --- albumi enda leht: koguseväli + "Lisa ostukorvi" --- */
  var albKogusEl = document.getElementById('album-kogus');
  var albStepper = document.getElementById('album-kogus-valija');
  if (albStepper && albKogusEl) {
    albStepper.addEventListener('click', function (e) {
      var samm = e.target.closest('[data-samm]');
      if (!samm) return;
      var uus = Math.max(1, (+albKogusEl.textContent || 1) + (+samm.dataset.samm));
      albKogusEl.textContent = uus;
    });
  }
  var albOsta = document.getElementById('album-lisa-korvi');
  if (albOsta) {
    albOsta.addEventListener('click', function () {
      if (!VH.praeguAlbum) return;
      var kogus = albKogusEl ? (+albKogusEl.textContent || 1) : 1;
      VH.lisaKorvi(VH.praeguAlbum.id, kogus);
      teata('Lisatud: ' + VH.praeguAlbum.artist + ' — ' + VH.praeguAlbum.album);
      if (albKogusEl) albKogusEl.textContent = '1';
    });
  }

  joonistaKorv();
})();

/* Valikukaardid: makseviis ja tarneviis — üks valik rühma kohta.
   .opts--multi (nt Esiletõstmine: nädala album + soovitus korraga) on siit
   meelega välja jäetud — sellel on oma sõltumatu (mitte-eksklusiivne)
   klõpsu-käsitleja, iga nupp lülitub omaette. */
(function () {
  var ruhmad = document.querySelectorAll('.opts:not(.opts--multi)');
  for (var i = 0; i < ruhmad.length; i++) {
    (function (ruhm) {
      ruhm.addEventListener('click', function (e) {
        var el = e.target.closest('.opt');
        if (!el || !ruhm.contains(el)) return;
        var kaik = ruhm.querySelectorAll('.opt');
        for (var j = 0; j < kaik.length; j++) kaik[j].setAttribute('aria-pressed', 'false');
        el.setAttribute('aria-pressed', 'true');
        var seotud = ruhm.dataset.avab;
        if (seotud) {
          var plokid = document.querySelectorAll('[data-valik]');
          for (var k = 0; k < plokid.length; k++) {
            if (plokid[k].dataset.ruhm === seotud) {
              plokid[k].hidden = (plokid[k].dataset.valik !== el.dataset.valik);
            }
          }
        }
      });
    })(ruhmad[i]);
  }
})();
;

/* Albumi kaane suurendus */
(function () {
  var nupp = document.getElementById('albumi-pilt');
  var kiht = document.getElementById('albumi-suurendus');
  if (!nupp || !kiht) return;
  var sulge = kiht.querySelector('.lightbox__close');

  function ava()  { kiht.hidden = false; sulge.focus(); }
  function kinni(){ kiht.hidden = true;  nupp.focus(); }

  nupp.addEventListener('click', ava);
  kiht.addEventListener('click', kinni);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !kiht.hidden) kinni();
  });
})();
;

/* E-kirja lingilt (parooli taastamine, konto kinnitamine) saabudes on
   aadressi lõpus #access_token=…&type=recovery või #error=…. Supabase'i
   klient loeb selle ja puhastab aadressi kohe ära, nii et see jäetakse siin
   meelde ENNE kliendi loomist — muidu jõuaks kasutaja lihtsalt avalehele. */
window.VH = window.VH || {};
(function () {
  var h = location.hash;
  VH.taastamisLink = /[#&]type=recovery(&|$)/.test(h);
  var viga = h.match(/[#&]error_description=([^&]*)/);
  VH.lingiViga = viga ? decodeURIComponent(viga[1].replace(/\+/g, ' ')) : null;
})();

/* Supabase klient — avalik "publishable" võti, turvaline brauseris hoida.
   Kõik kirjutusõigused on piiratud RLS-reeglitega (vt supabase/). */
window.sb = supabase.createClient(
  'https://nqwgtbemnyqceshjwgzx.supabase.co',
  'sb_publishable_xSzqrp3OeapR8zPT9b0wDA_BCR1dm6p'
);
;

/* ==========================================================================
   Jagatud andmebaas. Vinüüli lisamise vorm kirjutab Supabase tabelisse
   "albumid"; esiletõstmine, andmebaasi nimekiri, avalehe "Uued tulijad" ja
   kõik filtriruudustikud loevad sama kohalikku vahemälu (VH.albumid), mis
   laadimisel Supabase'ist täidetakse.
   ========================================================================== */
window.VH = window.VH || {};
(function () {
  var VH = window.VH;
  VH.albumid = [];

  /* --- Supabase <-> kohaliku kirje kuju teisendused --- */
  function reaks(a) {
    return {
      artist: a.artist, album: a.album,
      aasta: a.aasta || null,
      firma: a.firma || null,
      hind: a.hind,
      klubihind: a.klubihind || null,
      soodushind: a.soodushind || null,
      laoseis: a.laoseis || null,
      eri: a.eri && a.eri.length ? a.eri : ['uus'],
      kirjeldus: a.kirjeldus || null,
      kirjeldus_en: a.kirjeldusEn || null,
      zanrid: a.zanrid || [],
      lood: a.lood || [],
      kaas: a.kaas || null,
      vinuul_pilt: a.vinuulPilt || null,
      pildid: a.pildid || [],
      esile_info: a.esileInfo || null,
      esile_info_en: a.esileInfoEn || null,
      nadala_kuupaev: a.nadalaKuupaev || null,
      soovituse_kuupaev: a.soovituseKuupaev || null
    };
  }
  function kirjeks(rida) {
    return {
      id: rida.id, artist: rida.artist, album: rida.album,
      aasta: rida.aasta, firma: rida.firma, hind: +rida.hind,
      klubihind: rida.klubihind !== null ? +rida.klubihind : null,
      soodushind: rida.soodushind !== null ? +rida.soodushind : null,
      laoseis: rida.laoseis, eri: rida.eri || ['uus'],
      kirjeldus: rida.kirjeldus, zanrid: rida.zanrid || [], lood: rida.lood || [],
      kaas: rida.kaas, vinuulPilt: rida.vinuul_pilt, pildid: rida.pildid || [],
      nadalaKuupaev: rida.nadala_kuupaev, soovituseKuupaev: rida.soovituse_kuupaev,
      esileInfo: rida.esile_info, ostukorviArv: rida.ostukorvi_arv || 0,
      kirjeldusEn: rida.kirjeldus_en || null, esileInfoEn: rida.esile_info_en || null,
      lisatud: rida.created_at ? new Date(rida.created_at).getTime() : Date.now()
    };
  }

  /* --- esiletõstmine (nädala album / soovitus): kirjutab Supabase'isse --- */
  VH.seaEsiletostmine = function (id, valjad) {
    return window.sb.from('albumid').update(valjad).eq('id', id).select().single()
      .then(function (vastus) {
        if (vastus.error) { console.error('Esiletõstmine ebaõnnestus:', vastus.error); return null; }
        var uuendatud = kirjeks(vastus.data);
        VH.kustutaAlbum(id);
        VH.lisaAlbum(uuendatud);
        return uuendatud;
      });
  };

  /* --- eemaldab esiletõstmise (nädala album või soovitus) --- */
  VH.eemaldaEsiletostmine = function (id, tuup) {
    var valjad = {};
    if (tuup === 'nadal') valjad.nadala_kuupaev = null;
    if (tuup === 'soovitus') valjad.soovituse_kuupaev = null;
    return VH.seaEsiletostmine(id, valjad).then(function (uuendatud) {
      if (!uuendatud) return null;
      VH.joonistaNadalaAlbum();
      VH.joonistaSoovitused();
      VH.joonistaBaas();
      return uuendatud;
    });
  };

  /* --- avalehe "Nädala album": uusima nadala_kuupaev'iga album --- */
  VH.joonistaNadalaAlbum = function () {
    var kandidaadid = VH.albumid.filter(function (a) { return a.nadalaKuupaev; });
    if (!kandidaadid.length) { VH.praeguNadalaAlbumId = null; return; }
    kandidaadid.sort(function (a, b) { return new Date(b.nadalaKuupaev) - new Date(a.nadalaKuupaev); });
    var alb = kandidaadid[0];
    VH.praeguNadalaAlbumId = alb.id;
    var w = document.querySelector('#vaade-avaleht .weekly');
    if (!w) return;
    w.dataset.albumId = alb.id;
    var a1 = w.querySelector('.weekly__artist'); if (a1) a1.textContent = alb.artist;
    var t1 = w.querySelector('.weekly__album');  if (t1) t1.textContent = alb.album;
    var g1 = w.querySelector('.weekly__genre');  if (g1) g1.textContent = tekstiks(alb);
    var copy = w.querySelector('.weekly__copy');
    var tekst = VH.lokaalne(alb, 'esileInfo') || VH.lokaalne(alb, 'kirjeldus');
    if (copy && tekst) {
      copy.innerHTML = '';
      tekst.split(/\n\s*\n/).forEach(function (l) {
        var p = document.createElement('p'); p.textContent = l.trim(); copy.appendChild(p);
      });
    }
    var pilt = alb.vinuulPilt || alb.kaas;
    if (pilt) {
      var fig = w.querySelector('.weekly__figure');
      if (fig) fig.innerHTML = '<img src="' + pilt + '" alt="' + alb.artist + ' — ' + alb.album
                 + '" style="width:100%;height:100%;object-fit:contain;display:block">';
    }
  };

  /* --- soovitused: uusimad soovituse_kuupaev'iga, kuni 4 (2 eelvaates) --- */
  VH.joonistaSoovitused = function () {
    var kandidaadid = VH.albumid.filter(function (a) { return a.soovituseKuupaev; });
    kandidaadid.sort(function (a, b) { return new Date(b.soovituseKuupaev) - new Date(a.soovituseKuupaev); });
    var suured = kandidaadid.slice(0, 4);
    VH.praegusedSoovitusteId = suured.map(function (a) { return a.id; });
    if (!suured.length) return;

    function taidaReco(kaart, alb) {
      kaart.dataset.albumId = alb.id;
      var a1 = kaart.querySelector('.reco__artist'); if (a1) a1.textContent = alb.artist;
      var t1 = kaart.querySelector('.reco__title');  if (t1) t1.textContent = alb.album;
      var txt = kaart.querySelector('.reco__text');  if (txt) txt.textContent = VH.lokaalne(alb, 'esileInfo') || VH.lokaalne(alb, 'kirjeldus') || '';
      var hindEl = kaart.querySelector('.reco__price span');
      var vanaHindEl = kaart.querySelector('.reco__price-old');
      if (alb.soodushind) {
        if (hindEl) hindEl.textContent = (+alb.soodushind).toFixed(2) + ' €';
        if (vanaHindEl) { vanaHindEl.textContent = (+alb.hind).toFixed(2) + ' €'; vanaHindEl.hidden = false; }
      } else {
        if (hindEl) hindEl.textContent = (+alb.hind).toFixed(2) + ' €';
        if (vanaHindEl) vanaHindEl.hidden = true;
      }
      var g1 = kaart.querySelector('.reco__genre');  if (g1) g1.textContent = tekstiks(alb);
      var pilt = alb.vinuulPilt || alb.kaas;
      if (pilt) {
        var art = kaart.querySelector('.reco__art');
        /* ainult toorik-svg/varasem img asendatakse — .reco__art sisaldab
           ka ostukorvi-ikooni nuppu, mida ei tohi kaotsi minna */
        var vanaKunst = art && art.querySelector(':scope > svg, :scope > img');
        if (vanaKunst) {
          var img = document.createElement('img');
          img.src = pilt; img.alt = '';
          img.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block';
          vanaKunst.replaceWith(img);
        }
      }
    }
    function taidaGrupp(sel, kogus) {
      var grid = document.querySelector(sel);
      if (!grid) return;
      var mall = grid.querySelector('.reco');
      if (!mall) return;
      mall = mall.cloneNode(true);
      grid.innerHTML = '';
      for (var i = 0; i < Math.min(kogus, suured.length); i++) {
        var kaart = mall.cloneNode(true);
        taidaReco(kaart, suured[i]);
        grid.appendChild(kaart);
      }
    }
    taidaGrupp('#vaade-pood .recos__grid', 2);
    taidaGrupp('#soovitused-suured', 4);
  };

  /* --- vinüüliklubi: ainult päris klubihinnaga albumid, kaardil kuvatakse
     ainult klubihind (mitte tavahind) --- */
  VH.joonistaKlubi = function () {
    var g = document.getElementById('tulemused-klubi');
    if (!g) return;
    var vanad = g.querySelectorAll('.card');
    for (var i = 0; i < vanad.length; i++) vanad[i].remove();
    VH.albumid.filter(function (a) { return a.klubihind; }).forEach(function (alb) {
      var k = ehitaKaart(alb);
      if (!k) return;
      var h = k.querySelector('.card__hind');
      if (h) h.innerHTML = '<b>' + (+alb.klubihind).toFixed(2) + ' €</b>';
      g.appendChild(k);
    });
  };

  /* --- "Populaarsed" eritoote-silt: 10 enim ostukorvi lisatud albumit --- */
  VH.uuendaPopMargid = function () {
    var top = VH.albumid.filter(function (a) { return a.ostukorviArv > 0; })
      .sort(function (a, b) { return b.ostukorviArv - a.ostukorviArv; })
      .slice(0, 10)
      .map(function (a) { return String(a.id); });
    var kaardid = document.querySelectorAll('.card[data-album-id]');
    for (var i = 0; i < kaardid.length; i++) {
      var k = kaardid[i];
      var osad = (k.dataset.eri || '').split(',').filter(function (s) { return s && s !== 'pop'; });
      if (top.indexOf(k.dataset.albumId) > -1) osad.push('pop');
      k.dataset.eri = osad.join(',');
    }
    if (VH.varskendaFiltrid) VH.varskendaFiltrid();
  };

  /* --- populaarsed: ostukorvi lisamiste arvu järgi, uusim võidab viigi --- */
  VH.joonistaPopulaarsed = function () {
    if (!VH.albumid.length) return;
    var sorteeritud = VH.albumid.slice().sort(function (a, b) {
      var vahe = (b.ostukorviArv || 0) - (a.ostukorviArv || 0);
      return vahe !== 0 ? vahe : (b.lisatud - a.lisatud);
    });
    function taidaKaardid(gridId, kogus) {
      var g = document.getElementById(gridId);
      if (!g) return;
      var vanad = g.querySelectorAll('.card');
      for (var i = 0; i < vanad.length; i++) vanad[i].remove();
      var n = Math.min(kogus, sorteeritud.length);
      for (var j = 0; j < n; j++) {
        var k = ehitaKaart(sorteeritud[j]);
        if (k) g.appendChild(k);
      }
    }
    taidaKaardid('avaleht-populaarsed', 5);
    taidaKaardid('kollektsioon-populaarsed', 5);
    taidaKaardid('tulemused-populaarsed', sorteeritud.length);
    taidaKaardid('tulemused-otsing', sorteeritud.length);   /* otsingu vaikimisi järjestus */
  };

  /* --- vinüüliarhiiv: albumid, mille ilmumisaastast on üle 10 aasta ---
     Kollektsiooni lehel eelvaade (max 5, "Sirvi kõiki" viib kogu nimekirjani);
     eraldi vaade #arhiiv-koik näitab kõiki, filtrite/sortimisega. */
  function arhiiviAlbumid() {
    var praeguneAasta = new Date().getFullYear();
    var vanad = VH.albumid.filter(function (a) { return a.aasta && (praeguneAasta - a.aasta) > 10; });
    vanad.sort(function (a, b) { return a.aasta - b.aasta; });
    return vanad;
  }
  VH.joonistaVinuuliarhiiv = function () {
    var vanad = arhiiviAlbumid();
    if (!vanad.length) return;
    var g = document.getElementById('kategooria-arhiiv');
    if (!g) return;
    var vanadKaardid = g.querySelectorAll('.card');
    for (var i = 0; i < vanadKaardid.length; i++) vanadKaardid[i].remove();
    var n = Math.min(5, vanad.length);
    for (var j = 0; j < n; j++) {
      var k = ehitaKaart(vanad[j]);
      if (k) g.appendChild(k);
    }
  };
  VH.joonistaArhiiviKoik = function () {
    var g = document.getElementById('tulemused-arhiiv');
    if (!g) return;
    var vanadKaardid = g.querySelectorAll('.card');
    for (var i = 0; i < vanadKaardid.length; i++) vanadKaardid[i].remove();
    arhiiviAlbumid().forEach(function (alb) {
      var k = ehitaKaart(alb);
      if (k) g.appendChild(k);
    });
  };

  /* --- admini loodud kohandatud sektsioonid Kollektsiooni lehel, Vinüüliarhiivi järel --- */
  VH.joonistaKogumikud = function () {
    var koht = document.getElementById('kategooria-kogumikud');
    if (!koht) return;
    koht.innerHTML = '';
    (VH.kogumikud || []).forEach(function (sektsioon) {
      var albumid = sektsioon.albumiId
        .map(function (id) { return VH.albumid.filter(function (a) { return String(a.id) === String(id); })[0]; })
        .filter(Boolean);
      if (!albumid.length) return;
      var sect = document.createElement('section');
      sect.className = 'section';
      var head = document.createElement('div');
      head.className = 'section__head';
      var h2 = document.createElement('h2');
      h2.className = 'section__title gradient-text';
      h2.textContent = VH.lokaalne(sektsioon, 'pealkiri');
      head.appendChild(h2);
      if (sektsioon.silt) {
        var silt = document.createElement('span');
        silt.className = 'section__silt';
        silt.textContent = VH.lokaalne(sektsioon, 'silt');
        head.appendChild(silt);
      }
      sect.appendChild(head);
      var grid = document.createElement('div');
      grid.className = 'grid';
      albumid.forEach(function (a) {
        var k = ehitaKaart(a);
        if (k) grid.appendChild(k);
      });
      sect.appendChild(grid);
      koht.appendChild(sect);
    });
  };

  /* ==========================================================================
     Kataloogi laadimine.
     Supabase'i tasuta projekt võib olla aeglane (ärkab unest) või hetkeks
     kättesaamatu. Varem tehti üks päring ilma aegumise ja korduseta — kui see
     ebaõnnestus, jäid lehele tühjad toorikkaardid kuni käsitsi värskenduseni.
     Nüüd:
       1. viimane edukas kataloog hoitakse localStorage'is ja joonistatakse
          kohe (korduvkülastaja näeb albumeid ilma ootamata);
       2. päringul on aegumine (10 s) ja kuni 4 kordust kasvava pausiga;
       3. kui ikka ei õnnestu, näidatakse teadet nupuga "Proovi uuesti".
     ========================================================================== */
  var VAHEMALU_VOTI = 'vinylhub-albumid-v1';
  var PARINGU_AEG = 10000;
  var KORDUSI = 4;
  var joonistatudJson = null;

  function loeVahemalu() {
    try { return JSON.parse(localStorage.getItem(VAHEMALU_VOTI)); } catch (e) { return null; }
  }
  function salvestaVahemallu(read) {
    try { localStorage.setItem(VAHEMALU_VOTI, JSON.stringify(read)); } catch (e) { /* täis/keelatud */ }
  }

  var olekEl = null;
  function naitaOlekut(tekst, kordusNupp) {
    if (!olekEl) {
      olekEl = document.createElement('div');
      olekEl.className = 'vh-olek';
      olekEl.setAttribute('role', 'status');
      olekEl.innerHTML = '<span></span><button type="button">Proovi uuesti</button>';
      olekEl.querySelector('button').addEventListener('click', function () {
        VH.laadiAndmebaasist();
      });
      document.body.appendChild(olekEl);
    }
    if (!tekst) { olekEl.hidden = true; return; }
    olekEl.querySelector('span').textContent = tekst;
    olekEl.querySelector('button').hidden = !kordusNupp;
    olekEl.hidden = false;
  }

  function oota(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  function paringAlbumid(katse) {
    var ctrl = window.AbortController ? new AbortController() : null;
    var taimer = ctrl ? setTimeout(function () { ctrl.abort(); }, PARINGU_AEG) : null;
    var paring = window.sb.from('albumid').select('*').order('created_at', { ascending: true });
    if (ctrl) paring = paring.abortSignal(ctrl.signal);
    return Promise.resolve(paring).then(function (vastus) {
      clearTimeout(taimer);
      if (vastus.error) throw vastus.error;
      return vastus.data || [];
    }, function (err) {
      clearTimeout(taimer);
      throw err;
    }).catch(function (err) {
      if (katse >= KORDUSI) throw err;
      var paus = 1000 * Math.pow(2, katse);          /* 1 s, 2 s, 4 s, 8 s */
      console.warn('Albumite laadimine ebaõnnestus (katse ' + (katse + 1) + '), proovin uuesti ' +
                   (paus / 1000) + ' s pärast:', err && err.message ? err.message : err);
      return oota(paus).then(function () { return paringAlbumid(katse + 1); });
    });
  }

  /* Joonistab read ekraanile. Kui sama kataloog on juba joonistatud, ei tee
     midagi; kui varem oli vahemälust joonistatud vanem seis, asendatakse see. */
  function joonistaRead(read) {
    var json = JSON.stringify(read);
    if (json === joonistatudJson) return;
    VH.albumid.slice().forEach(function (a) { VH.kustutaAlbum(a.id); });
    read.forEach(function (rida) { VH.lisaAlbum(kirjeks(rida)); });
    joonistatudJson = json;
    if (VH.joonistaKorv) VH.joonistaKorv();      /* korv vajab kataloogi hindade/piltide jaoks */
    VH.joonistaNadalaAlbum();
    VH.joonistaSoovitused();
    VH.joonistaPopulaarsed();
    VH.joonistaVinuuliarhiiv();
    VH.joonistaArhiiviKoik();
    VH.joonistaKlubi();
    VH.joonistaBaas();          /* uuenda esiletõstmise sildid nüüd, kui staatus on teada */
    VH.uuendaPopMargid();
    if (VH.uuendaHinnaPiirid) VH.uuendaHinnaPiirid();
    if (VH.naitaVaadet) VH.naitaVaadet();  /* täida #album/ID otselink, kui sellega saabuti */
  }

  var laebParasjagu = false;
  VH.laadiAndmebaasist = function () {
    if (laebParasjagu) return Promise.resolve();
    laebParasjagu = true;

    var vahemalu = loeVahemalu();
    if (!joonistatudJson && Array.isArray(vahemalu) && vahemalu.length) joonistaRead(vahemalu);

    /* Teade ainult siis, kui ekraanil pole veel midagi näidata ja ootamine venib */
    var aeglaneTaimer = setTimeout(function () {
      if (!joonistatudJson) naitaOlekut('Laen vinüüle… andmebaas ärkab, see võib võtta mõne sekundi.', false);
    }, 2500);

    return paringAlbumid(0).then(function (read) {
      clearTimeout(aeglaneTaimer);
      naitaOlekut(null);
      salvestaVahemallu(read);
      joonistaRead(read);
      if (VH.puhastaKorv) VH.puhastaKorv();      /* eemalda korvist kustutatud albumid */
      VH.laadiKogumikud();
    }).catch(function (err) {
      clearTimeout(aeglaneTaimer);
      console.error('Albumite laadimine ebaõnnestus:', err);
      naitaOlekut(joonistatudJson
        ? 'Näitan viimati salvestatud kataloogi — andmebaas ei vasta hetkel.'
        : 'Vinüülide laadimine ebaõnnestus.', true);
    }).then(function () {
      laebParasjagu = false;
    });
  };

  /* --- kirjutab uue albumi Supabase'isse ja seejärel ekraanile --- */
  VH.salvestaUusAlbum = function (kirje) {
    return window.sb.from('albumid').insert(reaks(kirje)).select().single()
      .then(function (vastus) {
        if (vastus.error) { console.error('Salvestamine ebaõnnestus:', vastus.error); return null; }
        var uus = kirjeks(vastus.data);
        VH.lisaAlbum(uus);
        return uus;
      });
  };

  /* --- kirjutab olemasoleva albumi Supabase'is üle --- */
  VH.uuendaAlbum = function (id, kirje) {
    return window.sb.from('albumid').update(reaks(kirje)).eq('id', id).select().single()
      .then(function (vastus) {
        if (vastus.error) { console.error('Uuendamine ebaõnnestus:', vastus.error); return null; }
        var uuendatud = kirjeks(vastus.data);
        VH.kustutaAlbum(id);
        VH.lisaAlbum(uuendatud);
        return uuendatud;
      });
  };

  /* --- kustutab Supabase'ist ja seejärel ekraanilt --- */
  VH.kustutaAlbumAndmebaasist = function (id) {
    return window.sb.from('albumid').delete().eq('id', id)
      .then(function (vastus) {
        if (vastus.error) { console.error('Kustutamine ebaõnnestus:', vastus.error); return false; }
        VH.kustutaAlbum(id);
        return true;
      });
  };

  /* --- kogumikud: admini loodud kohandatud albumikogumikud --- */
  VH.kogumikud = [];

  VH.laadiKogumikud = function () {
    return window.sb.from('kogumikud')
      .select('*, kogumikud_albumid(album_id, jrk)')
      .order('jrk', { ascending: true })
      .then(function (vastus) {
        if (vastus.error) { console.error('Kogumike laadimine ebaõnnestus:', vastus.error); return; }
        VH.kogumikud = vastus.data.map(function (rida) {
          var seosed = (rida.kogumikud_albumid || []).slice().sort(function (a, b) { return a.jrk - b.jrk; });
          return {
            id: rida.id, pealkiri: rida.pealkiri, silt: rida.silt, jrk: rida.jrk,
            pealkiriEn: rida.pealkiri_en || null, siltEn: rida.silt_en || null,
            albumiId: seosed.map(function (s) { return s.album_id; })
          };
        });
        VH.joonistaKogumikud();
        if (VH.joonistaKogumikudNimekiri) VH.joonistaKogumikudNimekiri();
      });
  };

  /* id olemasoleva sektsiooni uuendamiseks, muidu luuakse uus */
  VH.salvestaKogumik = function (id, kirje) {
    var rida = { pealkiri: kirje.pealkiri, silt: kirje.silt || null, jrk: kirje.jrk || 0,
                 pealkiri_en: kirje.pealkiriEn || null, silt_en: kirje.siltEn || null };
    var toiming = id
      ? window.sb.from('kogumikud').update(rida).eq('id', id).select().single()
      : window.sb.from('kogumikud').insert(rida).select().single();
    return toiming.then(function (vastus) {
      if (vastus.error) { console.error('Kogumiku salvestamine ebaõnnestus:', vastus.error); return null; }
      var sihtId = vastus.data.id;
      return window.sb.from('kogumikud_albumid').delete().eq('kogumiku_id', sihtId).then(function () {
        var read = (kirje.albumiId || []).map(function (albumId, idx) {
          return { kogumiku_id: sihtId, album_id: albumId, jrk: idx };
        });
        return read.length ? window.sb.from('kogumikud_albumid').insert(read) : Promise.resolve();
      }).then(function () {
        return VH.laadiKogumikud().then(function () { return sihtId; });
      });
    });
  };

  VH.kustutaKogumik = function (id) {
    return window.sb.from('kogumikud').delete().eq('id', id).then(function (vastus) {
      if (vastus.error) { console.error('Kogumiku kustutamine ebaõnnestus:', vastus.error); return false; }
      return VH.laadiKogumikud().then(function () { return true; });
    });
  };

  /* --- vähendab pildi enne üleslaadimist: max 1200 px, WebP ---
     Varasemad kaanepildid olid 1–3 MB PNG-d (kokku ~40 MB), mis tegi lehe
     aeglaseks ja kulutas Supabase'i tasuta mahu. 1200 px WebP on ~100–200 KB.
     Kui brauser WebP-d ei oska või pilt on juba väike, jääb originaal. */
  var PILDI_MAX = 1200;
  function tihendaPilt(blob) {
    if (!/^image\/(png|jpe?g|webp)$/.test(blob.type) || !window.createImageBitmap) return Promise.resolve(blob);
    return createImageBitmap(blob).then(function (bmp) {
      var suhe = Math.min(1, PILDI_MAX / Math.max(bmp.width, bmp.height));
      var c = document.createElement('canvas');
      c.width = Math.round(bmp.width * suhe);
      c.height = Math.round(bmp.height * suhe);
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      return new Promise(function (ok) { c.toBlob(ok, 'image/webp', 0.85); });
    }).then(function (uus) {
      return (uus && uus.type === 'image/webp' && uus.size < blob.size) ? uus : blob;
    }).catch(function () { return blob; });
  }

  /* --- laeb pildifaili Supabase Storage'isse ja tagastab avaliku URL-i --- */
  VH.laePiltUles = function (andmeUrl, nimeVihje) {
    if (!andmeUrl || andmeUrl.indexOf('data:') !== 0) return Promise.resolve(andmeUrl || null);
    return fetch(andmeUrl).then(function (r) { return r.blob(); }).then(tihendaPilt).then(function (blob) {
      var laiend = (blob.type.split('/')[1] || 'jpg').split('+')[0];
      var tee = Date.now() + '-' + Math.round(Math.random() * 1e9) + '-' + (nimeVihje || 'pilt') + '.' + laiend;
      /* failinimi on unikaalne ega muutu kunagi → brauser võib seda aasta hoida */
      return window.sb.storage.from('albumipildid').upload(tee, blob, { contentType: blob.type, cacheControl: '31536000' });
    }).then(function (yles) {
      if (yles.error) { console.error('Pildi üleslaadimine ebaõnnestus:', yles.error); return null; }
      return window.sb.storage.from('albumipildid').getPublicUrl(yles.data.path).data.publicUrl;
    });
  };

  /* --- kuhu uued kaardid lähevad --- */
  /* Täisloendid: siia mahub piiramatult */
  /* NB: *-populaarsed ja tulemused-otsing ruudustikud EI kuulu siia — need
     täidab eraldi VH.joonistaPopulaarsed() (otsingu vaikimisi järjestus on
     samuti populaarsuse järgi). tulemused-klubi täidab VH.joonistaKlubi()
     ainult klubihinnaga albumitega. */
  var TAIS = ['tulemused-pood', 'tulemused-kategooria',
              'tulemused-uued',
              'soovitused-kaardid'];
  /* Ühe rea plokid: avaleht ja kollektsiooni sektsioonid — max 5 kaarti,
     ülejäänud jäävad ainult "Sirvi kõiki" lehele */
  var UKS_RIDA = ['avaleht-uued', 'kollektsioon-uued'];
  var RIDA_MAX = 5;

  function elemendid(nimekiri) {
    var out = [];
    for (var i = 0; i < nimekiri.length; i++) {
      var el = document.getElementById(nimekiri[i]);
      if (el) out.push(el);
    }
    return out;
  }
  function ruudustikud() { return elemendid(TAIS).concat(elemendid(UKS_RIDA)); }

  function loika() {
    elemendid(UKS_RIDA).forEach(function (g) {
      var k = g.querySelectorAll('.card');
      for (var i = RIDA_MAX; i < k.length; i++) k[i].remove();
    });
  }

  /* "Sirvi kõiki"/otsingu ruudustikud näitavad ainult päris tulemusi —
     niipea kui seal on üks päris album, kaovad kujundustoorikud sealt. */
  function puhastaToorikud() {
    elemendid(TAIS).forEach(function (g) {
      var toorikud = g.querySelectorAll('.card:not([data-album-id])');
      for (var i = 0; i < toorikud.length; i++) toorikud[i].remove();
    });
  }

  var kaardiMallPuhas = null;
  function kaardiMall() {
    if (!kaardiMallPuhas) {
      var n = document.querySelector('#vaade-avaleht .card');
      kaardiMallPuhas = n ? n.cloneNode(true) : null;
    }
    return kaardiMallPuhas ? kaardiMallPuhas.cloneNode(true) : null;
  }

  function tekstiks(alb) {
    return alb.zanrid.length ? alb.zanrid.map(function (z) { return z.nimi; }).join(' • ') : 'Lisa žanr';
  }

  function ehitaKaart(alb) {
    var k = kaardiMall();
    if (!k) return null;
    k.dataset.albumId = alb.id;
    k.dataset.zanr  = alb.zanrid.map(function (z) { return z.slug; }).join(',') || 'muu';
    k.dataset.hind  = alb.hind;
    var eriSildid = (alb.eri && alb.eri.length ? alb.eri.slice() : ['uus']);
    if (alb.klubihind) eriSildid.push('klubi');
    if (alb.soodushind) eriSildid.push('soodus');
    k.dataset.eri   = eriSildid.join(',');
    k.dataset.aasta = alb.aasta || new Date().getFullYear();
    var zanriNimed = alb.zanrid.map(function (z) { return z.nimi; }).join(' ');
    k.dataset.nimi  = (alb.artist + ' ' + alb.album + ' ' + zanriNimed).toLowerCase();

    var lnk = k.querySelector('.card__link');
    if (lnk) { lnk.textContent = alb.artist; lnk.setAttribute('href', '#album'); }
    else { var a = k.querySelector('.card__artist'); if (a) a.textContent = alb.artist; }
    var t = k.querySelector('.card__title'); if (t) t.textContent = alb.album;
    var h = k.querySelector('.card__hind');
    if (h) {
      h.textContent = (+alb.hind).toFixed(2) + ' €';
      h.hidden = false;
    }
    var g = k.querySelector('.card__genre'); if (g) g.textContent = tekstiks(alb);

    if (alb.kaas) {
      var kate = k.querySelector('.card__cover');
      if (kate) {
        kate.classList.remove('card__cover--blank');
        var toorik = kate.querySelector(':scope > svg');
        if (toorik) toorik.remove();
        var img = document.createElement('img');
        img.loading = 'lazy';          /* peidetud vaadete pilte ei laeta enne, kui neid vaja on */
        img.decoding = 'async';
        img.src = alb.kaas;
        img.alt = '';
        img.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block';
        kate.insertBefore(img, kate.firstChild);
      }
    }
    return k;
  }

  /* Kõik eriti vaated (nädala album, soovitused, klubi, populaarsed, arhiiv)
     peavad iga lisamise/muutmise/kustutamise järel end uuesti joonistama,
     muidu jääb nt muudetud kirjeldus vanana soovituse kaardile püsima. */
  function varskendaEriVaateid() {
    VH.joonistaNadalaAlbum();
    VH.joonistaSoovitused();
    VH.joonistaKlubi();
    VH.joonistaPopulaarsed();
    VH.joonistaVinuuliarhiiv();
    VH.joonistaArhiiviKoik();
    VH.uuendaPopMargid();
  }

  /* "Uued tulijad" näitab ainult jooksva aasta väljalaskeid — vanemad
     albumid (sh need, mis lähevad hiljem Vinüüliarhiivi alla) ei tohi
     korraga mõlemas sektsioonis olla. */
  var UUED_RUUDUSTIKUD = ['tulemused-uued', 'avaleht-uued', 'kollektsioon-uued'];
  VH.lisaAlbum = function (alb) {
    VH.albumid.unshift(alb);                       /* uusim ette */
    var onKaesolevaAastaValjalase = +alb.aasta === new Date().getFullYear();
    ruudustikud().forEach(function (g) {
      if (UUED_RUUDUSTIKUD.indexOf(g.id) > -1 && !onKaesolevaAastaValjalase) return;
      var k = ehitaKaart(alb);
      if (k) g.insertBefore(k, g.firstElementChild);
    });
    loika();                       /* avalehele jääb üks rida */
    puhastaToorikud();
    VH.joonistaBaas();
    varskendaEriVaateid();
    if (VH.varskendaFiltrid) VH.varskendaFiltrid();
    return alb;
  };

  VH.kustutaAlbum = function (id) {
    VH.albumid = VH.albumid.filter(function (a) { return String(a.id) !== String(id); });
    var kaardid = document.querySelectorAll('.card[data-album-id="' + id + '"]');
    for (var i = 0; i < kaardid.length; i++) kaardid[i].remove();
    VH.joonistaBaas();
    varskendaEriVaateid();
    if (VH.varskendaFiltrid) VH.varskendaFiltrid();
  };

  /* --- albumi lehe täitmine (admin ja andmebaas kasutavad sama koodi) --- */
  function seaRida(nimi, sisu) {
    var read = document.querySelectorAll('[data-rida="' + nimi + '"]');
    var vali = document.querySelectorAll('[data-valja="' + nimi + '"]');
    var on = !!sisu;
    for (var i = 0; i < vali.length; i++) if (on) vali[i].textContent = sisu;
    for (var j = 0; j < read.length; j++) read[j].hidden = !on;
  }

  VH.taidaAlbum = function (a) {
    VH.praeguAlbum = a;
    seaRida('artist', a.artist);
    seaRida('album', a.album);
    var hinnaPlokk = document.getElementById('albumi-hind');
    var vanaHindEl = document.querySelector('[data-valja="hind-vana"]');
    if (a.soodushind) {
      seaRida('hind', (+a.soodushind).toFixed(2) + ' €');
      if (vanaHindEl) { vanaHindEl.textContent = (+a.hind).toFixed(2) + ' €'; vanaHindEl.hidden = false; }
      if (hinnaPlokk) hinnaPlokk.classList.add('album__price--sale');
    } else {
      seaRida('hind', (+a.hind).toFixed(2) + ' €');
      if (vanaHindEl) vanaHindEl.hidden = true;
      if (hinnaPlokk) hinnaPlokk.classList.remove('album__price--sale');
    }
    seaRida('klubihind', a.klubihind ? (+a.klubihind).toFixed(2) + ' €' : '');
    seaRida('aasta', a.aasta || '');
    seaRida('firma', a.firma || '');
    seaRida('zanr', tekstiks(a) === 'Lisa žanr' ? '' : tekstiks(a));
    var ette = a.eri.indexOf('ette') > -1;
    seaRida('saadavus', ette ? 'Vinüül · LP · Ettetellimisel' : 'Vinüül · LP');
    seaRida('laoseis', ette ? 'Ettetellimisel' : (a.laoseis ? a.laoseis + ' tk' : ''));

    var kirjEl = document.querySelector('[data-valja="kirjeldus"]');
    var kirjRida = document.querySelector('[data-rida="kirjeldus"]');
    var kirjeldus = VH.lokaalne(a, 'kirjeldus');
    if (kirjeldus && kirjEl) {
      kirjEl.innerHTML = '';
      kirjeldus.split(/\n\s*\n/).forEach(function (l) {
        var p = document.createElement('p'); p.textContent = l.trim(); kirjEl.appendChild(p);
      });
      kirjRida.hidden = false;
    } else if (kirjRida) { kirjRida.hidden = true; }

    var loodSiht = document.querySelector('[data-valja="lood"]');
    var loodRida = document.querySelector('[data-rida="lood"]');
    if ((a.lood || []).length && loodSiht) {
      loodSiht.innerHTML = '';
      a.lood.forEach(function (l) {
        var li = document.createElement('li');
        li.textContent = l.nimi;
        if (l.kestus) { var t = document.createElement('time'); t.textContent = l.kestus; li.appendChild(t); }
        loodSiht.appendChild(li);
      });
      loodRida.hidden = false;
    } else if (loodRida) { loodRida.hidden = true; }

    ['albumi-kaas', 'albumi-kaas-suur'].forEach(function (id) {
      var box = document.getElementById(id);
      if (!box) return;
      var suur = (id.indexOf('suur') > -1);
      if (a.kaas || a.vinuulPilt) {
        var src = a.kaas || a.vinuulPilt;
        box.innerHTML = '<img src="' + src + '" alt="' + a.artist + ' — ' + a.album + '" style="'
          + (suur ? 'width:min(76vmin,640px)' : 'width:100%') + ';display:block;border-radius:12px">';
      }
    });

    /* --- sarnased vinüülid: vähemalt üks ühine žanr --- */
    var sarnasedGrid = document.getElementById('albumi-sarnased');
    if (sarnasedGrid) {
      var minuZanrid = (a.zanrid || []).map(function (z) { return z.slug; });
      var sarnased = VH.albumid.filter(function (b) {
        if (String(b.id) === String(a.id)) return false;
        var bZanrid = (b.zanrid || []).map(function (z) { return z.slug; });
        return bZanrid.some(function (s) { return minuZanrid.indexOf(s) > -1; });
      }).slice(0, 5);
      /* Vanad kaardid (ka kujunduse toorikud) eemaldatakse alati; kui
         sarnaseid pole, peidetakse kogu sektsioon, mitte ei jäeta tühje toorikuid. */
      var vanadKaardid = sarnasedGrid.querySelectorAll('.card');
      for (var si = 0; si < vanadKaardid.length; si++) vanadKaardid[si].remove();
      sarnased.forEach(function (b) {
        var k = ehitaKaart(b);
        if (k) sarnasedGrid.appendChild(k);
      });
      var sarnasedSektsioon = sarnasedGrid.closest('section');
      if (sarnasedSektsioon) sarnasedSektsioon.hidden = !sarnased.length;
    }
  };

  /* --- andmebaasi nimekiri --- */
  VH.joonistaBaas = function () {
    var siht = document.getElementById('db-nimekiri');
    if (!siht) return;
    if (!VH.albumid.length) {
      siht.innerHTML = '<p class="dbempty">Andmebaas on tühi. Lisa esimene vinüül vahekaardilt '
                     + '<a href="#admin">Vinüüli lisamine</a>.</p>';
      return;
    }
    siht.innerHTML = '';
    VH.albumid.forEach(function (a) {
      var rida = document.createElement('div');
      rida.className = 'dbrow';
      var pilt = a.kaas
        ? '<img src="' + a.kaas + '" alt="">'
        : '<svg viewBox="0 0 520 520" aria-hidden="true"><use href="#kaanetoorik"/></svg>';
      rida.innerHTML =
        '<span class="dbrow__art">' + pilt + '</span>' +
        '<button class="dbrow__info" type="button"><p class="dbrow__artist"></p>' +
          '<p class="dbrow__album"></p><p class="dbrow__meta"></p></button>' +
        '<span class="dbrow__esile"></span>' +
        '<span class="dbrow__nupud">' +
          '<button type="button" data-teg="muuda">Muuda</button>' +
          '<button type="button" data-teg="kustuta">Kustuta</button>' +
        '</span>';
      rida.querySelector('.dbrow__artist').textContent = a.artist;
      rida.querySelector('.dbrow__album').textContent = a.album;
      rida.querySelector('.dbrow__meta').textContent =
        [a.aasta, tekstiks(a), (+a.hind).toFixed(2) + ' €'].filter(Boolean).join(' · ');

      var esileEl = rida.querySelector('.dbrow__esile');
      function lisaSilt(tekst, tuup) {
        var silt = document.createElement('span');
        silt.className = 'dbrow__silt';
        var span = document.createElement('span');
        span.textContent = tekst;
        var nupp = document.createElement('button');
        nupp.type = 'button';
        nupp.setAttribute('aria-label', 'Eemalda esiletõst: ' + tekst);
        nupp.textContent = '×';
        nupp.addEventListener('click', function (e) {
          e.stopPropagation();
          VH.eemaldaEsiletostmine(a.id, tuup);
        });
        silt.appendChild(span);
        silt.appendChild(nupp);
        esileEl.appendChild(silt);
      }
      if (VH.praeguNadalaAlbumId != null && String(VH.praeguNadalaAlbumId) === String(a.id)) lisaSilt('Nädala album', 'nadal');
      if ((VH.praegusedSoovitusteId || []).some(function (id) { return String(id) === String(a.id); })) lisaSilt('Soovitus', 'soovitus');
      rida.querySelector('.dbrow__info').addEventListener('click', function () {
        VH.taidaAlbum(a);
        location.hash = '#album';
      });
      rida.querySelector('[data-teg="kustuta"]').addEventListener('click', function () {
        if (confirm(VH.t('Kustutada "' + a.artist + ' — ' + a.album + '"?'))) {
          VH.kustutaAlbumAndmebaasist(a.id);
        }
      });
      rida.querySelector('[data-teg="muuda"]').addEventListener('click', function () {
        if (VH.laadiVormi) VH.laadiVormi(a);
        location.hash = '#admin';
      });
      siht.appendChild(rida);
    });
  };

  /* --- kaardil/soovitusel/nädala albumil klõpsates täida albumi leht õigete
     andmetega enne #album avanemist --- */
  document.addEventListener('click', function (e) {
    var link = e.target.closest('.card__link, .reco .btn-read, .weekly__more');
    if (!link) return;
    var kaart = link.closest('[data-album-id]');
    if (!kaart) return;
    var alb = VH.albumid.filter(function (a) { return String(a.id) === kaart.dataset.albumId; })[0];
    if (alb) VH.taidaAlbum(alb);
  });

  VH.laadiAndmebaasist();
  /* kui võrk tuli tagasi, proovi uuesti (laadiAndmebaasist ei tee topeltpäringut) */
  window.addEventListener('online', function () { VH.laadiAndmebaasist(); });
})();
;

/* ==========================================================================
   Admin: vorm kirjutab albumi lehele. Täitmata väli peidab terve rea, nii et
   albumi leht näeb välja täpselt nii, nagu andmeid on — koos või ilma
   lugude nimekirjata.
   ========================================================================== */
(function () {
  var vorm = document.getElementById('admin-vorm');
  if (!vorm) return;

  var loodEl = document.getElementById('a-lood');
  var teade  = document.getElementById('a-teade');
  var pildiFailid = [];
  /* Milline pilt on märgitud "vaikimisi" (albumikaardi) pildiks — hoitakse
     URL/data-URL väärtust, mitte indeksit. See saab albumi kaas-pildiks.
     Kui midagi pole märgitud, on vaikimisi kaanepilt lihtsalt esimene pilt.
     Esiletõstetud pilt on eraldi, samuti käsitsi märgitav — see saab
     nädala albumi / soovituse kaardi pildiks (kui midagi pole märgitud,
     kasutavad need kohad lihtsalt kaanepilti). */
  var vaikimisiPildiUrl = null;
  var esiletostetudPildiUrl = null;
  var muudetavId = null;

  /* --- lugude read --- */
  function lisaLugu(pealkiri, kestus) {
    var rida = document.createElement('div');
    rida.className = 'trackrow';
    rida.innerHTML =
      '<input type="text" placeholder="Loo pealkiri" aria-label="Loo pealkiri">' +
      '<input type="text" placeholder="0:00" aria-label="Kestus">' +
      '<button type="button" aria-label="Eemalda lugu">&times;</button>';
    if (pealkiri) rida.children[0].value = pealkiri;
    if (kestus)   rida.children[1].value = kestus;
    rida.children[2].addEventListener('click', function () { rida.remove(); });
    loodEl.appendChild(rida);
  }
  document.getElementById('a-lisa-lugu').addEventListener('click', function () { lisaLugu(); });

  /* --- žanrivalik --- */
  var zanriNupud = document.querySelectorAll('#a-zanrid button');
  for (var i = 0; i < zanriNupud.length; i++) {
    zanriNupud[i].addEventListener('click', function () {
      this.setAttribute('aria-pressed', this.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
    });
  }

  /* --- pildigalerii: mitu pilti ---
     Vaikimisi kaanepilt märgitakse klõpsates pildi peal oleval linnukesel.
     Nädala album / soovitus kasutavad käsitsi "Esiletõstmine" nupuga
     märgitud pilti, kui selline on olemas (muidu kaanepilti). */
  function joonistaPildid() {
    var kast = document.getElementById('a-pildid');
    kast.innerHTML = '';
    /* Kui märgitud pilt kustutati vahepeal, ei jää see enam üheski galerii
       kirjes kehtima — nulli see, muidu jääks "kummitav" märge püsima. */
    if (vaikimisiPildiUrl && pildiFailid.indexOf(vaikimisiPildiUrl) === -1) vaikimisiPildiUrl = null;
    if (esiletostetudPildiUrl && pildiFailid.indexOf(esiletostetudPildiUrl) === -1) esiletostetudPildiUrl = null;
    pildiFailid.forEach(function (andmed, idx) {
      var el = document.createElement('div');
      el.className = 'piltgalerii__item';
      var onVaikimisi = andmed === vaikimisiPildiUrl;
      var onEsiletostmine = andmed === esiletostetudPildiUrl;
      var vaikimisiSilt = onVaikimisi ? 'Vaikimisi kaanepilt' : 'Määra vaikimisi kaanepildiks';
      el.innerHTML =
        '<span class="piltgalerii__pilt"><img src="' + andmed + '" alt="Pilt ' + (idx + 1) + '">' +
          '<button type="button" class="piltgalerii__vaikimisi-badge' + (onVaikimisi ? ' piltgalerii__vaikimisi-badge--aktiivne' : '') + '" ' +
            'data-toiming="vaikimisi" aria-pressed="' + onVaikimisi + '" aria-label="' + vaikimisiSilt + '" title="' + vaikimisiSilt + '">' +
            '<svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z"/></svg>' +
          '</button>' +
          '<button type="button" class="piltgalerii__kustuta-badge" data-toiming="kustuta" aria-label="Kustuta pilt" title="Kustuta pilt">&times;</button>' +
        '</span>' +
        '<button type="button" class="piltgalerii__vaikimisi' + (onEsiletostmine ? ' piltgalerii__vaikimisi--aktiivne' : '') + '" ' +
          'data-toiming="esiletostmine" aria-pressed="' + onEsiletostmine + '">' +
          (onEsiletostmine ? '✓ Esiletõstetud' : 'Esiletõstmine') +
        '</button>';
      el.querySelector('[data-toiming="vaikimisi"]').addEventListener('click', function () {
        vaikimisiPildiUrl = onVaikimisi ? null : andmed;
        joonistaPildid();
      });
      el.querySelector('[data-toiming="esiletostmine"]').addEventListener('click', function () {
        esiletostetudPildiUrl = onEsiletostmine ? null : andmed;
        joonistaPildid();
      });
      el.querySelector('[data-toiming="kustuta"]').addEventListener('click', function () {
        if (pildiFailid[idx] === vaikimisiPildiUrl) vaikimisiPildiUrl = null;
        if (pildiFailid[idx] === esiletostetudPildiUrl) esiletostetudPildiUrl = null;
        pildiFailid.splice(idx, 1);
        joonistaPildid();
      });
      kast.appendChild(el);
    });
  }
  function lisaPildid(failid) {
    Array.prototype.slice.call(failid || []).forEach(function (f) {
      if (!f || f.type.indexOf('image/') !== 0) return;
      var l = new FileReader();
      l.onload = function (e) { pildiFailid.push(e.target.result); joonistaPildid(); };
      l.readAsDataURL(f);
    });
  }
  var pildiSisend = document.getElementById('a-pilt-uus');
  var pildiLisaEelvaade = document.getElementById('a-pilt-lisa');
  pildiSisend.addEventListener('change', function () { lisaPildid(this.files); this.value = ''; });
  pildiLisaEelvaade.style.cursor = 'pointer';
  pildiLisaEelvaade.addEventListener('click', function () { pildiSisend.click(); });
  pildiLisaEelvaade.addEventListener('dragover', function (e) {
    e.preventDefault();
    pildiLisaEelvaade.classList.add('upload__preview--lohistamine');
  });
  pildiLisaEelvaade.addEventListener('dragleave', function () {
    pildiLisaEelvaade.classList.remove('upload__preview--lohistamine');
  });
  pildiLisaEelvaade.addEventListener('drop', function (e) {
    e.preventDefault();
    pildiLisaEelvaade.classList.remove('upload__preview--lohistamine');
    lisaPildid(e.dataTransfer.files);
  });

  /* --- esiletõstmine: nädala album / soovitus toggle-nupud --- */
  var esileMargid = vorm.querySelectorAll('.opt[data-esile]');
  for (var e = 0; e < esileMargid.length; e++) {
    esileMargid[e].addEventListener('click', function () {
      this.setAttribute('aria-pressed', this.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
      joonistaPildid();   /* uuenda kaanepildi linnukese silti */
    });
  }

  function tuhjendaVorm() {
    vorm.reset();
    loodEl.innerHTML = '';
    pildiFailid = [];
    vaikimisiPildiUrl = null;
    esiletostetudPildiUrl = null;
    muudetavId = null;
    joonistaPildid();
    for (var i = 0; i < zanriNupud.length; i++) zanriNupud[i].setAttribute('aria-pressed', 'false');
    for (var e = 0; e < esileMargid.length; e++) esileMargid[e].setAttribute('aria-pressed', 'false');
  }

  /* --- abifunktsioonid albumi lehe täitmiseks --- */
  function vaartus(nimi) {
    var el = vorm.querySelector('[name="' + nimi + '"]');
    return el ? el.value.trim() : '';
  }

  document.getElementById('a-salvesta').addEventListener('click', function () {
    var artist = vaartus('artist'), album = vaartus('album'), hind = vaartus('hind');
    if (!artist || !album || !hind) {
      teade.hidden = false;
      teade.textContent = 'Artist, album ja hind on kohustuslikud.';
      return;
    }

    var valitudZ = [];
    for (var z = 0; z < zanriNupud.length; z++) {
      if (zanriNupud[z].getAttribute('aria-pressed') === 'true') {
        valitudZ.push({ slug: zanriNupud[z].dataset.zanr, nimi: zanriNupud[z].textContent });
      }
    }
    var ette = vorm.querySelector('.opt[data-valik="ette"]');
    var onEtte = ette && ette.getAttribute('aria-pressed') === 'true';

    var read = loodEl.querySelectorAll('.trackrow');
    var lood = [];
    for (var k = 0; k < read.length; k++) {
      var loonimi = read[k].children[0].value.trim();
      if (loonimi) lood.push({ nimi: loonimi, kestus: read[k].children[1].value.trim() });
    }

    var kohad = [];
    for (var e = 0; e < esileMargid.length; e++) {
      if (esileMargid[e].getAttribute('aria-pressed') === 'true') kohad.push(esileMargid[e].dataset.esile);
    }

    var nupp = this;
    nupp.disabled = true;
    teade.hidden = false;
    teade.textContent = 'Salvestan…';

    /* Kaas koos vinüüliga (vana esiletõstmise väli) hallatakse eraldi — kui
       muudame olemasolevat albumit, ei tohi see väli siin kaduma minna. */
    var olemasolev = muudetavId
      ? (window.VH.albumid || []).filter(function (a) { return String(a.id) === String(muudetavId); })[0]
      : null;

    Promise.all(pildiFailid.map(function (f) { return window.VH.laePiltUles(f, 'pilt'); }))
      .then(function (touslikPildid) {
      /* Märgitud "vaikimisi" pilt tuleb läbi sama üleslaadimise mis kõik
         teised pildid — leia, mis see üles laetuna sai, ENNE ebaõnnestunud
         (null) tulemuste väljafiltreerimist, muidu nihkuks indeks. */
      var vaikimisiIdx = vaikimisiPildiUrl ? pildiFailid.indexOf(vaikimisiPildiUrl) : -1;
      var vaikimisiLopplik = vaikimisiIdx > -1 ? touslikPildid[vaikimisiIdx] : null;
      var esiletostetudIdx = esiletostetudPildiUrl ? pildiFailid.indexOf(esiletostetudPildiUrl) : -1;
      var esiletostetudLopplik = esiletostetudIdx > -1 ? touslikPildid[esiletostetudIdx] : null;
      var pildid = touslikPildid.filter(function (u) { return !!u; });
      /* Kaanepilt (tavalisel albumikaardil) on märgitud "vaikimisi" pilt,
         või kui midagi pole märgitud, siis lihtsalt esimene pilt. Nädala
         albumi / soovituse kaardile läheb märgitud "esiletõstetud" pilt. */
      var kaasPilt = vaikimisiLopplik || pildid[0] || null;
      var vinuulLopplik = esiletostetudLopplik || null;
      var nyyd = new Date().toISOString();
      var kirje = {
        artist: artist, album: album,
        hind: +hind,
        klubihind: vaartus('klubihind') ? +vaartus('klubihind') : null,
        soodushind: vaartus('soodushind') ? +vaartus('soodushind') : null,
        aasta: vaartus('aasta') ? +vaartus('aasta') : null,
        firma: vaartus('firma'),
        zanrid: valitudZ,
        eri: onEtte ? ['uus', 'ette'] : ['uus'],
        laoseis: vaartus('laoseis') ? +vaartus('laoseis') : null,
        kirjeldus: vaartus('kirjeldus'),
        kirjeldusEn: vaartus('kirjeldus_en'),
        lood: lood,
        pildid: pildid,
        kaas: kaasPilt,
        vinuulPilt: vinuulLopplik,
        esileInfo: vorm.querySelector('#a-esile-info').value.trim() || null,
        esileInfoEn: vorm.querySelector('#a-esile-info-en').value.trim() || null,
        nadalaKuupaev: kohad.indexOf('nadal') > -1 ? ((olemasolev && olemasolev.nadalaKuupaev) || nyyd) : null,
        soovituseKuupaev: kohad.indexOf('soovitus') > -1 ? ((olemasolev && olemasolev.soovituseKuupaev) || nyyd) : null
      };

      var toiming = muudetavId
        ? window.VH.uuendaAlbum(muudetavId, kirje)
        : window.VH.salvestaUusAlbum(kirje);

      return toiming.then(function (salvestatud) {
        nupp.disabled = false;
        if (!salvestatud) {
          teade.textContent = 'Salvestamine ebaõnnestus. Proovi uuesti.';
          return;
        }
        window.VH.taidaAlbum(salvestatud);
        if (window.VH.joonistaNadalaAlbum) window.VH.joonistaNadalaAlbum();
        if (window.VH.joonistaSoovitused) window.VH.joonistaSoovitused();
        if (window.VH.joonistaBaas) window.VH.joonistaBaas();
        tuhjendaVorm();
        location.hash = '#album';
      });
    }).catch(function (err) {
      console.error(err);
      nupp.disabled = false;
      teade.hidden = false;
      teade.textContent = 'Salvestamine ebaõnnestus. Proovi uuesti.';
    });
  });

  /* Andmebaasi nimekirjast "Muuda" laeb kirje sellesse vormi */
  window.VH = window.VH || {};
  window.VH.laadiVormi = function (a) {
    muudetavId = a.id;
    vorm.querySelector('[name="artist"]').value = a.artist || '';
    vorm.querySelector('[name="album"]').value = a.album || '';
    vorm.querySelector('[name="aasta"]').value = a.aasta || '';
    vorm.querySelector('[name="firma"]').value = a.firma || '';
    vorm.querySelector('[name="hind"]').value = a.hind || '';
    vorm.querySelector('[name="klubihind"]').value = a.klubihind || '';
    vorm.querySelector('[name="soodushind"]').value = a.soodushind || '';
    vorm.querySelector('[name="laoseis"]').value = a.laoseis || '';
    vorm.querySelector('[name="kirjeldus"]').value = a.kirjeldus || '';
    vorm.querySelector('[name="kirjeldus_en"]').value = a.kirjeldusEn || '';
    pildiFailid = (a.pildid && a.pildid.length) ? a.pildid.slice() : (a.kaas ? [a.kaas] : []);
    vaikimisiPildiUrl = a.kaas || null;
    esiletostetudPildiUrl = a.vinuulPilt || null;
    joonistaPildid();
    var slugid = (a.zanrid || []).map(function (z) { return z.slug; });
    for (var i = 0; i < zanriNupud.length; i++) {
      zanriNupud[i].setAttribute('aria-pressed',
        String(slugid.indexOf(zanriNupud[i].dataset.zanr) > -1));
    }
    vorm.querySelector('#a-esile-info').value = a.esileInfo || '';
    vorm.querySelector('#a-esile-info-en').value = a.esileInfoEn || '';
    for (var e = 0; e < esileMargid.length; e++) {
      var koht = esileMargid[e].dataset.esile;
      var margitud = koht === 'nadal' ? !!a.nadalaKuupaev : !!a.soovituseKuupaev;
      esileMargid[e].setAttribute('aria-pressed', String(margitud));
    }
    joonistaPildid();   /* uuenda kaanepildi linnukese silti laetud esiletõstmise järgi */
    loodEl.innerHTML = '';
    (a.lood || []).forEach(function (l) { lisaLugu(l.nimi, l.kestus); });
    if (!(a.lood || []).length) lisaLugu();
    teade.hidden = false;
    teade.textContent = 'Muudad kirjet: ' + a.artist + ' — ' + a.album + '. Salvestamine kirjutab selle üle.';
  };

  lisaLugu();
})();
;

/* Kogumike admin-vorm: kohandatud albumikogumike loomine ja haldus */
(function () {
  var vorm = document.getElementById('kg-vorm');
  if (!vorm) return;
  var teade = document.getElementById('kg-teade');
  var otsiSisend = document.getElementById('kg-otsi');
  var otsiTulemused = document.getElementById('kg-otsi-tulemused');
  var albumidKast = document.getElementById('kg-albumid');
  var uusNupp = document.getElementById('kg-uus');

  var valitudId = [];
  var muudetavId = null;

  function joonistaValitud() {
    albumidKast.innerHTML = '';
    valitudId.forEach(function (id, idx) {
      var alb = (window.VH.albumid || []).filter(function (a) { return String(a.id) === String(id); })[0];
      if (!alb) return;
      var rida = document.createElement('div');
      rida.className = 'kogumik-rida';
      rida.innerHTML =
        '<span class="kogumik-rida__nimi">' + alb.artist + ' — ' + alb.album + '</span>' +
        '<div class="kogumik-rida__nupud">' +
          '<button type="button" data-toiming="vasak" aria-label="Liiguta vasakule"' + (idx === 0 ? ' disabled' : '') + '>&lsaquo;</button>' +
          '<button type="button" data-toiming="parem" aria-label="Liiguta paremale"' + (idx === valitudId.length - 1 ? ' disabled' : '') + '>&rsaquo;</button>' +
          '<button type="button" data-toiming="kustuta" aria-label="Eemalda">&times;</button>' +
        '</div>';
      rida.querySelector('[data-toiming="vasak"]').addEventListener('click', function () {
        if (idx === 0) return;
        var t = valitudId[idx - 1]; valitudId[idx - 1] = valitudId[idx]; valitudId[idx] = t;
        joonistaValitud();
      });
      rida.querySelector('[data-toiming="parem"]').addEventListener('click', function () {
        if (idx === valitudId.length - 1) return;
        var t = valitudId[idx + 1]; valitudId[idx + 1] = valitudId[idx]; valitudId[idx] = t;
        joonistaValitud();
      });
      rida.querySelector('[data-toiming="kustuta"]').addEventListener('click', function () {
        valitudId.splice(idx, 1);
        joonistaValitud();
      });
      albumidKast.appendChild(rida);
    });
  }

  otsiSisend.addEventListener('input', function () {
    var q = this.value.trim().toLowerCase();
    if (!q) { otsiTulemused.hidden = true; otsiTulemused.innerHTML = ''; return; }
    var vasted = (window.VH.albumid || []).filter(function (a) {
      return valitudId.indexOf(a.id) === -1 &&
        ((a.artist || '').toLowerCase().indexOf(q) > -1 || (a.album || '').toLowerCase().indexOf(q) > -1);
    }).slice(0, 8);
    otsiTulemused.innerHTML = '';
    if (!vasted.length) { otsiTulemused.hidden = true; return; }
    vasted.forEach(function (a) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = a.artist + ' — ' + a.album + (a.aasta ? ' (' + a.aasta + ')' : '');
      btn.addEventListener('click', function () {
        valitudId.push(a.id);
        joonistaValitud();
        otsiSisend.value = '';
        otsiTulemused.hidden = true;
        otsiTulemused.innerHTML = '';
      });
      otsiTulemused.appendChild(btn);
    });
    otsiTulemused.hidden = false;
  });
  document.addEventListener('click', function (e) {
    if (e.target !== otsiSisend && !otsiTulemused.contains(e.target)) otsiTulemused.hidden = true;
  });

  function tuhjendaVorm() {
    vorm.querySelector('#kg-pealkiri').value = '';
    vorm.querySelector('#kg-silt').value = '';
    valitudId = [];
    muudetavId = null;
    joonistaValitud();
    uusNupp.hidden = true;
  }

  document.getElementById('kg-salvesta').addEventListener('click', function () {
    var pealkiri = vorm.querySelector('#kg-pealkiri').value.trim();
    if (!pealkiri) { teade.hidden = false; teade.textContent = 'Pealkiri on kohustuslik.'; return; }
    if (!valitudId.length) { teade.hidden = false; teade.textContent = 'Lisa vähemalt üks album.'; return; }

    var nupp = this;
    nupp.disabled = true;
    teade.hidden = false;
    teade.textContent = 'Salvestan…';

    var kirje = {
      pealkiri: pealkiri,
      silt: vorm.querySelector('#kg-silt').value.trim() || null,
      pealkiriEn: vorm.querySelector('#kg-pealkiri-en').value.trim() || null,
      siltEn: vorm.querySelector('#kg-silt-en').value.trim() || null,
      albumiId: valitudId
    };

    window.VH.salvestaKogumik(muudetavId, kirje).then(function (id) {
      nupp.disabled = false;
      if (!id) { teade.textContent = 'Salvestamine ebaõnnestus. Proovi uuesti.'; return; }
      teade.textContent = 'Kogumik "' + pealkiri + '" salvestatud.';
      tuhjendaVorm();
    }).catch(function (err) {
      console.error(err);
      nupp.disabled = false;
      teade.textContent = 'Salvestamine ebaõnnestus. Proovi uuesti.';
    });
  });

  uusNupp.addEventListener('click', tuhjendaVorm);

  window.VH = window.VH || {};
  window.VH.laadiKogumikuVormi = function (sektsioon) {
    muudetavId = sektsioon.id;
    vorm.querySelector('#kg-pealkiri').value = sektsioon.pealkiri || '';
    vorm.querySelector('#kg-silt').value = sektsioon.silt || '';
    vorm.querySelector('#kg-pealkiri-en').value = sektsioon.pealkiriEn || '';
    vorm.querySelector('#kg-silt-en').value = sektsioon.siltEn || '';
    valitudId = sektsioon.albumiId.slice();
    joonistaValitud();
    uusNupp.hidden = false;
    teade.hidden = false;
    teade.textContent = 'Muudad sektsiooni: ' + sektsioon.pealkiri + '. Salvestamine kirjutab selle üle.';
  };

  window.VH.joonistaKogumikudNimekiri = function () {
    var siht = document.getElementById('kg-nimekiri-sisu');
    if (!siht) return;
    var list = window.VH.kogumikud || [];
    if (!list.length) {
      siht.innerHTML = '<p class="dbempty">Kogumikke pole veel lisatud.</p>';
      return;
    }
    siht.innerHTML = '';
    list.forEach(function (sektsioon) {
      var rida = document.createElement('div');
      rida.className = 'kogumik-rida kogumik-rida--nimekiri';
      rida.innerHTML =
        '<span class="kogumik-rida__nimi">' + sektsioon.pealkiri +
          (sektsioon.silt ? ' <small>(' + sektsioon.silt + ')</small>' : '') +
          ' — ' + sektsioon.albumiId.length + ' albumit</span>' +
        '<div class="kogumik-rida__nupud">' +
          '<button type="button" data-teg="muuda">Muuda</button>' +
          '<button type="button" data-teg="kustuta">Kustuta</button>' +
        '</div>';
      rida.querySelector('[data-teg="muuda"]').addEventListener('click', function () {
        window.VH.laadiKogumikuVormi(sektsioon);
      });
      rida.querySelector('[data-teg="kustuta"]').addEventListener('click', function () {
        if (!confirm(VH.t('Kustuta sektsioon "' + sektsioon.pealkiri + '"?'))) return;
        window.VH.kustutaKogumik(sektsioon.id);
      });
      siht.appendChild(rida);
    });
  };

  if (window.VH.kogumikud && window.VH.kogumikud.length) window.VH.joonistaKogumikudNimekiri();
})();
;

/* Admini teated kustuvad ise viie sekundiga või siis, kui vaade vahetub */
(function () {
  var taimerid = [];
  function peida(el) {
    el.dataset.kadumas = 'true';
    setTimeout(function () { el.hidden = true; el.dataset.kadumas = 'false'; }, 400);
  }
  function jalgi(el) {
    new MutationObserver(function () {
      if (el.hidden || el.dataset.kadumas === 'true') return;
      taimerid.forEach(clearTimeout);
      taimerid = [setTimeout(function () { peida(el); }, 5000)];
    }).observe(el, { childList: true, characterData: true, subtree: true, attributes: true,
                     attributeFilter: ['hidden'] });
  }
  var teated = document.querySelectorAll('.adminteade');
  for (var i = 0; i < teated.length; i++) jalgi(teated[i]);

  window.addEventListener('hashchange', function () {
    for (var i = 0; i < teated.length; i++) { teated[i].hidden = true; teated[i].dataset.kadumas = 'false'; }
  });
})();
;

/* ==========================================================================
   Autentimine: Supabase Auth (e-post + parool). Uuendab "Minu konto" vaadet
   ja suunab #konto/#sisse vahel vastavalt sisselogimise olekule.
   ========================================================================== */
(function () {
  window.VH = window.VH || {};
  var VH = window.VH;

  function uuendaKontoVaadet(kasutaja) {
    var nimi = document.getElementById('konto-nimi');
    var meta = document.getElementById('konto-meta');
    if (kasutaja) {
      if (nimi) nimi.textContent = kasutaja.email;
      if (meta) meta.textContent = kasutaja.email + ' · Liige alates ' + new Date(kasutaja.created_at).getFullYear();
    } else {
      if (nimi) nimi.textContent = 'Kasutaja';
      if (meta) meta.textContent = '';
    }
  }

  var ADMIN_LEHED = ['#admin', '#admin-kogumikud', '#admin-baas', '#admin-kasutajad'];

  function peaAdminNupp() {
    var nupp = document.querySelector('.adminbtn[href="#admin"]');
    if (nupp) nupp.hidden = !VH.onAdmin;
  }

  function naitaVhkSilti() {
    var silt = document.getElementById('konto-vhk-silt');
    if (silt) silt.hidden = !VH.onKlubi;
  }

  function suunaVastavalt() {
    var hash = location.hash;
    if (hash === '#konto' && !VH.praeguKasutaja) { location.hash = '#sisse'; return; }
    if (hash === '#sisse' && VH.praeguKasutaja) { location.hash = '#konto'; return; }
    if (ADMIN_LEHED.indexOf(hash) > -1 && !VH.onAdmin) {
      location.hash = VH.praeguKasutaja ? '#konto' : '#sisse';
      return;
    }
    if (hash === '#admin-kasutajad' && VH.onAdmin && VH.taidaKasutajad) VH.taidaKasutajad();
  }

  /* --- laeb profiili (is_admin) pärast sisselogimist/väljalogimist --- */
  function laeProfiil(kasutaja) {
    if (!kasutaja) {
      VH.onAdmin = false;
      VH.onKlubi = false;
      peaAdminNupp();
      naitaVhkSilti();
      suunaVastavalt();
      return;
    }
    window.sb.from('profiles').select('is_admin, is_klubi_liige').eq('id', kasutaja.id).single()
      .then(function (vastus) {
        /* is_klubi_liige veerg ei pruugi veel olemas olla (vhk-liikmestaatus.sql
           jooksutamata) — sel juhul küsi vähemalt is_admin eraldi, et admin-nupp
           ei kaoks ära lihtsalt sellepärast, et uus veerg on lisamata. */
        if (vastus.error) {
          console.error('Profiili laadimine ebaõnnestus (is_klubi_liige veerg puudub?):', vastus.error);
          return window.sb.from('profiles').select('is_admin').eq('id', kasutaja.id).single()
            .then(function (vastus2) {
              VH.onAdmin = !!(vastus2.data && vastus2.data.is_admin);
              VH.onKlubi = false;
            });
        }
        VH.onAdmin = !!(vastus.data && vastus.data.is_admin);
        VH.onKlubi = !!(vastus.data && vastus.data.is_klubi_liige);
      })
      .then(function () {
        peaAdminNupp();
        naitaVhkSilti();
        suunaVastavalt();
        if (VH.taidaKasutajad) VH.taidaKasutajad();
        if (VH.joonistaKorv) VH.joonistaKorv();
      });
  }

  /* Taastamislingilt tulnud kasutaja suunatakse "Uus parool" vormi niipea,
     kui tal on sessioon — ükskõik, kas PASSWORD_RECOVERY sündmus jõudis
     kohale või mitte (see võib juhtuda enne, kui kuulaja on lisatud). */
  function suunaTaastamisele(session) {
    if (session && VH.taastamisLink) {
      VH.taastamisLink = false;
      location.hash = '#uus-parool';
    }
  }

  window.sb.auth.getSession().then(function (vastus) {
    VH.praeguKasutaja = vastus.data.session ? vastus.data.session.user : null;
    uuendaKontoVaadet(VH.praeguKasutaja);
    laeProfiil(VH.praeguKasutaja);
    suunaTaastamisele(vastus.data.session);
  });

  window.sb.auth.onAuthStateChange(function (event, session) {
    VH.praeguKasutaja = session ? session.user : null;
    uuendaKontoVaadet(VH.praeguKasutaja);
    laeProfiil(VH.praeguKasutaja);
    if (event === 'PASSWORD_RECOVERY') VH.taastamisLink = true;
    suunaTaastamisele(session);
  });

  window.addEventListener('hashchange', suunaVastavalt);

  /* --- Supabase'i veateadete eestindus (tunnetamatud jäävad muutmata) --- */
  var VEATEATED = {
    'Invalid login credentials': 'Vale e-post või parool.',
    'Email not confirmed': 'Kinnita enne e-posti aadress, et sisse logida.',
    'User already registered': 'Selle e-postiga konto on juba olemas.',
    'Password should be at least 6 characters': 'Parool peab olema vähemalt 6 märki.',
    'Auth session missing!': 'Taastamisleht avati otse, mitte e-kirja lingi kaudu. Küsi uus taastamislink.'
  };
  function tolgiVeateade(sonum) { return VEATEATED[sonum] || sonum; }

  /* --- sisselogimise / registreerumise vorm --- */
  var vorm = document.getElementById('sisse-vorm');
  if (vorm) {
    var email  = document.getElementById('s-email');
    var parool = document.getElementById('s-parool');
    var teade  = document.getElementById('sisse-teade');

    function naitaTeade(sonum, viga) {
      teade.hidden = false; teade.textContent = sonum;
      teade.classList.toggle('adminteade--viga', !!viga);
    }

    /* aegunud või juba kasutatud e-kirja link: näita põhjust, mitte tühja avalehte */
    if (VH.lingiViga) {
      var naitaLingiViga = function () {
        naitaTeade('E-kirja link on aegunud või juba kasutatud. Küsi uus link ja ava see kohe.', true);
      };
      if (location.hash === '#sisse') naitaLingiViga();
      else {
        /* vaatevahetus peidab kõik teated — näita teadet alles pärast seda */
        window.addEventListener('hashchange', function kord() {
          window.removeEventListener('hashchange', kord);
          setTimeout(naitaLingiViga, 0);
        });
        location.hash = '#sisse';
      }
    }

    document.getElementById('sisse-nupp').addEventListener('click', function () {
      if (!email.value.trim() || !parool.value) { naitaTeade('Sisesta e-post ja parool.', true); return; }
      naitaTeade('Login sisse…');
      window.sb.auth.signInWithPassword({ email: email.value.trim(), password: parool.value })
        .then(function (vastus) {
          if (vastus.error) { naitaTeade(tolgiVeateade(vastus.error.message), true); return; }
          location.hash = '#konto';
        });
    });

    document.getElementById('sisse-registreeru').addEventListener('click', function () {
      if (!email.value.trim() || !parool.value) { naitaTeade('Sisesta e-post ja parool.', true); return; }
      if (parool.value.length < 6) { naitaTeade('Parool peab olema vähemalt 6 märki.', true); return; }
      naitaTeade('Loon kontot…');
      window.sb.auth.signUp({ email: email.value.trim(), password: parool.value })
        .then(function (vastus) {
          if (vastus.error) { naitaTeade(tolgiVeateade(vastus.error.message), true); return; }
          if (vastus.data.session) location.hash = '#konto';
          else naitaTeade('Konto loodud. Kinnita oma e-posti aadress, et sisse logida.');
        });
    });

    document.getElementById('sisse-unustasin').addEventListener('click', function () {
      if (!email.value.trim()) { naitaTeade('Sisesta enne e-posti aadress, kuhu taastamislink saata.', true); return; }
      naitaTeade('Saadan taastamislinki…');
      /* Ilma #-osata aadress, et see vastaks Supabase'i lubatud Redirect
         URL-idele; "Uus parool" vormi suunab VH.taastamisLink. */
      window.sb.auth.resetPasswordForEmail(email.value.trim(), {
        redirectTo: location.origin + '/'
      }).then(function (vastus) {
        if (vastus.error) { naitaTeade(tolgiVeateade(vastus.error.message), true); return; }
        naitaTeade('Kontrolli oma e-posti — saatsime lingi parooli taastamiseks.');
      });
    });
  }

  /* --- uue parooli vorm (jõutakse taastamislingi kaudu) --- */
  var upVorm = document.getElementById('uus-parool-vorm');
  if (upVorm) {
    var upTeade = document.getElementById('uus-parool-teade');
    function naitaUpTeade(sonum, viga) {
      upTeade.hidden = false; upTeade.textContent = sonum;
      upTeade.classList.toggle('adminteade--viga', !!viga);
    }
    document.getElementById('uus-parool-nupp').addEventListener('click', function () {
      var p1 = document.getElementById('up-parool').value;
      var p2 = document.getElementById('up-parool2').value;
      if (p1.length < 6) { naitaUpTeade('Parool peab olema vähemalt 6 märki.', true); return; }
      if (p1 !== p2) { naitaUpTeade('Paroolid ei kattu.', true); return; }
      naitaUpTeade('Salvestan…');
      window.sb.auth.updateUser({ password: p1 }).then(function (vastus) {
        if (vastus.error) { naitaUpTeade(tolgiVeateade(vastus.error.message), true); return; }
        naitaUpTeade('Parool vahetatud! Suunan konto juurde…');
        setTimeout(function () { location.hash = '#konto'; }, 1200);
      });
    });
  }

  /* --- väljalogimine --- */
  var valjaNupp = document.getElementById('konto-logi-valja');
  if (valjaNupp) {
    var logiValja = function () {
      window.sb.auth.signOut().then(function () { location.hash = '#avaleht'; });
    };
    valjaNupp.addEventListener('click', logiValja);
    valjaNupp.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); logiValja(); }
    });
  }

  /* --- admin: kasutajate nimekiri, admin-õiguste andmine/võtmine --- */
  VH.taidaKasutajad = function () {
    var siht = document.getElementById('kasutajate-nimekiri');
    if (!siht || !VH.onAdmin) return;
    window.sb.from('profiles').select('*').order('created_at', { ascending: false })
      .then(function (vastus) {
        if (vastus.error) { siht.innerHTML = '<p class="dbempty">Kasutajate laadimine ebaõnnestus.</p>'; return; }
        if (!vastus.data.length) { siht.innerHTML = '<p class="dbempty">Ühtegi kasutajat pole veel.</p>'; return; }
        siht.innerHTML = '';
        vastus.data.forEach(function (p) {
          var rida = document.createElement('div');
          rida.className = 'dbrow';
          rida.innerHTML =
            '<span class="dbrow__art"><svg viewBox="0 0 36 36" aria-hidden="true" fill="#B8A48E">' +
              '<path d="M13.7625 16.2375C12.5875 15.0625 12 13.65 12 12C12 10.35 12.5875 8.9375 13.7625 7.7625C14.9375 6.5875 16.35 6 18 6C19.65 6 21.0625 6.5875 22.2375 7.7625C23.4125 8.9375 24 10.35 24 12C24 13.65 23.4125 15.0625 22.2375 16.2375C21.0625 17.4125 19.65 18 18 18C16.35 18 14.9375 17.4125 13.7625 16.2375ZM6 30V25.8C6 24.95 6.21875 24.1687 6.65625 23.4562C7.09375 22.7437 7.675 22.2 8.4 21.825C9.95 21.05 11.525 20.4687 13.125 20.0812C14.725 19.6937 16.35 19.5 18 19.5C19.65 19.5 21.275 19.6937 22.875 20.0812C24.475 20.4687 26.05 21.05 27.6 21.825C28.325 22.2 28.9062 22.7437 29.3437 23.4562C29.7812 24.1687 30 24.95 30 25.8V30H6ZM9 27H27V25.8C27 25.525 26.9312 25.275 26.7937 25.05C26.6562 24.825 26.475 24.65 26.25 24.525C24.9 23.85 23.5375 23.3438 22.1625 23.0063C20.7875 22.6687 19.4 22.5 18 22.5C16.6 22.5 15.2125 22.6687 13.8375 23.0063C12.4625 23.3438 11.1 23.85 9.75 24.525C9.525 24.65 9.34375 24.825 9.20625 25.05C9.06875 25.275 9 25.525 9 25.8V27ZM20.1187 14.1187C20.7062 13.5312 21 12.825 21 12C21 11.175 20.7062 10.4688 20.1187 9.88125C19.5312 9.29375 18.825 9 18 9C17.175 9 16.4687 9.29375 15.8812 9.88125C15.2937 10.4688 15 11.175 15 12C15 12.825 15.2937 13.5312 15.8812 14.1187C16.4687 14.7062 17.175 15 18 15C18.825 15 19.5312 14.7062 20.1187 14.1187Z"/>' +
            '</svg></span>' +
            '<button class="dbrow__info" type="button" style="cursor:default"><p class="dbrow__artist"></p><p class="dbrow__meta"></p></button>' +
            '<span class="dbrow__esile"></span>' +
            '<span class="dbrow__nupud">' +
              '<button type="button" class="dbrow__nupp-vaheta" data-teg="vaheta-klubi"></button>' +
              '<button type="button" class="dbrow__nupp-vaheta" data-teg="vaheta"></button>' +
              '<button type="button" data-teg="kustuta">Kustuta</button>' +
            '</span>';
          rida.querySelector('.dbrow__artist').textContent = p.email;
          rida.querySelector('.dbrow__meta').textContent = 'Liitus ' + new Date(p.created_at).toLocaleDateString(VH.keel === 'en' ? 'en-GB' : 'et-EE');

          if (p.is_admin) {
            var silt = document.createElement('span');
            silt.className = 'dbrow__silt';
            var span = document.createElement('span'); span.textContent = 'Admin';
            silt.appendChild(span);
            rida.querySelector('.dbrow__esile').appendChild(silt);
          }
          if (p.is_klubi_liige) {
            var klubiSilt = document.createElement('span');
            klubiSilt.className = 'dbrow__silt';
            var klubiSpan = document.createElement('span'); klubiSpan.textContent = 'VHK liige';
            klubiSilt.appendChild(klubiSpan);
            rida.querySelector('.dbrow__esile').appendChild(klubiSilt);
          }

          var klubiNupp = rida.querySelector('[data-teg="vaheta-klubi"]');
          klubiNupp.textContent = p.is_klubi_liige ? 'Võta klubistaatus ära' : 'Tee klubiliikmeks';
          klubiNupp.addEventListener('click', function () {
            var uusKlubiStaatus = !p.is_klubi_liige;
            window.sb.from('profiles').update({ is_klubi_liige: uusKlubiStaatus }).eq('id', p.id).select()
              .then(function (vastus2) {
                if (vastus2.error) { alert(VH.t('Ei õnnestunud: ' + vastus2.error.message)); return; }
                if (!vastus2.data || !vastus2.data.length) {
                  alert(VH.t('Muutmine ebaõnnestus — puuduvad õigused. Kontrolli, et vhk-liikmestaatus.sql on Supabase\'is jooksutatud.'));
                  return;
                }
                p.is_klubi_liige = uusKlubiStaatus;
                VH.taidaKasutajad();
                if (VH.praeguKasutaja && String(p.id) === String(VH.praeguKasutaja.id)) laeProfiil(VH.praeguKasutaja);
              });
          });

          var nupp = rida.querySelector('[data-teg="vaheta"]');
          nupp.textContent = p.is_admin ? 'Võta õigused ära' : 'Tee adminiks';
          nupp.addEventListener('click', function () {
            var uusStaatus = !p.is_admin;
            if (!uusStaatus && VH.praeguKasutaja && String(p.id) === String(VH.praeguKasutaja.id)) {
              if (!confirm(VH.t('Kas võtad kindlasti iseendalt admin-õigused ära?'))) return;
            }
            window.sb.from('profiles').update({ is_admin: uusStaatus }).eq('id', p.id).select()
              .then(function (vastus2) {
                if (vastus2.error) { alert(VH.t('Ei õnnestunud: ' + vastus2.error.message)); return; }
                /* RLS blokeerib vaikimisi vigadeta — kui ridu ei muutunud,
                   pole õigusi, mitte "kõik läks hästi" */
                if (!vastus2.data || !vastus2.data.length) {
                  alert(VH.t('Muutmine ebaõnnestus — puuduvad õigused. Kontrolli, et turvasusteem.sql on Supabase\'is jooksutatud.'));
                  return;
                }
                p.is_admin = uusStaatus;
                VH.taidaKasutajad();
                if (VH.praeguKasutaja && String(p.id) === String(VH.praeguKasutaja.id)) laeProfiil(VH.praeguKasutaja);
              });
          });

          rida.querySelector('[data-teg="kustuta"]').addEventListener('click', function () {
            if (VH.praeguKasutaja && String(p.id) === String(VH.praeguKasutaja.id)) {
              alert(VH.t('Iseenda kasutajat ei saa kustutada.'));
              return;
            }
            if (!confirm(VH.t('Kustuta kasutaja ' + p.email + '? Konto ise jääb Supabase Authis alles, aga profiil ja admin-õigused kaovad.'))) return;
            window.sb.from('profiles').delete().eq('id', p.id).select()
              .then(function (vastus2) {
                if (vastus2.error) { alert(VH.t('Ei õnnestunud: ' + vastus2.error.message)); return; }
                /* RLS blokeerib vaikimisi vigadeta — kui ridu ei kustunud,
                   pole õigusi, mitte "kõik läks hästi" */
                if (!vastus2.data || !vastus2.data.length) {
                  alert(VH.t('Kustutamine ebaõnnestus — puuduvad õigused. Kontrolli, et kasutajate-kustutamine.sql on Supabase\'is jooksutatud.'));
                  return;
                }
                VH.taidaKasutajad();
              });
          });

          siht.appendChild(rida);
        });
      });
  };
})();
;

/* Keele vahetamisel joonistatakse uuesti need osad, mille tekst tuleb
   andmebaasist (kirjeldused, esiletõstmise tekst, kogumike pealkirjad) —
   lehe enda tekstid vahetab js/i18n.js. */
(function () {
  window.addEventListener('vh-keel', function () {
    var VH = window.VH || {};
    if (!VH.albumid || !VH.albumid.length) return;
    if (VH.joonistaNadalaAlbum) VH.joonistaNadalaAlbum();
    if (VH.joonistaSoovitused) VH.joonistaSoovitused();
    if (VH.joonistaKogumikud) VH.joonistaKogumikud();
    if (VH.praeguAlbum && VH.taidaAlbum) VH.taidaAlbum(VH.praeguAlbum);
    if (VH.joonistaKorv) VH.joonistaKorv();   /* hinnad: koma ↔ punkt */
  });
})();
