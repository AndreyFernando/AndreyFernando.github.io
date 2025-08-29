/* ---------- SETUP elements ---------- */
const cliInput = document.getElementById('cliInput');
const outputArea = document.getElementById('outputArea');
const hintEl = document.getElementById('hint');
const trainArt = document.getElementById('trainArt');
const trainStage = document.getElementById('trainStage');
const asciiTpl = document.getElementById('asciiBanner')?.content;

/* Desktop / terminal elements */
const desktop = document.getElementById('desktop');
const terminalWindow = document.querySelector('.terminal-window');
const terminalIcon = document.getElementById('terminalIcon');
const dockTerminal = document.getElementById('dock-terminal');

let commandHistory = [], historyIndex = -1;
let reduceMotion = false, muted = false;

/* ---------- Text-to-Speech helper (habla la terminal) ---------- */
function speak(text, opts = {}) {
  if (muted) return;
  try {
    const synth = window.speechSynthesis;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = opts.lang || 'es-ES';
    u.rate = typeof opts.rate === 'number' ? opts.rate : 1;
    u.pitch = typeof opts.pitch === 'number' ? opts.pitch : 1;
    u.volume = typeof opts.volume === 'number' ? opts.volume : 1;
    const voices = synth.getVoices();
    if (voices && voices.length) {
      const v = voices.find(v => /es|Spanish/i.test(v.lang)) || voices[0];
      if (v) u.voice = v;
    }
    synth.cancel();
    synth.speak(u);
  } catch (e) {
    console.warn('TTS error', e);
  }
}

/* ---------- Preload image helper (comprueba existencia) ---------- */
function preloadImage(url, timeout = 5000) {
  return new Promise((resolve) => {
    const img = new Image();
    let done = false;
    const to = setTimeout(() => {
      if (!done) { done = true; resolve(false); }
    }, timeout);
    img.onload = () => { if (!done) { done = true; clearTimeout(to); resolve(true); } };
    img.onerror = () => { if (!done) { done = true; clearTimeout(to); resolve(false); } };
    img.src = url;
  });
}

/* ---------- Copiar colores/estilos de la terminal al escritorio (MODIFICADA) ---------- */
function applyTerminalColorsToDesktop(hasWallpaper = false){
  try {
    if (!terminalWindow || !desktop) return;

    const twStyles = getComputedStyle(terminalWindow);
    const twBg = twStyles.backgroundImage || twStyles.background || 'linear-gradient(180deg,#3a2b36 0%, #261d25 100%)';

    const rootStyles = getComputedStyle(document.documentElement);
    const accent = rootStyles.getPropertyValue('--accent').trim() || '#ff5722';

    // Si existe wallpaper cargado: aplicarlo AL BODY (no al .desktop) para que se vea detrás
    if (hasWallpaper) {
      // establecemos la imagen directamente en body y añadimos una clase para overlay sutil
      document.body.style.backgroundImage = `url('linux.jpg')`;
      document.body.style.backgroundSize = 'cover';
      document.body.style.backgroundPosition = 'center';
      document.body.style.backgroundRepeat = 'no-repeat';
      document.body.style.backgroundAttachment = 'fixed';
      document.body.classList.add('wallpaper-loaded');

      // dejamos el .desktop transparente para ver la imagen en todo el viewport
      desktop.style.background = 'transparent';
    } else {
      // fallback: usamos el gradiente de la terminal en body
      document.body.style.backgroundImage = twBg;
      document.body.style.backgroundSize = 'cover';
      document.body.style.backgroundPosition = 'center';
      document.body.style.backgroundRepeat = 'no-repeat';
      document.body.classList.remove('wallpaper-loaded');

      // desktop se queda transparente para consistencia
      desktop.style.background = 'transparent';
    }

    // aplicar acento a iconos del escritorio / dock
    const accentTargets = document.querySelectorAll('.desk-icon, .desk-icon svg, .dock-item .dock-indicator, .dock-item, .desk-label');
    accentTargets.forEach(el => {
      try { el.style.color = accent; } catch(_) {}
    });

    const dockIndicator = document.querySelector('.dock-item.active .dock-indicator');
    if (dockIndicator) dockIndicator.style.background = accent;
  } catch (e) {
    console.warn('applyTerminalColorsToDesktop error', e);
  }
}

/* -------------- Prefill input + hint (Spanish only) -------------- */
if (cliInput) {
  cliInput.value = 'help';
}
if (hintEl) {
  hintEl.textContent = 'Presiona Enter para ver la lista de comandos';
  hintEl.setAttribute('aria-hidden', 'false');
}

