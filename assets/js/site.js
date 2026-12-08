/* Tanning: skin-type guide (based on the Fitzpatrick scale) */
(function () {
  "use strict";
  const quiz = document.getElementById("skin-quiz"), out = document.getElementById("quiz-result");
  if (!quiz || !out) return;
  const TYPES = [
    { max: 2, name: "Skin type 1", warn: true, text: "Very fair skin that burns and doesn't tan. Sunbeds are not suitable for you, and we won't offer you a session. A sunless fake tan is a safer way to get colour." },
    { max: 5, name: "Skin type 2", text: "Fair skin that tans slowly and burns easily. If you choose to tan, keep to very short sessions with at least 48 hours between them, and stop at any sign of redness." },
    { max: 8, name: "Skin type 3", text: "Skin that tans gradually and sometimes burns. Start with a short session and build up slowly, leaving at least 48 hours in between." },
    { max: 10, name: "Skin type 4", text: "Olive or light brown skin that tans easily. You will colour quickly, so short sessions are usually all you need." },
    { max: 12, name: "Skin type 5 or 6", text: "Brown or dark skin that rarely burns. You can still burn and UV still ages skin, so keep sessions short and spaced out." },
  ];
  quiz.addEventListener("change", () => {
    const vals = ["q1", "q2", "q3"].map((n) => quiz.querySelector(`input[name=${n}]:checked`));
    if (vals.some((v) => !v)) return;
    const score = vals.reduce((s, v) => s + Number(v.value), 0);
    const t = TYPES.find((x) => score <= x.max);
    out.classList.toggle("warn", !!t.warn);
    out.innerHTML = `<h3>${t.name}</h3><p>${t.text}</p>` + (t.warn ? '<a class="text-link" href="safety.html">Read our safety guide</a>' : '<a class="text-link" href="book.html">Book your first session</a>');
  });
})();
