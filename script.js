const $ = (s) => document.querySelector(s);
const page = document.body.dataset.page;
const pages = [["index.html", "Home"], ["book.html", "Book"], ["bookings.html", "My bookings"], ["info.html", "Info"]];
$("header").innerHTML = `<a class="logo" href="index.html">Smash Yard</a><nav>${pages.map(([u, n]) => `<a href="${u}"${u === page ? ' class="on"' : ""}>${n}</a>`).join("")}</nav><a class="cta" href="book.html">Book a court</a><button type="button" class="burger" aria-label="Menu" aria-expanded="false"><span></span><span></span><span></span></button>`;

// Sticky header: solid once scrolled, plus the mobile menu
const header = $("header");
const burger = $(".burger");
const setMenu = (open) => { header.classList.toggle("open", open); burger.setAttribute("aria-expanded", open); };
const onScroll = () => header.classList.toggle("solid", window.scrollY > 10);
burger.onclick = () => setMenu(!header.classList.contains("open"));
document.addEventListener("click", (e) => { if (!header.contains(e.target)) setMenu(false); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && header.classList.contains("open")) { setMenu(false); burger.focus(); } });
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();
$("footer").innerHTML = `<div><b class="logo">Smash Yard</b><p>12 Jalan Contoh, Taman Sample, Johor Bahru</p></div><div><b>Open daily</b><p>10 am to midnight</p></div><div><b>Pages</b><p>${pages.map(([u, n]) => `<a href="${u}">${n}</a>`).join("<br>")}</p></div><small>Demo project. Photos from Unsplash and Pexels.</small>`;

const COURTS = [1, 2, 3, 4];
const HOURS = Array.from({ length: 14 }, (_, i) => i + 10);
const load = () => { try { return JSON.parse(localStorage.getItem("smashyard")) || []; } catch { return []; } };
const save = (list) => { try { localStorage.setItem("smashyard", JSON.stringify(list)); return true; } catch { return false; } };
const iso = (d = new Date()) => new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const time = (h) => `${h % 12 || 12} ${h < 12 ? "am" : "pm"}`;
const price = (date, h) => ([0, 6].includes(new Date(date + "T00:00").getDay()) || h >= 18 ? 28 : 18);
const taken = (date, h, c) =>
  new Date(`${date}T${String(h).padStart(2, "0")}:00`) <= new Date() ||
  load().some((b) => b.date === date && b.slots.includes(`${h}-${c}`));
const describe = (slots) => slots.map((s) => { const [h, c] = s.split("-"); return `Court ${c} at ${time(+h)}`; }).join(", ");

if ($("#today")) {
  const free = HOURS.map((h) => [h, COURTS.filter((c) => !taken(iso(), h, c)).length]).filter(([, n]) => n);
  $("#today").innerHTML = free.map(([h, n]) => `<a href="book.html"><b>${time(h)}</b>${n} free</a>`).join("") || "No courts left today. Book for another day.";
}

const day = (date, opts) => new Date(date + "T00:00").toLocaleDateString("en-MY", opts);
const longDay = (date) => day(date, { weekday: "long", day: "numeric", month: "long" });