/* ---------- DETAILED TRAIN ASCII ---------- */
const TRAIN_ASCII = [
"                              ____                                           ",
"       _||__|  _  _  _  _  _  |__\\_\\__-__-__-____    ___     ___     ___     ",
"     _|________|_|_|_|_|_|_|_|___________________|__\\  \\\\_/  /____/  /_____ ",
"    /  _- -_-  -  -  -  -  -  -  -  -  -  -  -  -   ---\\      /-----/  /----/ ",
"   |  |_| |_|  |_| |_| |_| |_| |_| |_| |_| |_| |_|      |____|_____|____|___|",
"   |  o   o   o    o     o     o   o    o    o    o   O  O   O   O   O   O    ",
"  (==========================================================================)",
"   '---o----o----o----o----o----o----o----o----o----o----'      "
].join("\n");
if (trainArt) trainArt.textContent = TRAIN_ASCII;

/* ---------- LOOP movement (bucle continuo) ---------- */
let trainX = 0;
let trainSpeed = 0.38; // px per ms
let lastFrame = performance.now();

function updateTrain(now){
  const stageW = trainStage ? trainStage.clientWidth : 0;
  const artW = trainArt ? (trainArt.getBoundingClientRect().width || 900) : 900;
  const dt = now - lastFrame; lastFrame = now;
  trainX -= trainSpeed * dt;
  if (trainX < -artW - 40){
    trainX = stageW + 20;
  }
  if (trainArt) trainArt.style.transform = `translateX(${trainX}px)`;
  requestAnimationFrame(updateTrain);
}
function initTrain(){
  if (!trainStage || !trainArt) return;
  const stageW = trainStage.clientWidth;
  trainX = stageW + 20;
  lastFrame = performance.now();
  requestAnimationFrame(updateTrain);
}

/* ---------- SMOKE: vapor continuo ---------- */
function spawnSmoke(){
  if(!trainArt || !trainStage) return;
  const artRect = trainArt.getBoundingClientRect();
  const stageRect = trainStage.getBoundingClientRect();
  if (!artRect.width){ setTimeout(spawnSmoke, 200); return; }
  const chimneyRelX = artRect.left - stageRect.left + artRect.width * 0.12;
  const chimneyRelY = artRect.top - stageRect.top + 10;
  const s = document.createElement('div');
  s.className = 'smoke';
  const glyph = Math.random() > 0.6 ? '☁' : (Math.random() > 0.5 ? 'o' : '·');
  s.textContent = glyph;
  s.style.left = `${chimneyRelX + (Math.random()*24 - 12)}px`;
  s.style.top = `${chimneyRelY + (Math.random()*8 - 4)}px`;
  s.style.opacity = 0.85;
  s.style.fontSize = `${10 + Math.random()*12}px`;
  trainStage.appendChild(s);
  setTimeout(()=> { try{ s.remove(); }catch(e){} }, 2600 + Math.random()*800);
}
setInterval(()=> {
  if (trainSpeed > 0.01 && !reduceMotion) {
    spawnSmoke();
    if (Math.random() > 0.5) spawnSmoke();
  }
}, 280 + Math.random()*200);

/* ---------- SOUND (beep) ---------- */
let audioCtx = null;
function beep(freq=440, dur=0.05, type='sine', gain=0.03){
  if (muted) return;
  try{
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = type; o.frequency.value = freq;
    o.connect(g); g.connect(audioCtx.destination);
    g.gain.value = gain;
    const now = audioCtx.currentTime;
    o.start(now); g.gain.exponentialRampToValueAtTime(0.00001, now + dur);
    o.stop(now + dur + 0.02);
  }catch(e){}
}

/* ---------- CLI DATA ---------- */
const VFS = {
  "readme.txt": "Bienvenido al portafolio CLI de Andrey.\nEscribe 'help' para comandos.\n",
  "resume.txt": `ANDREY RODRIGUEZ
- Estudiante de Informática Administrativa (UNAH)
- Backend: Node.js, Java
- Frontend: Angular, JS, HTML/CSS
- Bases de datos: SQL Server, MySQL, MongoDB
`,
  "skills.md":"- HTML, CSS, JS\n- Angular, Node.js\n- Java, C#\n- SQL Server, MySQL, MongoDB\n"
};

