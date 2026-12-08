/* Shared site script: opening hours, navigation, reveal, booking slots, forms.
   Business data lives in assets/js/site-data.js (window.SITE), written by build.py from site.json. */
(function () {
  "use strict";
  const S = window.SITE || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const toMin = (t) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
  const fmt = (m) => {
    m = ((m % 1440) + 1440) % 1440;
    const h = Math.floor(m / 60), mm = m % 60, ap = h >= 12 ? "pm" : "am", h12 = h % 12 || 12;
    return mm ? `${h12}.${String(mm).padStart(2, "0")}${ap}` : `${h12}${ap}`;
  };
  const hoursFor = (d) => { const h = (S.hours || {})[d]; return h ? { open: toMin(h[0]), close: toMin(h[1]) } : null; };

  /* London time, whatever the visitor's clock says */
  function londonNow() {
    const p = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date());
    const g = (t) => Number(p.find((x) => x.type === t).value);
    const date = new Date(Date.UTC(g("year"), g("month") - 1, g("day")));
    return { date, day: date.getUTCDay(), mins: (g("hour") % 24) * 60 + g("minute") };
  }

  function getStatus() {
    const now = londonNow(), today = hoursFor(now.day);
    if (today && now.mins >= today.open && now.mins < today.close) {
      return { open: true, closesAt: today.close, minsLeft: today.close - now.mins };
    }
    for (let i = 0; i < 8; i++) {
      const d = (now.day + i) % 7, h = hoursFor(d);
      if (!h) continue;
      if (i === 0 && now.mins >= h.open) continue;
      return { open: false, opensAt: h.open, when: i === 0 ? "today" : i === 1 ? "tomorrow" : `on ${DAYS[d]}` };
    }
    return { open: false };
  }

  function renderStatus() {
    const st = getStatus();
    const soon = st.open && st.minsLeft <= 30;
    $$("[data-status]").forEach((el) => {
      el.classList.toggle("is-open", st.open && !soon);
      el.classList.toggle("is-soon", soon);
      el.classList.toggle("is-closed", !st.open);
      const label = $(".status-label", el), detail = $(".status-detail", el);
      if (label) label.textContent = st.open ? (soon ? "Closing soon" : "Open now") : "Closed";
      if (detail) detail.textContent = st.open ? `until ${fmt(st.closesAt)}` : st.opensAt != null ? `opens ${st.when} at ${fmt(st.opensAt)}` : "";
    });
    $$("[data-live-label]").forEach((el) => (el.textContent = st.open ? el.dataset.open : el.dataset.closed));
    $$("[data-show-open]").forEach((el) => (el.hidden = !st.open));
    $$("[data-show-closed]").forEach((el) => (el.hidden = st.open));
    const today = londonNow().day;
    $$("[data-hours-table]").forEach((tb) => {
      const order = [1, 2, 3, 4, 5, 6, 0];
      tb.innerHTML = order.map((d) => {
        const h = hoursFor(d);
        return `<tr${d === today ? ' class="today" aria-current="date"' : ""}><th scope="row">${DAYS[d]}</th><td>${h ? `${fmt(h.open)} – ${fmt(h.close)}` : "Closed"}</td></tr>`;
      }).join("");
    });
    $$("[data-hours-compact]").forEach((el) => {
      /* group days with the same hours: "Mon–Fri 9am – 6pm" */
      const order = [1, 2, 3, 4, 5, 6, 0], groups = [];
      order.forEach((d) => {
        const h = (S.hours || {})[d], key = h ? h.join("-") : "x", last = groups[groups.length - 1];
        if (last && last.key === key) last.days.push(d); else groups.push({ key, days: [d], h });
      });
      el.innerHTML = groups.map((g) => {
        const name = g.days.length > 1 ? `${SHORT[g.days[0]]}–${SHORT[g.days[g.days.length - 1]]}` : SHORT[g.days[0]];
        return `<li><span>${name}</span><span>${g.h ? `${fmt(toMin(g.h[0]))} – ${fmt(toMin(g.h[1]))}` : "Closed"}</span></li>`;
      }).join("");
    });
  }

  /* Phone links */
  $$("[data-phone]").forEach((a) => { if (S.phone) a.href = `tel:${S.phone}`; });
  $$("[data-phone-text]").forEach((el) => (el.textContent = S.phoneDisplay || ""));
  $$("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));

  /* Header: shrink on scroll, mobile menu */
  const header = $(".site-header");
  const onScroll = () => header && header.classList.toggle("scrolled", window.scrollY > 24);
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
  const toggle = $(".nav-toggle"), nav = $("#site-nav");
  const closeNav = () => { if (!toggle) return; toggle.setAttribute("aria-expanded", "false"); document.body.classList.remove("nav-open"); };
  if (toggle && nav) {
    toggle.addEventListener("click", () => {
      const open = toggle.getAttribute("aria-expanded") !== "true";
      toggle.setAttribute("aria-expanded", String(open)); document.body.classList.toggle("nav-open", open);
    });
    nav.addEventListener("click", (e) => { if (e.target.closest("a")) closeNav(); });
    document.addEventListener("keydown", (e) => e.key === "Escape" && closeNav());
    window.addEventListener("resize", () => window.innerWidth > 960 && closeNav());
  }

  /* Calm reveal on scroll; the class is removed once settled so nothing keeps animating */
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const items = $$(".reveal");
  if (reduce || !("IntersectionObserver" in window)) items.forEach((el) => el.classList.add("in"));
  else {
    const io = new IntersectionObserver((ents) => ents.forEach((en) => {
      if (!en.isIntersecting) return;
      const el = en.target; el.classList.add("in"); io.unobserve(el);
      setTimeout(() => el.classList.remove("reveal", "in"), 1200);
    }), { rootMargin: "0px 0px -8% 0px" });
    items.forEach((el) => io.observe(el));
  }

  /* Booking slots: a date picker limited to open days and a time list limited to opening hours */
  function isoDate(d) { return d.toISOString().slice(0, 10); }
  function setupSlots(form) {
    const dateEl = $("[data-slot-date]", form), timeEl = $("[data-slot-time]", form);
    if (!dateEl || !timeEl) return;
    const step = Number(form.dataset.step || 30), lead = Number(form.dataset.lead || 30), days = Number(form.dataset.days || 28);
    const dayList = $("[data-slot-days]", form);
    const now = londonNow();
    const available = [];
    for (let i = 0; i <= days && available.length < 14; i++) {
      const d = new Date(now.date.getTime() + i * 864e5), h = hoursFor(d.getUTCDay());
      if (!h) continue;
      if (i === 0 && now.mins > h.close - lead - step) continue;
      available.push(d);
    }
    dateEl.min = available.length ? isoDate(available[0]) : isoDate(now.date);
    dateEl.max = isoDate(new Date(now.date.getTime() + days * 864e5));
    if (dayList) {
      dayList.innerHTML = available.map((d, i) => {
        const iso = isoDate(d), label = i === 0 && iso === isoDate(now.date) ? "Today" : SHORT[d.getUTCDay()];
        return `<button type="button" class="day-chip" data-date="${iso}" aria-pressed="false"><span>${label}</span><b>${d.getUTCDate()}</b><small>${d.toLocaleString("en-GB", { month: "short", timeZone: "UTC" })}</small></button>`;
      }).join("");
      dayList.addEventListener("click", (e) => {
        const b = e.target.closest(".day-chip"); if (!b) return;
        dateEl.value = b.dataset.date; dateEl.dispatchEvent(new Event("change"));
      });
    }
    const note = $("[data-slot-note]", form);
    function fill() {
      $$(".day-chip", form).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.date === dateEl.value)));
      timeEl.innerHTML = "";
      if (!dateEl.value) { timeEl.innerHTML = '<option value="">Choose a day first</option>'; timeEl.disabled = true; return; }
      const d = new Date(dateEl.value + "T00:00:00Z"), h = hoursFor(d.getUTCDay());
      if (!h) {
        timeEl.innerHTML = '<option value="">Closed that day</option>'; timeEl.disabled = true;
        if (note) note.textContent = `We are closed on ${DAYS[d.getUTCDay()]}s. Please pick another day.`;
        return;
      }
      const isToday = dateEl.value === isoDate(londonNow().date), nowM = londonNow().mins;
      const opts = [];
      for (let m = h.open; m <= h.close - lead; m += step) if (!isToday || m >= nowM + 30) opts.push(m);
      timeEl.disabled = !opts.length;
      timeEl.innerHTML = opts.length ? '<option value="">Choose a time</option>' + opts.map((m) => `<option value="${fmt(m)}">${fmt(m)}</option>`).join("") : '<option value="">No times left that day</option>';
      if (note) note.textContent = `${DAYS[d.getUTCDay()]} opening hours: ${fmt(h.open)} – ${fmt(h.close)}.`;
    }
    dateEl.addEventListener("change", fill); fill();
  }
  $$("form[data-slots]").forEach(setupSlots);

  /* Netlify Forms, sent in the background with a plain-page fallback */
  $$("form[data-netlify]").forEach((form) => {
    form.addEventListener("submit", (e) => {
      if (!form.checkValidity()) return;
      e.preventDefault();
      const btn = $("button[type=submit]", form), done = $(form.dataset.done || ".form-done", form.parentElement);
      if (btn) { btn.disabled = true; btn.dataset.label = btn.textContent; btn.textContent = "Sending…"; }
      fetch("/", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(new FormData(form)).toString() })
        .then((r) => { if (!r.ok) throw new Error(r.status); form.hidden = true; if (done) { done.hidden = false; done.focus(); } })
        .catch(() => { if (btn) { btn.disabled = false; btn.textContent = btn.dataset.label; } const err = $(".form-error", form); if (err) err.hidden = false; });
    });
  });

  /* Map loads only when asked, so Google sets no cookies before the visitor agrees */
  $$("[data-map]").forEach((box) => {
    const btn = $("button", box);
    if (!btn) return;
    btn.addEventListener("click", () => {
      const f = document.createElement("iframe");
      f.className = "map"; f.title = `Map showing ${S.name}`; f.loading = "lazy";
      f.referrerPolicy = "no-referrer-when-downgrade"; f.src = box.dataset.map;
      box.replaceWith(f);
    });
  });

  /* FAQ: only one open at a time */
  $$(".faq").forEach((list) => list.addEventListener("toggle", (e) => {
    if (e.target.open) $$("details", list).forEach((d) => d !== e.target && (d.open = false));
  }, true));

  renderStatus();
  setInterval(renderStatus, 60000);
  window.SiteHours = { getStatus, fmt, render: renderStatus, londonNow };
})();