if ($("#grid")) {
  let date = iso();
  let picked = [];
  const days = Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return iso(d); });
  const total = () => picked.reduce((sum, s) => sum + price(date, parseInt(s)), 0);
  const summary = () => {
    $("#when").textContent = longDay(date);
    $("#picked").innerHTML = picked.map((s) => `<li>${describe([s])}<b>RM${price(date, parseInt(s))}</b><button type="button" data-remove="${s}" aria-label="Remove ${describe([s])}">×</button></li>`).join("") || "<li>Tap a free slot to add it here.</li>";
    $("#sum").innerHTML = `<span>Total</span><b>RM${total()}</b>`;
    $("#grid").querySelectorAll("[data-s]").forEach((b) => b.setAttribute("aria-pressed", picked.includes(b.dataset.s)));
  };
  const toggle = (s) => { picked = picked.includes(s) ? picked.filter((x) => x !== s) : [...picked, s]; summary(); };
  const draw = () => {
    $("#days").innerHTML = days.map((d) => `<button type="button" data-d="${d}" aria-pressed="${d === date}">${day(d, { weekday: "short" })}<b>${day(d, { day: "numeric" })}</b>${day(d, { month: "short" })}</button>`).join("");
    $("#grid").innerHTML = `<tr><th>Time</th>${COURTS.map((c) => `<th>Court ${c}</th>`).join("")}</tr>` +
      HOURS.map((h) => `<tr><th>${time(h)}</th>${COURTS.map((c) => {
        const off = taken(date, h, c);
        return `<td><button type="button" data-s="${h}-${c}" class="${price(date, h) > 18 ? "peak" : ""}" aria-label="Court ${c}, ${time(h)}" ${off ? "disabled" : ""}>${off ? "Taken" : "RM" + price(date, h)}</button></td>`;
      }).join("")}</tr>`).join("");
    summary();
  };
  $("#days").onclick = (e) => { const b = e.target.closest("[data-d]"); if (b) { date = b.dataset.d; picked = []; draw(); } };
  $("#grid").onclick = (e) => { if (e.target.dataset.s) toggle(e.target.dataset.s); };
  $("#picked").onclick = (e) => { if (e.target.dataset.remove) toggle(e.target.dataset.remove); };
  $("#form").onsubmit = (e) => {
    e.preventDefault();
    const gone = picked.filter((s) => taken(date, ...s.split("-").map(Number)));
    if (gone.length) { picked = []; draw(); $("#sum").textContent = "Some slots are no longer free. Pick again."; return; }
    if (!picked.length) { $("#sum").textContent = "Pick a time slot first"; return; }
    const booking = { id: Date.now(), date, slots: picked, total: total(), name: $("#name").value.trim(), phone: $("#phone").value.trim() };
    if (save([...load(), booking])) location.href = "bookings.html";
    else $("#sum").textContent = "Your browser blocked saving.";
  };
  draw();
}

if ($("#list")) {
  const ended = (b) => new Date(`${b.date}T00:00`).getTime() + (Math.max(...b.slots.map((s) => parseInt(s))) + 1) * 3600000 <= Date.now();
  const draw = () => {
    const list = load().sort((a, b) => a.date.localeCompare(b.date));
    const next = list.filter((b) => !ended(b));
    $("#stats").innerHTML = `<p><b>${next.length}</b>upcoming</p><p><b>${next.reduce((n, b) => n + b.slots.length, 0)}</b>court hours</p><p><b>RM${next.reduce((n, b) => n + b.total, 0)}</b>to pay at the counter</p>`;
    $("#list").innerHTML = list.length ? "" : '<div class="empty"><h2>No games yet</h2><p>Your bookings will show up here.</p><a class="btn" href="book.html">Book your first court</a></div>';
    [...next, ...list.filter(ended)].forEach((b) => {
      const row = document.createElement("article");
      row.className = ended(b) ? "ticket past" : "ticket";
      row.innerHTML = `<div class="date">${day(b.date, { weekday: "short" })}<b>${day(b.date, { day: "numeric" })}</b>${day(b.date, { month: "short" })}</div>
        <div><h3>${ended(b) ? "Played" : "Upcoming game"}</h3><ul>${b.slots.map((s) => `<li>${describe([s])}</li>`).join("")}</ul><p class="who"></p></div>
        <div class="stub"><b>RM${b.total}</b><button type="button">${ended(b) ? "Remove" : "Cancel booking"}</button></div>`;
      row.querySelector(".who").textContent = `Booked by ${b.name}`;
      const button = row.querySelector("button");
      button.onclick = () => {
        if (!button.dataset.sure) { button.dataset.sure = 1; button.textContent = "Tap again to confirm"; return; }
        save(load().filter((x) => x.id !== b.id));
        draw();
      };
      $("#list").append(row);
    });
  };
  draw();
}

// Fade sections in as they scroll into view
if ("IntersectionObserver" in window) {
  const seen = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("in"); seen.unobserve(e.target); }
  }), { threshold: 0.15 });
  document.querySelectorAll(".two > *, .cards article, .steps li, .join").forEach((el) => {
    el.classList.add("reveal");
    seen.observe(el);
  });
}