/* ---------- PROJECTS (array ejemplo) ---------- */
const PROJECTS = [
  {
    id:1,
    name:"Sistema de gestión de becas (UNAH)",
    url:"https://blogs.unah.edu.hn/presencia-universitaria/lanzan-plataforma-de-censo-de-investigadores-de-la-unah/",
    badge:"Node + SQL",
    desc:"Sistema para administrar solicitudes y asignación de becas con panel administrativo y reportes.",
    techs: [
      { name: 'Node.js', iconSvg: `<svg viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg" data-preserve-colors="1" aria-hidden="true"><rect width="128" height="128" rx="16" fill="#3C873A"/><text x="50%" y="56%" text-anchor="middle" font-size="34" font-family="Arial,Helvetica,sans-serif" fill="#ffffff">Node</text></svg>` },
      { name: 'Express', iconSvg: `<svg viewBox="0 0 160 128" xmlns="http://www.w3.org/2000/svg" data-preserve-colors="1" aria-hidden="true"><rect width="160" height="128" rx="16" fill="#0A0A0A"/><text x="50%" y="58%" text-anchor="middle" font-size="28" font-family="Arial,Helvetica,sans-serif" fill="#ffffff">express</text></svg>` },
      { name: 'MySQL', iconSvg: `<svg viewBox="0 0 160 128" xmlns="http://www.w3.org/2000/svg" data-preserve-colors="1" aria-hidden="true"><rect width="160" height="128" rx="16" fill="#00758F"/><text x="50%" y="56%" text-anchor="middle" font-size="28" font-family="Arial,Helvetica,sans-serif" fill="#ffffff">MySQL</text></svg>` }
    ]
  },
  {
    id:2,
    name:"Gestión de visitantes — Residencial Villas Las Acacias",
    url:"https://villalasacacias.com/",
    badge:"Frontend",
    desc:"Portafolio dinámico adaptado como sistema de gestión de visitantes.",
    techs: [
      { name: 'HTML5', iconSvg: `<svg viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg" data-preserve-colors="1"><rect width="128" height="128" rx="16" fill="#F06529"/><text x="50%" y="56%" text-anchor="middle" font-size="36" font-family="Arial,Helvetica,sans-serif" fill="#ffffff">HTML</text></svg>` },
      { name: 'CSS3', iconSvg: `<svg viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg" data-preserve-colors="1"><rect width="128" height="128" rx="16" fill="#1572B6"/><text x="50%" y="56%" text-anchor="middle" font-size="34" font-family="Arial,Helvetica,sans-serif" fill="#ffffff">CSS</text></svg>` },
      { name: 'JavaScript', iconSvg: `<svg viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg" data-preserve-colors="1"><rect width="128" height="128" rx="16" fill="#F7DF1E"/><text x="50%" y="68%" text-anchor="middle" font-size="72" font-family="Arial,Helvetica,sans-serif" fill="#000">JS</text></svg>` }
    ]
  }
];

