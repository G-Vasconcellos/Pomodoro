// ============================================================
//  POMODORO LOFI - script.js
// ============================================================

// ============ ELEMENTOS ============
const $ = (id) => document.getElementById(id);
const hhEl = $("hh"), mmEl = $("mm"), ssEl = $("ss");
const inputH = $("inputHours"), inputM = $("inputMinutes");
const btnStart = $("btnStart"), btnPause = $("btnPause"), btnReset = $("btnReset");
const presets = document.querySelectorAll(".preset");
const statusEl = $("status"), clockEl = $("clock");

// ============ ESTADO ============
let state = "idle";          // idle | running | paused
let remainingMs = 0;
let endTime = 0;
let interval = null;

// ============ MÚSICA (iframe do YouTube) ============
// O iframe fica exatamente como o YouTube gerou (parado, com botão de play).
// Para tocar: recarregamos o iframe com autoplay + loop.
// Para parar: voltamos o iframe ao link original.
const frame = $("ytPlayer");
const ORIGINAL_SRC = frame.getAttribute("src");

// O ID do vídeo é lido automaticamente do iframe (não precisa mudar aqui)
const VIDEO_ID = new URL(ORIGINAL_SRC).pathname.split("/").pop();
let musicOn = false;

function playMusic() {
  const url = new URL(ORIGINAL_SRC);
  url.searchParams.set("autoplay", "1");
  url.searchParams.set("loop", "1");
  url.searchParams.set("playlist", VIDEO_ID);   // necessário para o loop funcionar
  frame.src = url.toString();
  musicOn = true;
}

function stopMusic() {
  if (!musicOn) return;
  frame.src = ORIGINAL_SRC;
  musicOn = false;
}

// pausar = parar a música (ao continuar, o vídeo recomeça)
const pauseMusic = stopMusic;

// ============ HELPERS ============
const pad = (n) => String(n).padStart(2, "0");

function getConfiguredMs() {
  const h = Math.min(23, Math.max(0, parseInt(inputH.value) || 0));
  const m = Math.min(59, Math.max(0, parseInt(inputM.value) || 0));
  return (h * 3600 + m * 60) * 1000;
}

function render(ms) {
  const total = Math.ceil(ms / 1000);
  hhEl.textContent = pad(Math.floor(total / 3600));
  mmEl.textContent = pad(Math.floor((total % 3600) / 60));
  ssEl.textContent = pad(total % 60);
  document.title = state === "running"
    ? `${hhEl.textContent}:${mmEl.textContent}:${ssEl.textContent} • Pomodoro Lofi`
    : "Pomodoro Lofi";
}

function setInputsDisabled(disabled) {
  inputH.disabled = inputM.disabled = disabled;
  presets.forEach((p) => (p.disabled = disabled));
}

function setStatus(text) { statusEl.textContent = text; }

function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.25, 0.5].forEach((t) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = 880;
      o.connect(g); g.connect(ctx.destination);
      g.gain.setValueAtTime(0.15, ctx.currentTime + t);
      o.start(ctx.currentTime + t);
      o.stop(ctx.currentTime + t + 0.15);
    });
  } catch (e) {}
}

// ============ AÇÕES ============
function tick() {
  remainingMs = endTime - Date.now();
  if (remainingMs <= 0) return finish();
  render(remainingMs);
}

function start() {
  if (state === "idle") {
    remainingMs = getConfiguredMs();
    if (remainingMs <= 0) { setStatus("Defina um tempo maior que zero"); return; }
  }
  endTime = Date.now() + remainingMs;
  state = "running";
  clockEl.classList.add("running");
  clockEl.classList.remove("finished");
  setInputsDisabled(true);
  btnStart.disabled = true;
  btnPause.disabled = false;
  setStatus("Focando… 🎧");
  playMusic();                       // a música começa junto com o timer
  clearInterval(interval);
  interval = setInterval(tick, 250);
  tick();
}

function pause() {
  if (state !== "running") return;
  clearInterval(interval);
  remainingMs = endTime - Date.now();
  state = "paused";
  clockEl.classList.remove("running");
  btnStart.disabled = false;
  btnStart.textContent = "Continuar";
  btnPause.disabled = true;
  setStatus("Pausado");
  pauseMusic();
}

function reset() {
  clearInterval(interval);
  state = "idle";
  clockEl.classList.remove("running", "finished");
  btnStart.disabled = false;
  btnStart.textContent = "Iniciar";
  btnPause.disabled = true;
  setInputsDisabled(false);
  stopMusic();
  setStatus("Pronto para começar");
  render(getConfiguredMs());
}

function finish() {
  clearInterval(interval);
  state = "idle";
  remainingMs = 0;
  render(0);
  stopMusic();                       // acabou o tempo → a música para junto
  clockEl.classList.remove("running");
  clockEl.classList.add("finished");
  btnStart.disabled = false;
  btnStart.textContent = "Iniciar";
  btnPause.disabled = true;
  setInputsDisabled(false);
  setStatus("Tempo esgotado! Hora da pausa ✨");
  beep();
}

// ============ EVENTOS ============
btnStart.addEventListener("click", start);
btnPause.addEventListener("click", pause);
btnReset.addEventListener("click", reset);

presets.forEach((btn) => {
  btn.addEventListener("click", () => {
    inputH.value = btn.dataset.h;
    inputM.value = btn.dataset.m;
    presets.forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    render(getConfiguredMs());
  });
});

[inputH, inputM].forEach((inp) =>
  inp.addEventListener("input", () => {
    presets.forEach((p) => p.classList.remove("active"));
    if (state === "idle") render(getConfiguredMs());
  })
);

// Estado inicial
render(getConfiguredMs());