/* ============================================================
   OCEAN EYES UG — main.js
   1. Mobiles Menü
   2. Vergangene Termine automatisch ausgrauen
   3. Ticketfenster mit echtem rausgegangen-Shop
   4. Galerie-Großansicht
   5. Newsletter
   6. Einblenden beim Scrollen · Jahreszahl
   ============================================================ */

(function () {
  "use strict";

  /* ---------- 1. Mobiles Menü ---------- */

  var toggle = document.querySelector(".nav-toggle");
  var nav = document.querySelector(".site-nav");

  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.getAttribute("data-open") === "true";
      nav.setAttribute("data-open", String(!open));
      toggle.setAttribute("aria-expanded", String(!open));
      toggle.textContent = !open ? "Schließen" : "Menü";
    });
    nav.addEventListener("click", function (e) {
      if (e.target.tagName === "A" && window.innerWidth <= 880) {
        nav.setAttribute("data-open", "false");
        toggle.setAttribute("aria-expanded", "false");
        toggle.textContent = "Menü";
      }
    });
  }

  /* ---------- 2. Vergangene Termine ----------
     Jede .event mit data-ends="YYYY-MM-DDTHH:MM" wird nach Ablauf
     automatisch grau, verliert den Ticketknopf und rutscht ans Ende.
     Nach einer Party muss also nichts von Hand umgestellt werden. */

  var jetzt = new Date();

  document.querySelectorAll(".event[data-ends]").forEach(function (karte) {
    var ende = new Date(karte.getAttribute("data-ends"));
    if (isNaN(ende) || ende >= jetzt) return;

    karte.classList.add("event--past");

    var knopf = karte.querySelector("[data-tickets]");
    if (knopf) {
      var hinweis = document.createElement("span");
      hinweis.className = "tag-past";
      hinweis.textContent = "Hat stattgefunden";
      knopf.replaceWith(hinweis);
    }
    var preis = karte.querySelector(".event__price");
    if (preis) preis.remove();

    // Abgelaufene Termine wandern in den Bereich "Vergangene Events"
    var archiv = document.querySelector("[data-vergangen]");
    if (archiv && karte.parentElement !== archiv) archiv.insertBefore(karte, archiv.firstChild);
    else if (karte.parentElement) karte.parentElement.appendChild(karte);
  });

  /* ---------- 3. Ticketfenster ----------
     Der rausgegangen-Ticketshop wird als offizielles Widget geladen,
     aber erst beim Klick. Vorher geht keine Anfrage und kein Cookie
     an rausgegangen — deshalb braucht es dafür kein Einwilligungs-
     banner. Beim Schließen wird das Widget wieder entfernt. */

  var fenster = document.getElementById("tickets");

  if (fenster) {
    var koerper = document.getElementById("tickets-body");
    var titel = document.getElementById("tickets-title");
    var meta = fenster.querySelector("[data-tickets-meta]");
    var fallback = document.getElementById("tickets-fallback");

    // Ein Zuhörer für das ganze Dokument statt einer pro Knopf: so
    // funktioniert auch der Knopf im Countdown, der erst später
    // seine Daten bekommt.
    document.addEventListener("click", function (e) {
      var knopf = e.target.closest ? e.target.closest("[data-tickets]") : null;
      if (knopf && knopf.getAttribute("data-tickets")) {
        var slug = knopf.getAttribute("data-tickets");
        var shop = "https://t.rausgegangen.de/tickets/" + slug;

        titel.textContent = knopf.getAttribute("data-event") || "Tickets";
        meta.textContent = knopf.getAttribute("data-meta") || "";
        fallback.href = shop;

        koerper.innerHTML = '<p class="tickets__loading">Ticketshop lädt …</p>';

        var s = document.createElement("script");
        s.src = shop + "/external-loader.js";
        s.id = "purchase-widget-loader";
        s.setAttribute("data-layout", "fullwidth");
        s.onerror = function () {
          koerper.innerHTML =
            '<p class="tickets__loading">Der Ticketshop lässt sich hier gerade nicht laden. ' +
            'Bitte <a href="' + shop + '" target="_blank" rel="noopener">im neuen Tab öffnen</a>.</p>';
        };
        koerper.appendChild(s);

        if (typeof fenster.showModal === "function") fenster.showModal();
        else window.open(shop, "_blank", "noopener");
      }
    });

    fenster.querySelector(".tickets__close").addEventListener("click", function () {
      fenster.close();
    });
    fenster.addEventListener("click", function (e) {
      if (e.target === fenster) fenster.close();
    });
    fenster.addEventListener("close", function () {
      koerper.innerHTML = "";
    });
  }

  /* ---------- 4. Galerie-Großansicht ----------
     Gezeigt wird immer data-full, also das ungeschnittene Bild.
     Hoch- wie Querformat stehen dabei mittig und vollständig. */

  var lb = document.getElementById("lightbox");

  if (lb) {
    var lbImg = lb.querySelector("img");
    var thumbs = Array.prototype.slice.call(document.querySelectorAll(".gallery button"));
    var i = 0;

    function zeige(n) {
      i = (n + thumbs.length) % thumbs.length;
      var img = thumbs[i].querySelector("img");
      lbImg.src = img.getAttribute("data-full") || img.src;
      lbImg.alt = img.alt;
    }

    thumbs.forEach(function (btn, n) {
      btn.addEventListener("click", function () {
        zeige(n);
        if (typeof lb.showModal === "function") lb.showModal();
      });
    });

    lb.querySelectorAll("[data-close]").forEach(function (b) {
      b.addEventListener("click", function () { lb.close(); });
    });
    var prev = lb.querySelector("[data-prev]");
    var next = lb.querySelector("[data-next]");
    if (prev) prev.addEventListener("click", function (e) { e.stopPropagation(); zeige(i - 1); });
    if (next) next.addEventListener("click", function (e) { e.stopPropagation(); zeige(i + 1); });

    lb.addEventListener("click", function (e) {
      if (e.target === lb) lb.close();
    });
    document.addEventListener("keydown", function (e) {
      if (!lb.open) return;
      if (e.key === "ArrowRight") zeige(i + 1);
      if (e.key === "ArrowLeft") zeige(i - 1);
    });

    // Wischen auf dem Handy
    var x0 = null;
    lb.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener("touchend", function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 40) zeige(i + (dx < 0 ? 1 : -1));
      x0 = null;
    });
  }

  /* ---------- 4b. Anfrageformular ----------
     Zeitstempel und Herkunft fürs Spamfilter und die Auswertung,
     plus der Hinweis, wenn anfrage.php mit ?fehler=1 zurückkommt. */

  var zeit = document.getElementById("form-zeit");
  if (zeit) zeit.value = Math.floor(Date.now() / 1000);

  var quelle = document.getElementById("form-quelle");
  if (quelle) {
    var q = new URLSearchParams(location.search);
    var teile = ["utm_source", "utm_medium", "utm_campaign", "gclid"]
      .filter(function (k) { return q.get(k); })
      .map(function (k) { return k + "=" + q.get(k); });
    try {
      if (document.referrer) teile.push("ref=" + new URL(document.referrer).hostname);
    } catch (e) {}
    quelle.value = teile.join("; ").slice(0, 300);
  }

  var hinweis = document.getElementById("form-fehler");
  if (hinweis && new URLSearchParams(location.search).get("fehler")) {
    hinweis.hidden = false;
    hinweis.scrollIntoView({ block: "center" });
  }

  // Artist aus ?artist=… vorauswählen (von den Artist-Seiten aus verlinkt)
  var artistFeld = document.getElementById("artist");
  if (artistFeld) {
    var wunsch = new URLSearchParams(location.search).get("artist");
    if (wunsch) {
      Array.prototype.forEach.call(artistFeld.options, function (o) {
        if (o.text.toLowerCase().indexOf(wunsch.toLowerCase()) === 0) artistFeld.value = o.value;
      });
    }
  }

  /* ---------- 5. Newsletter ----------
     Die Anmeldung läuft komplett bei Mailchimp, deshalb braucht es hier
     keinen Code. Falls später doch ein Formular direkt auf der Seite
     stehen soll (Mailchimp "Embedded form"), gehört die Behandlung des
     Absendens an diese Stelle. */

  /* ---------- 1b. Hero-Slideshow ----------
     Die Bilder wechseln alle sechs Sekunden. Unten links lässt sich
     direkt eines auswählen. Bei nur einem Bild passiert nichts, und
     wer "Bewegung reduzieren" eingestellt hat, sieht nur das erste. */

  var hero = document.querySelector("[data-hero]");

  if (hero) {
    var folien = Array.prototype.slice.call(hero.querySelectorAll("img"));
    var ruhig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (folien.length > 1 && !ruhig) {
      var punkte = document.createElement("div");
      punkte.className = "hero__punkte";
      punkte.setAttribute("aria-label", "Bild auswählen");

      var k = 0, lauf = null;

      var zeigeFolie = function (n) {
        k = (n + folien.length) % folien.length;
        folien.forEach(function (b, i) { b.classList.toggle("is-on", i === k); });
        Array.prototype.forEach.call(punkte.children, function (p, i) {
          p.setAttribute("aria-current", String(i === k));
        });
      };

      folien.forEach(function (_, i) {
        var p = document.createElement("button");
        p.type = "button";
        p.className = "hero__punkt";
        p.setAttribute("aria-label", "Bild " + (i + 1));
        p.setAttribute("aria-current", String(i === 0));
        p.addEventListener("click", function () {
          zeigeFolie(i);
          clearInterval(lauf);
          lauf = setInterval(function () { zeigeFolie(k + 1); }, 6000);
        });
        punkte.appendChild(p);
      });

      hero.parentElement.appendChild(punkte);
      lauf = setInterval(function () { zeigeFolie(k + 1); }, 6000);

      // Im Hintergrundtab nicht weiterlaufen lassen
      document.addEventListener("visibilitychange", function () {
        if (document.hidden) clearInterval(lauf);
        else lauf = setInterval(function () { zeigeFolie(k + 1); }, 6000);
      });
    } else {
      folien.forEach(function (b, i) { if (i === 0) b.classList.add("is-on"); });
    }
  }

  /* ---------- 5a. Countdown zur nächsten Party ----------
     Die Daten kommen aus den Terminkarten weiter unten auf derselben
     Seite — es muss also nichts doppelt gepflegt werden. Gesucht wird
     die Karte mit dem nächsten noch nicht abgelaufenen data-ends.
     Gibt es keine, bleibt der Balken ausgeblendet. */

  var cd = document.getElementById("countdown");

  if (cd) {
    var naechste = null;

    document.querySelectorAll(".event[data-ends]").forEach(function (karte) {
      var ende = new Date(karte.getAttribute("data-ends"));
      if (isNaN(ende) || ende < jetzt) return;
      if (!naechste || ende < naechste.ende) naechste = { karte: karte, ende: ende };
    });

    if (naechste) {
      var karte = naechste.karte;
      var knopf = karte.querySelector("[data-tickets]");
      var datum = karte.querySelector(".event__date");
      var edition = karte.querySelector(".event__edition");

      // Nach "Nächste Party:" steht der Name der Ausgabe
      cd.querySelector("[data-cd-titel]").textContent =
        edition ? edition.textContent : (datum ? datum.firstChild.textContent.trim() : "Bodies & Baddies");
      cd.querySelector("[data-cd-meta]").textContent =
        (datum ? datum.firstChild.textContent.trim() : "") +
        (karte.querySelector(".event__meta") ? " · " + karte.querySelector(".event__meta").textContent : "");

      var cdKnopf = cd.querySelector("[data-cd-ticket]");
      if (knopf && knopf.hasAttribute("data-tickets")) {
        ["data-tickets", "data-event", "data-meta"].forEach(function (attr) {
          cdKnopf.setAttribute(attr, knopf.getAttribute(attr) || "");
        });
      } else {
        cdKnopf.remove();
      }

      // Einlasszeit als Startpunkt, nicht das Ende der Party
      var meta = karte.querySelector(".event__meta");
      var ziel = new Date(naechste.ende);
      var std = meta && meta.textContent.match(/Einlass\s+(\d{1,2})\s*Uhr/);
      var tag = (karte.getAttribute("data-ends") || "").slice(0, 10);
      if (std && tag) {
        // Einlass ist am Vortag des angegebenen Endes (Party geht über Mitternacht)
        var d = new Date(tag + "T00:00:00");
        d.setDate(d.getDate() - 1);
        d.setHours(parseInt(std[1], 10), 0, 0, 0);
        if (d > jetzt) ziel = d;
      }

      var felder = {
        t: cd.querySelector("[data-cd-t]"), h: cd.querySelector("[data-cd-h]"),
        m: cd.querySelector("[data-cd-m]"), s: cd.querySelector("[data-cd-s]")
      };
      var p2 = function (n) { return String(n).padStart(2, "0"); };

      var ticken = function () {
        var rest = ziel - new Date();
        if (rest <= 0) { cd.hidden = true; clearInterval(takt); return; }
        var sek = Math.floor(rest / 1000);
        felder.t.textContent = Math.floor(sek / 86400);
        felder.h.textContent = p2(Math.floor(sek / 3600) % 24);
        felder.m.textContent = p2(Math.floor(sek / 60) % 60);
        felder.s.textContent = p2(sek % 60);
      };

      ticken();
      var takt = setInterval(ticken, 1000);
      cd.hidden = false;
    }
  }

  /* ---------- 5b. Artists: Figur tritt aus dem Rahmen ----------
     Am Rechner passiert das beim Zeigen (CSS). Auf dem Handy gibt es
     kein Zeigen, deshalb tritt die Karte heraus, sobald sie mittig
     im Bild steht. */

  var touch = window.matchMedia("(hover: none)").matches;

  if (touch && "IntersectionObserver" in window) {
    document.querySelectorAll(".artist").forEach(function (karte) {
      new IntersectionObserver(function (e) {
        karte.classList.toggle("is-pop", e[0].isIntersecting);
      }, { rootMargin: "-35% 0px -35% 0px" }).observe(karte);
    });
  }

  /* ---------- 5c. Artist-Seite: Bilderwechsler ----------
     Das Profilbild ist zugleich die Galerie. Mit Pfeilen, Punkten,
     Tastatur und Wischen. Bei nur einem Bild passiert nichts. */

  document.querySelectorAll("[data-shots]").forEach(function (box) {
    var bilder = Array.prototype.slice.call(box.querySelectorAll(".shots__frame img"));
    if (bilder.length < 2) return;

    var punkte = box.querySelector("[data-shot-dots]");
    var n = 0;

    function zeige(i) {
      n = (i + bilder.length) % bilder.length;
      bilder.forEach(function (b, k) { b.classList.toggle("is-on", k === n); });
      if (punkte) {
        Array.prototype.forEach.call(punkte.children, function (p, k) {
          p.setAttribute("aria-current", String(k === n));
        });
      }
    }

    if (punkte) {
      bilder.forEach(function (_, k) {
        var p = document.createElement("button");
        p.type = "button";
        p.className = "shots__dot";
        p.setAttribute("aria-label", "Bild " + (k + 1));
        p.setAttribute("aria-current", String(k === 0));
        p.addEventListener("click", function () { zeige(k); });
        punkte.appendChild(p);
      });
    }

    var vor = box.querySelector("[data-shot-prev]");
    var zurueck = box.querySelector("[data-shot-next]");
    if (vor) vor.addEventListener("click", function () { zeige(n - 1); });
    if (zurueck) zurueck.addEventListener("click", function () { zeige(n + 1); });

    box.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") zeige(n - 1);
      if (e.key === "ArrowRight") zeige(n + 1);
    });

    var x0 = null;
    box.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    box.addEventListener("touchend", function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 40) zeige(n + (dx < 0 ? 1 : -1));
      x0 = null;
    });
  });

  /* ---------- 6. Einblenden beim Scrollen · Jahreszahl ---------- */

  var reveals = document.querySelectorAll(".reveal");

  if (reveals.length && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (eintraege) {
      eintraege.forEach(function (eintrag) {
        if (eintrag.isIntersecting) {
          eintrag.target.classList.add("is-in");
          io.unobserve(eintrag.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.06 });

    reveals.forEach(function (el) {
      // Geschwister im selben Raster kommen nacheinander (Apple-Staffel)
      var geschw = Array.prototype.filter.call(el.parentElement ? el.parentElement.children : [], function (k) {
        return k.classList.contains("reveal");
      });
      var i = geschw.indexOf(el);
      if (i > 0) el.style.setProperty("--d", Math.min(i, 5) * 90 + "ms");
      io.observe(el);
    });
  } else {
    reveals.forEach(function (el) { el.classList.add("is-in"); });
  }


  /* ---------- 7. Bewegung im Apple-Stil ----------
     Hero reagiert aufs Scrollen, Statement-Wörter leuchten auf,
     Zahlen zählen hoch. Bei "Bewegung reduzieren" passiert nichts. */
  var ruhig = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hero = document.querySelector(".hero");
  var satz = document.querySelector("[data-statement]");

  if (satz) {
    var markiert = (satz.getAttribute("data-farbe") || "").split("|");
    var woerter = satz.textContent.trim().split(/\s+/);
    satz.innerHTML = woerter.map(function (w) {
      var rein = w.replace(/[.,!]/g, "");
      var k = markiert.indexOf(rein) >= 0 ? (markiert.indexOf(rein) % 2 ? " tuerkis" : " pink") : "";
      return '<span class="w' + k + '">' + w + "</span>";
    }).join(" ");
  }
  var spans = satz ? satz.querySelectorAll(".w") : [];

  function rahmen() {
    var vh = window.innerHeight;
    if (hero) {
      var p = Math.min(Math.max(window.scrollY / (hero.offsetHeight || 1), 0), 1);
      hero.style.setProperty("--hero-p", p.toFixed(3));
    }
    if (spans.length) {
      var r = satz.getBoundingClientRect();
      // Start, wenn der Satz unten reinkommt; fertig, wenn er in der Mitte steht
      var f = (vh * 0.85 - r.top) / (r.height + vh * 0.35);
      var n = Math.round(Math.min(Math.max(f, 0), 1) * spans.length);
      for (var i = 0; i < spans.length; i++) spans[i].classList.toggle("an", i < n);
    }
  }

  if (!ruhig && (hero || spans.length)) {
    var wartet = false;
    window.addEventListener("scroll", function () {
      if (wartet) return;
      wartet = true;
      requestAnimationFrame(function () { rahmen(); wartet = false; });
    }, { passive: true });
    window.addEventListener("resize", rahmen);
    rahmen();
  } else {
    for (var j = 0; j < spans.length; j++) spans[j].classList.add("an");
  }

  // Zahlen zählen hoch, sobald sie sichtbar werden
  var zahlen = document.querySelectorAll("[data-zahl]");
  if (zahlen.length && "IntersectionObserver" in window && !ruhig) {
    var zio = new IntersectionObserver(function (eintraege) {
      eintraege.forEach(function (e) {
        if (!e.isIntersecting) return;
        zio.unobserve(e.target);
        var ziel = parseInt(e.target.getAttribute("data-zahl"), 10);
        var nach = e.target.getAttribute("data-nach") || "";
        var t0 = null;
        function schritt(t) {
          if (!t0) t0 = t;
          var q = Math.min((t - t0) / 1400, 1);
          var weich = 1 - Math.pow(1 - q, 4);
          e.target.textContent = Math.round(ziel * weich).toLocaleString("de-DE") + nach;
          if (q < 1) requestAnimationFrame(schritt);
        }
        requestAnimationFrame(schritt);
      });
    }, { threshold: 0.6 });
    zahlen.forEach(function (z) { zio.observe(z); });
  }

  var jahr = document.getElementById("jahr");
  if (jahr) jahr.textContent = new Date().getFullYear();
})();