/* ---------- print helpers (noScroll option) ---------- */
function printHTML(html, options = {}) {
  const d = document.createElement('div');
  d.className = 'out-line';
  d.innerHTML = html;
  if(outputArea) outputArea.appendChild(d);
  if (!options.noScroll && outputArea) outputArea.scrollTop = outputArea.scrollHeight;
  return d;
}
function printText(text){ return printHTML(escapeHTML(text)); }
function escapeHTML(s){
  const map = { '&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;' };
  return String(s).replace(/[&<>'"]/g, c => map[c] || c);
}

/* ---------- ANIMATION CONFIG (CSS vars) ---------- */
function setTechAnimation(durationMs = 700, easing = 'cubic-bezier(.2,.9,.2,1)') {
  if (typeof durationMs === 'number') {
    document.documentElement.style.setProperty('--tech-float-duration', `${durationMs}ms`);
  } else {
    document.documentElement.style.setProperty('--tech-float-duration', durationMs);
  }
  document.documentElement.style.setProperty('--tech-float-ease', easing);
}
setTechAnimation(700, 'cubic-bezier(.2,.9,.2,1)');

/* ---------- Animated tech helpers (no cambios) ---------- */
function normalizeSvgString(svg){
  if(!svg) return svg;
  let s = svg.trim();
  if (!/^<svg/i.test(s)) {
    s = `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">${s}</svg>`;
  }
  if (!/viewBox=/i.test(s)) {
    s = s.replace(/^<svg([^>]*)>/i, '<svg viewBox="0 0 24 24"$1>');
  }
  const preserve = /data-preserve-colors\s*=\s*["']?1["']?/i.test(s) || /data-preserve-colors/i.test(s);
  if(!preserve){
    s = s.replace(/\sfill="(?!none)[^"]*"/ig, ' fill="currentColor"');
    s = s.replace(/\sstroke="(?!none)[^"]*"/ig, ' stroke="currentColor"');
  }
  return s;
}
function createFloatingTechIcon(tech){
  const el = document.createElement('div');
  el.className = 'tech-float';
  if (tech.iconSvg) {
    const svgNormalized = normalizeSvgString(tech.iconSvg);
    el.innerHTML = `<span class="svg-wrap">${svgNormalized}</span>`;
  } else if (tech.icon) {
    el.textContent = tech.icon;
  } else {
    el.textContent = tech.name.charAt(0);
  }
  el.setAttribute('data-tech', tech.name);
  el.style.position = 'fixed';
  el.style.pointerEvents = 'none';
  const side = Math.floor(Math.random()*4);
  const vw = Math.max(document.documentElement.clientWidth, window.innerWidth || 0);
  const vh = Math.max(document.documentElement.clientHeight, window.innerHeight || 0);
  let x=0,y=0;
  switch(side){
    case 0: x = Math.random()*(vw-80)+40; y = -70; break;
    case 1: x = vw+70; y = Math.random()*(vh-80)+40; break;
    case 2: x = Math.random()*(vw-80)+40; y = vh+70; break;
    default: x = -70; y = Math.random()*(vh-80)+40; break;
  }
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  el.style.opacity = '0';
  el.style.transition = `transform var(--tech-float-duration, 700ms) var(--tech-float-ease, cubic-bezier(.2,.9,.2,1)), opacity 400ms`;
  document.body.appendChild(el);
  requestAnimationFrame(()=> { el.style.opacity = '1'; });
  return el;
}
async function animateTechsToCard(project, cardEl){
  const techContainer = cardEl.querySelector('.project-techs');
  const rectTry = techContainer.getBoundingClientRect();
  if (rectTry.width === 0) await new Promise(r => setTimeout(r, 30));
  const floats = project.techs.map(t => ({ t, el: createFloatingTechIcon(t) }));
  let targetRect = techContainer.getBoundingClientRect();
  if(!targetRect.width) targetRect = cardEl.getBoundingClientRect();
  const targetCenterX = targetRect.left + targetRect.width/2;
  const targetCenterY = targetRect.top + targetRect.height/2;
  floats.forEach((f, i) => {
    const offsetX = (i - Math.floor(floats.length/2)) * 46;
    const destX = targetCenterX + offsetX;
    const destY = targetCenterY + (Math.sin(i) * 8);
    const fromRect = f.el.getBoundingClientRect();
    const translateX = destX - (fromRect.left + fromRect.width/2);
    const translateY = destY - (fromRect.top + fromRect.height/2);
    requestAnimationFrame(() => { f.el.style.transform = `translate(${translateX}px, ${translateY}px) scale(0.85)`; });
    const onEnd = function handler(ev){
      if (ev.propertyName && ev.propertyName !== 'transform') return;
      f.el.removeEventListener('transitionend', handler);
      try {
        const svgEl = f.el.querySelector('svg');
        const svgMarkup = svgEl ? svgEl.outerHTML : (f.t.iconSvg || '');
        try { f.el.remove(); } catch(e){}
        const wrapper = document.createElement('div');
        wrapper.className = 'tech-icon in-card';
        wrapper.style.display = 'inline-flex';
        wrapper.style.alignItems = 'center';
        wrapper.style.gap = '8px';
        wrapper.innerHTML = (svgMarkup ? svgMarkup : '') + `<span style="margin-left:6px">${escapeHTML(f.t.name)}</span>`;
        techContainer.appendChild(wrapper);
        try { wrapper.animate([{ transform: 'scale(.88)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2,.9,.2,1)' }); } catch(_) {}
      } catch(e) { console.error(e); }
    };
    f.el.addEventListener('transitionend', onEnd);
  });
}
function clearTechsFromCard(cardEl){
  const techContainer = cardEl.querySelector('.project-techs');
  const children = Array.from(techContainer.querySelectorAll('.tech-icon'));
  if(children.length === 0) return;
  children.forEach((ch, i) => {
    const rect = ch.getBoundingClientRect();
    const clone = document.createElement('div');
    clone.className = 'tech-float';
    clone.style.position = 'fixed';
    clone.style.left = `${rect.left}px`;
    clone.style.top = `${rect.top}px`;
    clone.style.width = `${rect.width}px`;
    clone.style.height = `${rect.height}px`;
    clone.style.display = 'inline-grid';
    clone.style.placeItems = 'center';
    clone.style.borderRadius = '8px';
    clone.style.background = 'rgba(0,0,0,0.7)';
    clone.style.transition = `transform var(--tech-float-duration, 700ms) var(--tech-float-ease, cubic-bezier(.2,.9,.2,1)), opacity 400ms`;
    const svgEl = ch.querySelector('svg');
    if (svgEl) {
      clone.innerHTML = svgEl.outerHTML;
    } else {
      clone.textContent = ch.textContent.split(' ')[0] || ch.textContent || '●';
    }
    document.body.appendChild(clone);
    const vw = Math.max(document.documentElement.clientWidth, window.innerWidth || 0);
    const vh = Math.max(document.documentElement.clientHeight, window.innerHeight || 0);
    const randX = (Math.random() > 0.5) ? vw + 100 : -100;
    const randY = Math.random() * vh;
    requestAnimationFrame(() => {
      clone.style.transform = `translate(${randX - rect.left}px, ${randY - rect.top}px) scale(0.6)`;
      clone.style.opacity = '0';
    });
    setTimeout(()=> { try{ clone.remove(); } catch(e){} }, 900);
    ch.remove();
  });
}

/* ---------- COMMANDS (igual que antes) ---------- */
const COMMANDS = {
  help(){
    const html = `
      <div class="hr"></div>
      <div style="display:flex;justify-content:center">
        <div style="max-width:720px;width:100%;background:linear-gradient(180deg,rgba(255,255,255,0.02),transparent);border-radius:10px;padding:14px;border:1px solid rgba(255,255,255,0.04);box-shadow:0 10px 30px rgba(0,0,0,0.5)">
          <div style="width:100%;display:flex;justify-content:center;margin-bottom:12px">
            <div style="background:linear-gradient(90deg,#ff8a3c,#dd4814);padding:10px 22px;border-radius:999px;box-shadow:0 8px 30px rgba(221,72,20,0.14), inset 0 -4px 12px rgba(0,0,0,0.12);">
              <div style="font-family:ui-monospace,Menlo,Consolas,monospace;font-weight:900;color:#1b0c09;letter-spacing:1.4px;font-size:15px;text-align:center">
                COMANDOS — PORTAFOLIO
              </div>
            </div>
          </div>
          <div style="border-radius:8px;padding:10px;background:linear-gradient(180deg, rgba(255,255,255,0.01), rgba(0,0,0,0.02));">
            <table style="width:100%;font-size:13px;font-family:ui-monospace,Menlo,Consolas,monospace;border-collapse:collapse">
              <tr><td style="padding:8px 10px;width:36%"><code>neofetch</code></td><td style="padding:8px 10px">Mostrar banner y resumen del autor</td></tr>
              <tr style="border-top:1px dashed rgba(255,255,255,0.03)"><td style="padding:8px 10px"><code>projects</code></td><td style="padding:8px 10px">Ver galería de proyectos</td></tr>
              <tr style="border-top:1px dashed rgba(255,255,255,0.03)"><td style="padding:8px 10px"><code>ls</code></td><td style="padding:8px 10px">Listar archivos disponibles (readme, resume)</td></tr>
              <tr style="border-top:1px dashed rgba(255,255,255,0.03)"><td style="padding:8px 10px"><code>about</code></td><td style="padding:8px 10px">Información corta sobre Andrey</td></tr>
              <tr style="border-top:1px dashed rgba(255,255,255,0.03)"><td style="padding:8px 10px"><code>skills</code></td><td style="padding:8px 10px">Mostrar habilidades técnicas</td></tr>
              <tr style="border-top:1px dashed rgba(255,255,255,0.03)"><td style="padding:8px 10px"><code>contact</code></td><td style="padding:8px 10px">Tarjeta de contacto y copiar email</td></tr>
            </table>
          </div>
        </div>
      </div>
      <div class="hr"></div>
    `;
    printHTML(html);
  },

  portafolio(){
    const html = `
      <div class="hr"></div>
      <div style="display:flex;justify-content:center">
        <div style="max-width:640px;width:100%;border-radius:12px;padding:18px 20px;background:linear-gradient(180deg,#2b1714,#1b0f0d);border:1px solid rgba(255,255,255,0.04);box-shadow:0 18px 40px rgba(0,0,0,0.6)">
          <div style="display:flex;flex-direction:column;align-items:center;gap:10px">
            <div style="background:linear-gradient(90deg,#ff6a00,#dd4814);padding:8px 18px;border-radius:999px;box-shadow:0 8px 30px rgba(221,72,20,0.12)">
              <div style="font-family:ui-monospace,Menlo,Consolas,monospace;font-weight:900;color:#1b0c09;letter-spacing:2px;font-size:18px">PORTAFOLIO</div>
            </div>
            <div style="width:100%;margin-top:6px;background:rgba(0,0,0,0.12);border-radius:8px;padding:12px;border:1px solid rgba(255,255,255,0.02)">
              <div style="text-align:center;color:rgba(255,255,255,0.9);font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13px;margin-bottom:8px">Comandos disponibles</div>
              <ul style="list-style:none;padding:0;margin:0;display:flex;flex-wrap:wrap;gap:8px;justify-content:center">
                <li style="background:rgba(255,255,255,0.02);padding:8px 12px;border-radius:8px;border:1px solid rgba(255,255,255,0.03);font-family:ui-monospace,Menlo,Consolas,monospace"><code>neofetch</code></li>
                <li style="background:rgba(255,255,255,0.02);padding:8px 12px;border-radius:8px;border:1px solid rgba(255,255,255,0.03);font-family:ui-monospace,Menlo,Consolas,monospace"><code>projects</code></li>
                <li style="background:rgba(255,255,255,0.02);padding:8px 12px;border-radius:8px;border:1px solid rgba(255,255,255,0.03);font-family:ui-monospace,Menlo,Consolas,monospace"><code>ls</code></li>
                <li style="background:rgba(255,255,255,0.02);padding:8px 12px;border-radius:8px;border:1px solid rgba(255,255,255,0.03);font-family:ui-monospace,Menlo,Consolas,monospace"><code>about</code></li>
                <li style="background:rgba(255,255,255,0.02);padding:8px 12px;border-radius:8px;border:1px solid rgba(255,255,255,0.03);font-family:ui-monospace,Menlo,Consolas,monospace"><code>skills</code></li>
                <li style="background:rgba(255,255,255,0.02);padding:8px 12px;border-radius:8px;border:1px solid rgba(255,255,255,0.03);font-family:ui-monospace,Menlo,Consolas,monospace"><code>contact</code></li>
              </ul>
            </div>
            <div style="font-size:12px;color:rgba(255,255,255,0.75);margin-top:10px">Type a command in the prompt and press Enter — escribe un comando en la línea y pulsa Enter</div>
          </div>
        </div>
      </div>
      <div class="hr"></div>
    `;
    printHTML(html);
  },

  neofetch(){
    const cloned = document.getElementById('asciiBanner').content.cloneNode(true);
    if(outputArea) outputArea.prepend(cloned);
    printHTML(`<b>ANDREY</b><br>
Theme: <b>${document.body.classList.contains('theme-amber')?'amber':document.body.classList.contains('theme-cyan')?'cyan':'green'}</b><br>
Shell: Web-CLI v4.0<br>
Status: <b>TRAINING</b>`, { noScroll: true });
  },

  ls(){ printText(Object.keys(VFS).join('    ')); },

  cat(arg){
    if(!arg) return printText("Uso: cat <archivo>");
    const file = VFS[arg.trim()];
    if(!file) return printText("No existe el archivo.");
    printHTML(`<pre>${escapeHTML(file)}</pre>`);
  },

  projects(){
    const grid = document.createElement('div');
    grid.className = 'projects-grid';
    PROJECTS.forEach(proj => {
      const card = document.createElement('div');
      card.className = 'project-card';
      card.setAttribute('data-project-id', proj.id);
      card.innerHTML = `
        <div class="project-header">
          <div>
            <div class="project-title">${escapeHTML(proj.name)}</div>
            <div class="small">${escapeHTML(proj.badge)}</div>
          </div>
          <div>
            <button class="tech-toggle">Tecnologías</button>
            <a class="small" href="${proj.url}" target="_blank" rel="noopener">Abrir</a>
          </div>
        </div>
        <div class="project-desc">${escapeHTML(proj.desc)}</div>
        <div class="project-techs" aria-hidden="true"></div>
      `;
      grid.appendChild(card);
    });
    const container = printHTML('<div class="hr"></div>');
    container.appendChild(grid);

    grid.addEventListener('click', async (e) => {
      const toggle = e.target.closest('.tech-toggle');
      if(!toggle) return;
      const card = toggle.closest('.project-card');
      const id = Number(card.getAttribute('data-project-id'));
      const project = PROJECTS.find(p => p.id === id);
      const descEl = card.querySelector('.project-desc');
      const techsEl = card.querySelector('.project-techs');

      const isShowingTechs = techsEl.children.length > 0;
      if(isShowingTechs){
        clearTechsFromCard(card);
        descEl.style.display = '';
        techsEl.setAttribute('aria-hidden','true');
        toggle.textContent = 'Tecnologías';
      } else {
        descEl.style.display = 'none';
        techsEl.setAttribute('aria-hidden','false');
        toggle.textContent = 'Descripción';
        await animateTechsToCard(project, card);
      }
    });
  },

  open(arg){ const id = Number(arg); const p = PROJECTS.find(x=>x.id===id); if(!p) return printText("ID no encontrado. Usa 'projects'."); window.open(p.url, '_blank'); },

  'train'(arg){
    if(!arg) return printText("Uso: train speed <valor> | train stop|start");
    const [sub, val] = arg.split(/\s+/);
    if(sub==='speed'){ const v = Number(val); if(isNaN(v)) return printText("speed espera número (ej: 0.35)"); trainSpeed = v; return printText(`Velocidad del tren: ${trainSpeed}`); }
    if(sub==='stop'){ trainSpeed = 0; return printText("Tren detenido."); }
    if(sub==='start'){ trainSpeed = 0.38; return printText("Tren en marcha."); }
    printText("Uso: train speed <valor> | train stop|start");
  },

  theme(arg){
    const b = document.body;
    b.classList.remove('theme-amber','theme-green','theme-cyan');
    if(arg==='amber') b.classList.add('theme-amber');
    else if(arg==='cyan') b.classList.add('theme-cyan');
    else b.classList.add('theme-green');
    document.querySelectorAll('.tech-float').forEach(el => { el.style.color = ''; });
    printText(`Tema cambiado a ${arg||'green'}`);
    // cuando cambies tema con comando, sincronizamos el escritorio
    applyTerminalColorsToDesktop(preloadedWallpaperLoaded);
  },

  clear(){ if(outputArea) outputArea.innerHTML=''; },

  about(){ printHTML(`<b>Andrey Rodriguez</b><br>Informática Administrativa (UNAH) — Desarrollador y QA<br>`); },

  skills(){ printHTML(`<b>Skills</b><br>HTML, CSS, JS · Angular · Node.js · Java · SQL Server`); },

  contact(){
    const mail = 'andreyfernando630@gmail.com';
    const linked = 'https://www.linkedin.com/in/andrey-rodriguez-a74921344';
    const html = `
      <div class="card contact-card">
        <a href="mailto:${mail}" title="Enviar correo" aria-label="Enviar correo">
          <svg class="mini-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M3 6.5C3 5.12 4.12 4 5.5 4h13c1.38 0 2.5 1.12 2.5 2.5v11c0 1.38-1.12 2.5-2.5 2.5h-13C4.12 20 3 18.88 3 17.5v-11z" stroke="currentColor" stroke-width="0.6" />
            <path d="M5 7l7 5 7-5" stroke="currentColor" stroke-width="0.9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          ${mail}
        </a>
        <a href="${linked}" target="_blank" rel="noopener" title="LinkedIn" aria-label="LinkedIn">
          <svg class="mini-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M4.98 3.5C4.98 4.6 4.1 5.5 2.98 5.5 1.86 5.5 1 4.6 1 3.5 1 2.4 1.88 1.5 2.98 1.5 4.1 1.5 4.98 2.4 4.98 3.5z" stroke="currentColor" stroke-width="0.6" />
            <path d="M1 8.5h4v11H1v-11zM8.5 8.5h3.8v1.6h.06c.53-1 1.82-2.05 3.74-2.05 4 0 4.74 2.6 4.74 6v5.4h-4v-4.8c0-1.14-.02-2.6-1.6-2.6-1.6 0-1.84 1.24-1.84 2.5v4.9h-4v-11z" stroke="currentColor" stroke-width="0.5" fill="none"/>
          </svg>
          linkedin.com/in/andrey-rodriguez-a74921344
        </a>
        <button class="copy-btn" data-mail="${mail}">Copiar email</button>
      </div>
    `;
    printHTML(html);
    const btn = outputArea.querySelector('.copy-btn');
    if(btn){
      btn.addEventListener('click', async e=>{
        const m = e.currentTarget.getAttribute('data-mail');
        try{
          await navigator.clipboard.writeText(m);
          btn.textContent = 'Copiado ✔';
          setTimeout(()=> btn.textContent = 'Copiar email', 1400);
        }catch{
          btn.textContent = 'Copiar (falló)';
          setTimeout(()=> btn.textContent = 'Copiar email', 1400);
        }
      });
    }
  }
};

/* CLI wiring: history, autocomplete */
const COMMAND_NAMES = Object.keys(COMMANDS);

/* ---------- Desktop <-> Terminal wiring (modificado) ---------- */
function openTerminalFromDesktop() {
  if(!desktop || !terminalWindow) return;
  desktop.classList.add('desktop-hidden');
  terminalWindow.classList.remove('hidden');
  terminalWindow.classList.add('open');
  // marcar indicador en dock
  if (dockTerminal) dockTerminal.classList.add('active');

  // aplicar colores al escritorio (para que todo quede del mismo color)
  applyTerminalColorsToDesktop(preloadedWallpaperLoaded);

  // ejecutar neofetch al abrir (opcional)
  try { COMMANDS.neofetch(); } catch(e){}

  // focus al input
  setTimeout(()=> { try { cliInput && cliInput.focus(); } catch(e){} }, 80);
}

function closeTerminalToDesktop() {
  if(!desktop || !terminalWindow) return;
  desktop.classList.remove('desktop-hidden');
  terminalWindow.classList.add('hidden');
  terminalWindow.classList.remove('open');
  if (dockTerminal) dockTerminal.classList.remove('active');

  // restaurar fondo a estilo original (mantiene wallpaper si está aplicado)
}

/* ---------- Cambié esto: ahora SINGLE click sobre el icono abre la terminal y habla ---------- */
if (terminalIcon) {
  // Click simple abre la terminal y habla
  terminalIcon.addEventListener('click', (e) => {
    e.stopPropagation();
    openTerminalFromDesktop();
    speak("Terminal del portafolio. Abriendo terminal.");
  });

  // Soporte táctil: un tap abre la terminal
  terminalIcon.addEventListener('touchend', (e) => {
    e.preventDefault();
    openTerminalFromDesktop();
    speak("Terminal del portafolio. Abriendo terminal.");
  });

  // Soporte teclado (Enter / Space)
  terminalIcon.addEventListener('keydown', (e) => {
    if(e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openTerminalFromDesktop();
      speak("Terminal del portafolio. Abriendo terminal.");
    }
  });
}

/* Dock: doble click o Enter abre la terminal y marca active */
if (dockTerminal){
  dockTerminal.addEventListener('dblclick', (e) => {
    e.stopPropagation();
    openTerminalFromDesktop();
  });
  dockTerminal.addEventListener('click', (e) => {
    // click simple solo selecciona visualmente
    dockTerminal.classList.toggle('active');
    speak('Dock: Terminal seleccionada. Doble click para abrir.');
  });
  dockTerminal.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openTerminalFromDesktop();
    }
  });
}

/* Cerrar con ESC (cuando terminal esté abierto) */
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (terminalWindow && !terminalWindow.classList.contains('hidden')) {
      closeTerminalToDesktop();
    }
  }
});

/* Solo enfocar el input si la terminal está visible */
document.addEventListener('click', (e) => {
  if (terminalWindow && !terminalWindow.classList.contains('hidden')) {
    try { cliInput && cliInput.focus(); } catch(_) {}
  }
});

/* ---------- CLI input handling (conservé tu lógica) ---------- */
if (cliInput) {
  cliInput.addEventListener('keydown', (e)=>{
    if(e.key==='Enter'){
      const raw = cliInput.value.trim();
      if(raw) commandHistory.unshift(raw);
      historyIndex = -1;
      printHTML(`<span class="prompt">andrey@portafolio:~$</span> ${escapeHTML(raw)}`);
      const [cmd, ...rest] = raw.split(/\s+/);
      const arg = rest.join(' ');
      const fn = COMMANDS[cmd];
      cliInput.value = '';
      if(fn){
        try{
          fn(arg);
          beep(420,.03,'sine',.03);
          if (cmd === 'help') {
            hintEl.textContent = 'Escriba el comando y presione Enter para ejecutar';
          } else if (cmd === 'portafolio') {
            hintEl.textContent = '';
          } else {
            hintEl.textContent = 'Presiona Enter para ver la lista de comandos';
          }
          hintEl.setAttribute('aria-hidden', hintEl.textContent === '' ? 'true' : 'false');
        } catch(err){
          printText("Error: "+err.message);
        }
      } else if(cmd){
        printText(`Comando no reconocido: ${cmd}. Escribe "help".`);
        hintEl.textContent = 'Presiona Enter para ver la lista de comandos';
        hintEl.setAttribute('aria-hidden','false');
      }
    }
    else if(e.key==='ArrowUp'){
      e.preventDefault();
      if(commandHistory.length && historyIndex < commandHistory.length-1){
        historyIndex++; cliInput.value = commandHistory[historyIndex];
      }
    }
    else if(e.key==='ArrowDown'){
      e.preventDefault();
      if(historyIndex>0){ historyIndex--; cliInput.value = commandHistory[historyIndex]; }
      else { historyIndex=-1; cliInput.value=''; }
    }
    else if(e.key==='Tab'){
      e.preventDefault();
      const val = cliInput.value.trim();
      const [c, ...r] = val.split(/\s+/);
      if(r.length===0){
        const match = COMMAND_NAMES.filter(n=>n.startsWith(c));
        if(match.length===1){ cliInput.value = match[0] + ' '; }
        else if(match.length>1){ hintEl.textContent = match.join('  '); setTimeout(()=> hintEl.textContent='',1200); }
      }
    }
  });
  cliInput.addEventListener('input', ()=> { hintEl.textContent=''; });
}

/* startup: iniciamos solo la animación del tren (arrancamos en escritorio) */
let preloadedWallpaperLoaded = false;
async function startup(){
  initTrain();
  // intentamos pre-cargar linux.jpg; si carga, aplicamos wallpaper + sincronizamos colores
  try {
    const ok = await preloadImage('linux.jpg', 4000);
    preloadedWallpaperLoaded = !!ok;
  } catch(e) {
    preloadedWallpaperLoaded = false;
  }
  applyTerminalColorsToDesktop(preloadedWallpaperLoaded);
}
startup();

/* focus & shortcuts */
document.addEventListener('keydown', (e)=>{
  if(e.key==='`'){ trainSpeed = trainSpeed ? 0 : 0.38; printText(`Toggle train: ${trainSpeed? 'running':'stopped'}`); }
});

/* intento de foco si la terminal está visible */
try { if(!terminalWindow || !terminalWindow.classList.contains('hidden')) cliInput && cliInput.focus(); } catch(e){}

/* ---------- Topbar clock ---------- */
const tbClock = document.getElementById('tbClock');
function refreshClock(){
  const d = new Date();
  const hh = String(d.getHours()).padStart(2,'0');
  const mm = String(d.getMinutes()).padStart(2,'0');
  tbClock && (tbClock.textContent = `${hh}:${mm}`);
}
setInterval(refreshClock, 1000);
refreshClock();

/* ---------- FORCE SCROLL TOP ON FULL LOAD ---------- */
window.addEventListener('load', () => {
  try { window.scrollTo(0, 0); } catch(e){}
  try {
    const asciiBlock = document.querySelector('.ascii');
    if(asciiBlock){ asciiBlock.scrollTop = 0; asciiBlock.scrollLeft = 0; }
  } catch(e){}
  try { if(outputArea) outputArea.scrollTop = 0; } catch(e){}
});
