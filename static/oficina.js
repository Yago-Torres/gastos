/* Oficina (el aparato de invest): el pixel art. Fuente: ~/estilo/oficina.js; aplica.sh lo copia a cada app y calma.js
   lo carga solo cuando el aparato es «oficina» (con los demás no se baja). Viene del comité de invest
   (~/invest/static/oficina.js): los mismos muñecos, mesas y paletas, con el día y la noche del sol de verdad.
   - La franja (solo en Hoy, si hay #habitos): cada hábito es un trabajador en su mesa. Mientras está pendiente teclea;
     hecho (o «al día»), deja el papel y una banderita y se va a casa. El de la derecha eres tú: se relaja cuando
     todos se han ido. Lee el estado del DOM de Hoy (filas .fila con aria-pressed), así que sigue a lo que marques.
   - Los becarios (todas las páginas, en la esquina; en el móvil no): pasean, toman café, se duermen y sueltan
     tonterías o precios inventados (de cosas o de tickers falsos: nunca precios de valores reales), y en Hoy, tus datos.
   Si cambias de aparato en Ajustes, todo se quita (escucha «calma-tema»). Dibujado a mano en <canvas>, sin imágenes. */
(() => {
  if (window.oficina) return;
  const raiz = document.documentElement;
  const activa = () => raiz.dataset.aparato === "oficina";
  const quieto = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- paletas, el sol y los muñecos ----------
  const PALETAS = {
    azul: {pared: "#5b5f7a", zocalo: "#4e5169", suelo: "#6b6058", suelo2: "#645a52", muro: "#3e4055", marco: "#5d5a68", cielo: "#3b4a86", cielo2: "#c77d8f", nube: "#e6d6e0",
      mesa: "#8a6143", mesa2: "#6a4630", monitor: "#1e2127", apagada: "#363c47", luz: "#86ecff", luz2: "#dcfaff", papel: "#f1f1f5", tinta: "#262a30"},
    dorada: {pared: "#f1e1c4", zocalo: "#dccaa4", suelo: "#e2c79c", suelo2: "#d9bc90", muro: "#bea684", marco: "#8f7b5f", cielo: "#f7c37c", cielo2: "#fbe0a8", nube: "#fff1d6",
      mesa: "#a3734b", mesa2: "#7d5535", monitor: "#2b2f36", apagada: "#4a5260", luz: "#7fe3ff", luz2: "#d2f7ff", papel: "#ffffff", tinta: "#30343b"},
    atardecer: {pared: "#efdfca", zocalo: "#d8c6aa", suelo: "#dcc3a0", suelo2: "#d3b994", muro: "#b8a284", marco: "#8c7a62", cielo: "#f4a261", cielo2: "#f6c98b", nube: "#ffe1b8",
      mesa: "#a3734b", mesa2: "#7d5535", monitor: "#2b2f36", apagada: "#4a5260", luz: "#7fe3ff", luz2: "#d2f7ff", papel: "#ffffff", tinta: "#30343b"},
    dia: {pared: "#ebe4d2", zocalo: "#d3c9b0", suelo: "#dcc9a6", suelo2: "#d4c09a", muro: "#b9ab8b", marco: "#8c8068", cielo: "#a9d8f5", nube: "#ffffff",
      mesa: "#a3734b", mesa2: "#7d5535", monitor: "#2b2f36", apagada: "#4a5260", luz: "#7fe3ff", luz2: "#d2f7ff", papel: "#ffffff", tinta: "#30343b"},
    noche: {pared: "#2c2e3d", zocalo: "#23242f", suelo: "#3b3431", suelo2: "#36302d", muro: "#1c1d26", marco: "#4d4a58", cielo: "#141a3a", nube: "#e8e6c8",
      mesa: "#73513a", mesa2: "#56392a", monitor: "#16181d", apagada: "#2d333d", luz: "#8ff0ff", luz2: "#e3fbff", papel: "#e9e9ef", tinta: "#1f2228"}};
  const PELO = ["#2b1d14", "#5a3a1e", "#c08a3e", "#1a1a1a", "#8b4a2b", "#d9c27a", "#6d6d6d", "#a33b2b"];
  const PIEL = ["#f2d0b1", "#e0b18f", "#c68c62", "#8d5a3b", "#f6dcc4"];
  const CAMISA = ["#2a78d6", "#8b5cf6", "#eb6834", "#0e9bb5", "#d08a2e", "#64748b"];
  const hash = t => [...t].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);

  // la luz del día según la altura real del sol en España (40,4° N, 3,7° O; declinación y ecuación del tiempo: minutos de
  // error): la paleta se mezcla entre noche cerrada, hora azul, amanecer o atardecer, hora dorada y pleno día, así que
  // cambia poco a poco a lo largo de las franjas del día. Además: noche (estrellas y luna), horizonte (la franja de color
  // sobre el horizonte), solBajo (el sol asomando) y lamparas (0–1: los flexos se van encendiendo al oscurecer).
  function altura(d = new Date()) {
    const n = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5), rad = Math.PI / 180;
    const decl = 23.44 * rad * Math.sin(2 * Math.PI * (284 + n) / 365);
    const B = 2 * Math.PI * (n - 81) / 364, eot = (9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B)) / 60;
    const mediodia = 12 + 3.7 / 15 - eot - d.getTimezoneOffset() / 60, lat = 40.4 * rad;
    const ang = (d.getHours() + d.getMinutes() / 60 - mediodia) * 15 * rad;
    return Math.asin(Math.sin(lat) * Math.sin(decl) + Math.cos(lat) * Math.cos(decl) * Math.cos(ang)) / rad;
  }
  function luz(d = new Date()) {
    const e = altura(d), K = [[-18, PALETAS.noche], [-7, PALETAS.azul], [-1, PALETAS.atardecer], [7, PALETAS.dorada], [22, PALETAS.dia]];
    const hex = (a, b, f) => {
      const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16), c = s => Math.round(((x >> s) & 255) * (1 - f) + ((y >> s) & 255) * f);
      return "#" + ((1 << 24) | (c(16) << 16) | (c(8) << 8) | c(0)).toString(16).slice(1);
    };
    const i = K.findIndex(([x]) => e < x), [x0, a] = K[Math.max(0, i - 1)], [x1, b] = K[i < 0 ? K.length - 1 : i];
    const f = i <= 0 ? (i === 0 ? 0 : 1) : (e - x0) / (x1 - x0), P = {};
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) P[k] = hex(a[k] || a.cielo, b[k] || b.cielo, f);
    return Object.assign(P, {altura: e, noche: e < -7, horizonte: e > -8 && e < 10, solBajo: e > -1.5 && e < 9,
      lamparas: Math.max(0, Math.min(1, (4 - e) / 12))});
  }

  // un muñeco de 8×10 visto de frente: estado «teclea» (manos que se mueven), «quieto» o «duerme»
  function muneco(g, x, y, semilla, estado, t, extra = {}) {
    const pelo = extra.pelo || PELO[semilla % PELO.length], piel = extra.piel || PIEL[(semilla >>> 3) % PIEL.length], camisa = extra.camisa || CAMISA[(semilla >>> 5) % CAMISA.length];
    g.fillStyle = pelo; g.fillRect(x + 2, y, 4, 1); g.fillRect(x + 1, y + 1, 6, 1); g.fillRect(x + 1, y + 2, 1, 2); g.fillRect(x + 6, y + 2, 1, 2);
    if (semilla % 3 === 0) { g.fillRect(x + 1, y + 4, 1, 1); g.fillRect(x + 6, y + 4, 1, 1); }
    g.fillStyle = piel; g.fillRect(x + 2, y + 2, 4, 3); g.fillRect(x + 3, y + 5, 2, 1);
    const cerrados = estado === "duerme" || (t + semilla * 7) % 37 === 0;
    g.fillStyle = cerrados ? piel : "#222"; g.fillRect(x + 3, y + 3, 1, 1); g.fillRect(x + 5, y + 3, 1, 1);
    if (estado === "duerme") { g.fillStyle = "#222"; g.fillRect(x + 3, y + 4, 1, 1); g.fillRect(x + 5, y + 4, 1, 1); }
    g.fillStyle = camisa; g.fillRect(x + 1, y + 6, 6, 4);
    g.fillStyle = "#ffffff"; g.fillRect(x + 3, y + 6, 2, 1);
    if (extra.corbata) { g.fillStyle = "#30343b"; g.fillRect(x + 4, y + 7, 1, 2); }
    g.fillStyle = piel;
    if (estado === "teclea") { const f = (t + semilla) % 2; g.fillRect(x + f, y + 8, 1, 1); g.fillRect(x + 6 + f, y + 8, 1, 1); }
    else { g.fillRect(x + 1, y + 8, 1, 1); g.fillRect(x + 6, y + 8, 1, 1); }
    return piel;
  }

  // la mesa delante del muñeco, con su pantalla (encendida si teclea), el papel y la banderita de lo hecho
  function mesa(g, P, x, y, que, t, semilla, conPantalla = true, planta = false) {
    const mx = x - 3, my = y + 9, ancho = 15;
    if (conPantalla) {
      g.fillStyle = P.monitor; g.fillRect(x + 8, y + 3, 6, 5); g.fillRect(x + 10, y + 8, 2, 1);
      g.fillStyle = que === "teclea" ? ((t + semilla) % 4 < 2 ? P.luz : P.luz2) : P.apagada; g.fillRect(x + 9, y + 4, 4, 3);
      if (que === "teclea") { g.fillStyle = P.monitor; g.fillRect(x + 9, y + 4 + ((t + semilla) % 3), (t % 3) + 2, 1); }
    }
    g.fillStyle = P.mesa; g.fillRect(mx, my, ancho, 2);
    g.fillStyle = P.mesa2; g.fillRect(mx, my + 2, ancho, 4); g.fillRect(mx + 1, my + 6, 1, 2); g.fillRect(mx + ancho - 2, my + 6, 1, 2);
    if (que === "hecho") {
      g.fillStyle = P.papel; g.fillRect(x + 1, my - 1, 4, 1); g.fillStyle = P.tinta; g.fillRect(x + 2, my - 1, 2, 1);
      g.fillStyle = "#8a8f98"; g.fillRect(mx + ancho - 2, my - 5, 1, 5); g.fillStyle = "#0a9f5a"; g.fillRect(mx + ancho - 5, my - 5, 3, 2);
    }
    if (planta) { g.fillStyle = "#3e8e4e"; g.fillRect(mx + ancho + 1, my - 6, 4, 5); g.fillRect(mx + ancho, my - 8, 2, 3); g.fillStyle = "#9a5b3a"; g.fillRect(mx + ancho + 1, my - 1, 4, 4); }
  }

  function lienzo(w, h, k) {
    const c = document.createElement("canvas");
    c.width = w * k; c.height = h * k; c.style.width = w * k + "px"; c.style.height = h * k + "px";
    const g = c.getContext("2d"); g.imageSmoothingEnabled = false;
    return [c, g];
  }

  // ---------- la franja de Hoy: tu equipo de hábitos ----------
  let franja = null;
  function montaFranja() {
    const app = document.querySelector(".app"), lista = document.getElementById("habitos");
    if (!app || !lista || franja) return;
    const H = 46, ancho = app.clientWidth || 900;
    const caja = document.createElement("div"); caja.className = "of-franja"; caja.setAttribute("role", "img");
    const k = Math.max(2, Math.min(3, Math.floor(ancho / 230)));
    const W = Math.max(230, Math.floor((ancho - 2) / k));   // a todo el ancho: más ventanas, no franjas lisas
    const [c, g] = lienzo(W, H, k);
    const pie = document.createElement("span"); pie.className = "of-pie"; pie.textContent = "Tus hábitos son tu equipo: cuando acabas uno, su mesa se va a casa";
    caja.title = pie.textContent;   // en el móvil el pie no cabe (oficina.css lo oculta): queda aquí
    caja.append(c, pie);
    const cab = app.querySelector("header.top");
    cab ? cab.after(caja) : app.prepend(caja);
    let t = 0, botones = [];
    // los de hoy (fuera los «sin planificar» del desplegable); el texto de la fila va pegado («Limpiarhecho · hasta…»)
    const cabe = Math.max(4, Math.floor((W - 50) / 21));
    const leer = () => [...lista.querySelectorAll(".fila")].filter(f => !f.closest("details")).slice(0, cabe).map(f => ({
      nom: (f.querySelector(".nom")?.textContent || "").trim(), hecho: f.getAttribute("aria-pressed") === "true" || /hecho|al día/.test(f.textContent)}));
    const pinta = () => {
      const P = luz(), hs = leer(), todos = hs.length > 0 && hs.every(h => h.hecho);
      caja.classList.toggle("noche", P.lamparas > .5); caja.style.setProperty("--of-suelo", P.suelo2);
      g.setTransform(k, 0, 0, k, 0, 0);
      g.fillStyle = P.suelo; g.fillRect(0, 0, W, H);
      for (let y = 14; y < H; y += 6) for (let x = (y / 6) % 2 ? 0 : 6; x < W; x += 12) { g.fillStyle = P.suelo2; g.fillRect(x, y, 6, 6); }
      g.fillStyle = P.pared; g.fillRect(0, 0, W, 12); g.fillStyle = P.zocalo; g.fillRect(0, 12, W, 2);
      for (let x = 14; x < W - 44; x += 48) {   // ventanas: nubes de día, sol bajo al amanecer y al atardecer, estrellas de noche
        g.fillStyle = P.marco; g.fillRect(x - 1, 2, 16, 9); g.fillStyle = P.cielo; g.fillRect(x, 3, 14, 7);
        if (P.horizonte) { g.fillStyle = P.cielo2; g.fillRect(x, 7, 14, 3); if (P.solBajo) { g.fillStyle = "#ffd166"; g.fillRect(x + 9, 7, 2, 2); } }
        g.fillStyle = P.nube;
        if (P.noche) { g.fillRect(x + 3, 5, 1, 1); g.fillRect(x + 10, 7, 1, 1); if ((t + x) % 16 < 9) g.fillRect(x + 12, 4, 1, 1); }
        else g.fillRect(x + (Math.floor(t / 6) + x) % 11, 5, 3, 1);
        g.fillStyle = P.marco; g.fillRect(x + 7, 3, 1, 7);
      }
      if (P.lamparas > 0) for (let i = 0; i < hs.length; i++) if (!hs[i].hecho) {   // flexos en las mesas con gente: se encienden al oscurecer
        const x = 8 + i * 21; g.fillStyle = "#ffd27a";
        for (const [r, al] of [[9, .05], [7, .07], [5, .09]]) { g.globalAlpha = al * P.lamparas; g.fillRect(x + 4 - r, 24 - r, r * 2, r * 2); }
        g.globalAlpha = 1;
      }
      hs.forEach((h, i) => {
        const x = 8 + i * 21, s = hash(h.nom || String(i));
        if (!h.hecho) muneco(g, x, 18, s, "teclea", t);
        mesa(g, P, x, 18, h.hecho ? "hecho" : "teclea", t, s);
      });
      // tu despacho, a la derecha
      g.fillStyle = P.muro; g.fillRect(W - 36, 0, 2, 14); g.fillRect(W - 36, 31, 2, H - 31);
      muneco(g, W - 24, 18, 99, todos ? "duerme" : "quieto", t, {corbata: true, camisa: "#64748b"});
      mesa(g, P, W - 24, 18, todos ? "hecho" : "quieto", t, 99, true, true);
      if (todos) { g.fillStyle = "#8a8f98"; const z = (t >> 1) % 8; g.fillRect(W - 14 + (z >> 2), 16 - z, 2, 1); }
      g.setTransform(1, 0, 0, 1, 0, 0);
      // quién es quién (para leerlo con el ratón o el lector de pantalla)
      const firma = hs.map(h => h.nom + h.hecho).join("|");
      if (firma !== caja.dataset.firma) {
        caja.dataset.firma = firma;
        botones.forEach(b => b.remove()); botones = [];
        hs.forEach((h, i) => {
          const b = document.createElement("span"); b.className = "of-quien";
          Object.assign(b.style, {left: `calc(50% - ${W * k / 2}px + ${(5 + i * 21) * k}px)`, top: 15 * k + "px", width: 16 * k + "px", height: 18 * k + "px"});
          b.title = `${h.nom}: ${h.hecho ? "hecho, se ha ido a casa" : "pendiente, trabajando"}`;
          caja.append(b); botones.push(b);
        });
        caja.setAttribute("aria-label", `Tu equipo de hábitos: ${hs.filter(h => !h.hecho).length} trabajando y ${hs.filter(h => h.hecho).length} ya en casa`);
      }
    };
    pinta();
    const reloj = setInterval(() => {
      if (!document.body.contains(caja)) return clearInterval(reloj);
      if (document.hidden) return;
      t++; pinta();
    }, quieto() ? 1000 : 150);
    franja = caja;
  }

  // ---------- los becarios de la esquina ----------
  const FRASES = ["hfgnc... nose nose", "nose nose nose", "¿es viernes?", "brrr", "¿quién tiene mi grapadora?", "mmm... café", "zzz", "¿eh?",
    "nada, nada", "esto ya está descontado", "la línea sube", "bfff", "vale pero ¿por qué?", "primero café", "*mueve papeles*", "grblx...",
    "¿comemos?", "bip bup", "mmm.", "¡diversifica!", "¿y si no?", "hoy sí que sí", "mañana empiezo", "uf, qué sueño"];
  const COSAS = [["café", 1.2], ["plátanos/kg", .89], ["chicle", .5], ["pizza", 9.9], ["patito de goma", 3.5], ["cruasán", 1.6], ["grapadora", 7.2], ["una siesta", .01],
    ["DUCK", 42], ["BNNA", 13.37], ["SNAK", 4.2], ["MEOW", 88.8], ["NAP", .99], ["CAFE", 21.5], ["BLOOP", 6.66]];
  const euros = p => p.toLocaleString("es-ES", {minimumFractionDigits: 2, maximumFractionDigits: 2}) + " €";
  function frase() {
    const datos = [];   // en Hoy, de vez en cuando comentan tus cifras
    const d = id => (document.getElementById(id)?.textContent || "").trim();
    if (d("l-hab") && d("l-hab") !== "—") datos.push(`hábitos ${d("l-hab")}... el jefe mira`, `${d("l-hab")}, hfgnc...`);
    if (d("pasos") && d("pasos") !== "—") datos.push(`${d("pasos")} pasos, nose nose`);
    if (d("sueno") && d("sueno") !== "—") datos.push(`durmió ${d("sueno")} zzz`);
    if (datos.length && Math.random() < .25) return datos[Math.floor(Math.random() * datos.length)];
    if (Math.random() < .4) return sinsentido();
    if (Math.random() < .45) {
      const [que, base] = COSAS[Math.floor(Math.random() * COSAS.length)];
      const p = base * (.7 + Math.random() * .7), c = Math.random() * 9 - 4.5;
      return que === que.toUpperCase() ? `${que} ${euros(p)} ${c >= 0 ? "▲" : "▼"}${Math.abs(c).toFixed(1).replace(".", ",")} %` : `${que} ${euros(p)}`;
    }
    return FRASES[Math.floor(Math.random() * FRASES.length)];
  }

  let becarios = null;
  function montaBecarios() {
    if (becarios) return;
    const W = 62, H = 40, k = innerHeight >= 900 ? 3 : 2;
    const caja = document.createElement("div"); caja.className = "of-becarios"; caja.setAttribute("aria-hidden", "true");
    const [c, g] = lienzo(W, H, k); caja.append(c); document.body.append(caja);
    const puntos = [6, 27, 47];   // planta, pantalla, cafetera
    const gente = [{s: 11, x: 13, y: 17, sentado: true, que: "teclea", hasta: 60},
      {s: 23, x: 30, y: 21, destino: 47, que: "anda", hasta: 0}, {s: 47, x: 40, y: 21, destino: 6, que: "anda", hasta: 0}];
    const grafica = Array.from({length: 18}, () => 4);
    let t = 0, P = luz();
    const habla = (p, texto) => {
      if (caja.querySelector(".of-globo")) return;   // de uno en uno: dos a la vez se pisan
      const b = document.createElement("span"); b.className = "of-globo"; b.textContent = texto;
      b.style.right = Math.max(0, (W - p.x - 10) * k) + "px"; b.style.bottom = (H - p.y + 2) * k + "px";
      caja.append(b); setTimeout(() => b.remove(), 3600);
    };
    const decide = p => {
      if (p.sentado) { p.que = Math.random() < .2 ? "duerme" : "teclea"; p.hasta = t + 30 + Math.floor(Math.random() * 60); return; }
      const otro = gente.find(q => q !== p && !q.sentado);
      if (p.que === "anda") {
        p.que = Math.abs(p.x - 47) < 3 ? "cafe" : Math.abs(p.x - otro.x) < 10 ? "charla" : "mira";
        p.hasta = t + 18 + Math.floor(Math.random() * 40);
      } else if (Math.random() < .15 && Math.abs(p.x - otro.x) > 12) { p.que = "anda"; p.destino = otro.x + (otro.x > p.x ? -9 : 9); }
      else { p.que = "anda"; p.destino = puntos[Math.floor(Math.random() * 3)] + Math.floor(Math.random() * 5 - 2); }
    };
    const sombra = (x, w) => { g.fillStyle = "rgba(0,0,0,.16)"; g.fillRect(x + 1, 34, w - 2, 1); g.fillRect(x, 35, w, 1); };
    const pinta = () => {
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.setTransform(k, 0, 0, k, 0, 0);
      // sin suelo: pantalla de pie con una gráfica que no significa nada, planta y cafetera, cada cosa con su sombra
      g.fillStyle = P.monitor; g.fillRect(19, 4, 20, 11); g.fillStyle = "#11161c"; g.fillRect(20, 5, 18, 9);
      grafica.forEach((v, i) => { if (i) { const a = grafica[i - 1]; g.fillStyle = v <= a ? "#2fd17a" : "#ff5d62"; g.fillRect(20 + i, 5 + Math.min(a, v), 1, Math.abs(a - v) + 1); } });
      g.fillStyle = P.monitor; g.fillRect(28, 15, 2, 19); g.fillRect(24, 33, 10, 1);
      g.fillStyle = "#3e8e4e"; g.fillRect(3, 22, 5, 7); g.fillRect(2, 20, 2, 3); g.fillRect(7, 19, 2, 4); g.fillStyle = "#9a5b3a"; g.fillRect(3, 29, 5, 5);
      g.fillStyle = "#6b6f78"; g.fillRect(50, 20, 8, 14); g.fillStyle = "#454950"; g.fillRect(51, 25, 6, 4); g.fillStyle = t % 10 < 5 ? "#ff5d62" : "#7a2a2c"; g.fillRect(56, 22, 1, 1);
      sombra(2, 7); sombra(23, 12); sombra(49, 10); sombra(9, 17);
      for (const p of gente) {
        if (p.sentado) {
          muneco(g, p.x, p.y, p.s, p.que === "duerme" ? "duerme" : "teclea", t);
          if (p.que === "duerme") { g.fillStyle = "#8a8f98"; const z = (t >> 1) % 8; g.fillRect(p.x + 8 + (z >> 2), p.y - z, 2, 1); }
          mesa(g, P, p.x, p.y, p.que === "teclea" ? "teclea" : "quieto", t, p.s);
          continue;
        }
        sombra(p.x, 8);
        muneco(g, p.x, p.y, p.s, "quieto", t);
        g.fillStyle = "#3b3f4a"; g.fillRect(p.x + 2, p.y + 10, 4, 2);   // piernas que andan
        const paso = p.que === "anda" ? (t >> 1) % 2 : 0;
        g.fillRect(p.x + 2, p.y + 12, 1, paso ? 1 : 2); g.fillRect(p.x + 5, p.y + 12, 1, paso ? 2 : 1);
        if (p.que === "cafe") { g.fillStyle = "#ffffff"; g.fillRect(p.x + 6, p.y + 7, 2, 2); if (t % 6 < 3) { g.fillStyle = "#c9c9c9"; g.fillRect(p.x + 7, p.y + 5, 1, 1); } }
        if (p.que === "charla" && t % 8 < 4) { g.fillStyle = PIEL[(p.s >>> 3) % PIEL.length]; g.fillRect(p.x + 7, p.y + 6, 1, 1); }
      }
    };
    pinta();
    const reloj = setInterval(() => {
      if (!document.body.contains(caja)) return clearInterval(reloj);
      if (document.hidden || !caja.getClientRects().length) return;   // sin gastar si no se ve (offsetParent es null en un fixed: no vale)
      t++;
      if (t % 50 === 0) P = luz();
      if (t % 3 === 0) { grafica.shift(); grafica.push(Math.max(0, Math.min(8, grafica[grafica.length - 1] + Math.round(Math.random() * 4 - 2)))); }
      for (const p of gente) {
        if (p.que === "anda") { if (p.x === p.destino) decide(p); else if (t % 2 === 0) p.x += Math.sign(p.destino - p.x); }
        else if (t >= p.hasta) decide(p);
      }
      if (Math.random() < .025) { const p = gente[Math.floor(Math.random() * 3)]; habla(p, p.que === "duerme" ? "zzz..." : frase()); }
      pinta();
    }, quieto() ? 700 : 160);
    becarios = caja;
  }


  // ---------- el sinsentido: «nose sakdfjl», «bla bla bla», «yoqsé» (lo pidió Yago para todos) ----------
  const TECLAS = "asdfghjklñqwertyuiopzxcvbnm";
  const machaca = () => Array.from({length: 4 + Math.floor(Math.random() * 5)}, () => TECLAS[Math.floor(Math.random() * TECLAS.length)]).join("");
  const azar = a => a[Math.floor(Math.random() * a.length)];
  function sinsentido() {
    return azar([`nose ${machaca()}`, "bla bla bla", "yoqsé", "yoqse yoqse", `${machaca()}...`, "mmmh... nose", `bla bla ${machaca()}`,
      "ehhh... yoqsé", "nosé nosé nosé", `hfgnc... ${machaca()}`, "tururú", "pfff... bla", `${machaca()} ${machaca()}`, "bla... bla... ¿bla?"]);
  }

  // ---------- el personaje de la oficina (arriba a la derecha, en vez del fantasma) ----------
  // Ajustes → Apariencia → Personaje de la oficina (apariencia.oficinista, y sus colores of_piel, of_pelo, of_ropa): sin
  // habitación, en una mesita flotante con su sombra, haciendo lo suyo. Catorce: gato, perro, robot, técnico, fontanero,
  // inversor, cocinera, astronauta, médica, pintora, DJ, jardinera, programadora y científica. Hablan en un globo a su
  // izquierda (saludo, tu día con /api/fantasma, sus frases, mucho sinsentido y algún precio). Tocarlo: te mira y habla (si
  // insistes, protesta). Celebra cuando el fantasma se alegra (fantasma.reacciona) y a veces comenta lo que marcas.
  const GEN = [["cafe", 34], ["mira", 18], ["salta", 10], ["saluda", 14]];   // lo que hacen todos
  const PERSONAJES = {
    gato: {tipo: "gato", pelo: "#E39B4B", acc: [["teclea", 70], ["boli", 30], ["lame", 22], ["estira", 14], ["duerme", 90]],
      frases: ["miau", "¿eso es un ratón?", "prrr", "el teclado está calentito", "¿hay atún?", "*tira el boli*"], celebra: ["¡eso es! purr", "¡miau! (de alegría)"],
      protesta: "¡vale ya! ¡que soy un gato, no un botón!", sufijo: ", miau"},
    perro: {tipo: "perro", pelo: "#8B4A2B", acc: [["teclea", 50], ["jadea", 30], ["cola", 30], ["duerme", 60]],
      frases: ["¡guau!", "¿paseo? ¿PASEO?", "¿me das una galleta?", "he traído el palo", "buen chico, ¿yo?"], celebra: ["¡GUAU GUAU!", "¡bien bien bien!"],
      protesta: "¡guau! (con cariño, pero para ya)", sufijo: ", guau"},
    robot: {tipo: "robot", ropa: "#64748B", acc: [["procesa", 60], ["teclea", 40], ["escanea", 30]],
      frases: ["bip bup", "procesando... nose", "ERROR 404: ganas no encontradas", "01101000 01101111 01101100 01100001", "batería al 3 %"],
      celebra: ["OBJETIVO CUMPLIDO", "bip bip ¡bien!"], protesta: "AVISO: DEMASIADOS TOQUES"},
    tecnico: {ropa: "#2A78D6", acc: [["arregla", 60], ["rasca", 20], ["reinicia", 30]],
      frases: ["¿has probado a apagarlo y encenderlo?", "eso es cosa del DNS... nose", "en mi máquina funciona", "le falta RAM, fijo"],
      celebra: ["¡arreglado!", "¡compila!"], protesta: "¡no me toques que estoy con el cableado!"},
    fontanero: {ropa: "#55606E", acc: [["aprieta", 60], ["gotea", 40], ["seca", 20]],
      frases: ["esto gotea, bla bla", "la junta, que está pasada", "son 60 € la salida, yoqsé", "esto lo hizo el anterior"],
      celebra: ["¡ni una gota!", "eso ya no gotea"], protesta: "¡cuidado, que tengo la llave en la mano!"},
    inversor: {ropa: "#1F2937", corbata: true, acc: [["grafica", 60], ["llama", 40], ["periodico", 30]],
      frases: ["compra... no, vende... nose", "esto ya está descontado", "a largo plazo, bla bla", "bla bla dividendos"],
      celebra: ["¡en verde!", "buen trade"], protesta: "¡ahora no, que abre el mercado!"},
    cocinera: {ropa: "#F2F2F2", acc: [["saltea", 60], ["prueba", 24]],
      frases: ["¡oído cocina!", "le falta sal... nose", "esto lleva su tiempo, bla bla", "¿quién quiere tortilla?"],
      celebra: ["¡marchando!", "¡de chuparse los dedos!"], protesta: "¡fuera de mi cocina!"},
    astronauta: {ropa: "#F2F2F2", acc: [["flota", 70]],
      frases: ["Houston, bla bla", "aquí no hay gravedad... ni ganas", "veo la Tierra desde aquí, yoqsé", "un pequeño paso... nose"],
      celebra: ["¡despegamos!", "¡misión cumplida!"], protesta: "¡que me sacas de órbita!"},
    medica: {ropa: "#F2F2F2", acc: [["ausculta", 50], ["escribe", 40]],
      frases: ["respire hondo... bla bla", "eso no es nada, nose", "beba agua, ¿eh?", "le receto dormir más"],
      celebra: ["¡pulso perfecto!", "¡de alta!"], protesta: "¡que le tengo que tomar la tensión!"},
    pintora: {ropa: "#C94F3D", acc: [["pinta", 70], ["mira", 20]],
      frases: ["es arte abstracto, nose", "le falta azul... bla bla", "¡no toques, que está fresco!", "mi época azul, yoqsé"],
      celebra: ["¡obra maestra!", "¡a la exposición!"], protesta: "¡me vas a manchar el lienzo!"},
    dj: {ropa: "#1A1A1A", acc: [["pincha", 80]],
      frases: ["¡que suba ese bajo!", "pum pum pum... nose", "la siguiente es un temazo", "bla bla, más volumen"],
      celebra: ["¡SUELTA EL DROP!", "¡arriba esas manos!"], protesta: "¡que se me raya el disco!"},
    jardinera: {ropa: "#3E8E4E", acc: [["riega", 50], ["poda", 30]],
      frases: ["las plantas también sienten, yoqsé", "esto crece solo... bla bla", "más agua, menos prisa", "¿quién ha pisado el césped?"],
      celebra: ["¡ha florecido!", "¡qué verde está todo!"], protesta: "¡cuidado con mis tomateras!"},
    programadora: {ropa: "#8B5CF6", acc: [["teclea", 70], ["piensa", 30]],
      frases: ["funciona y no sé por qué", "es un bug, no una feature... nose", "git push --force (es broma)", "falta un punto y coma, bla bla"],
      celebra: ["¡todos los tests en verde!", "¡a producción!"], protesta: "¡que pierdo el hilo del código!"},
    cientifica: {ropa: "#F2F2F2", acc: [["mezcla", 60], ["apunta", 30]],
      frases: ["hipótesis: bla bla", "no lo toques, que explota (es broma... nose)", "los datos no mienten, yoqsé", "esto es ciencia"],
      celebra: ["¡eureka!", "¡reacción perfecta!"], protesta: "¡no toques el matraz!"},
  };
  const PRECIOS_M = [["atún", 2.4], ["un hueso", 1.2], ["una junta", 3.1], ["un cable HDMI", 9.9], ["un lienzo", 14.5], ["una caja de cartón", 0],
    ["MIAU", 9.99], ["GRIFO", 14.5], ["BLABLA", 31.4], ["NOSE", 0.42], ["PIXEL", 8.08]];
  let mascota = null;
  const firmaDe = ap => [ap.oficinista || "gato", ap.of_piel || "", ap.of_pelo || "", ap.of_ropa || ""].join("|");
  function montaMascota(ap) {
    const cab = document.querySelector("header.top");
    if (!cab || mascota) return;
    const yo = PERSONAJES[ap.oficinista] ? ap.oficinista : "gato", C = PERSONAJES[yo], tipo = C.tipo || "humano";
    const piel = ap.of_piel || null, pelo = ap.of_pelo || C.pelo || null, ropa = ap.of_ropa || C.ropa || "#2A78D6";
    const W = 46, H = 32, k = innerWidth >= 1100 ? 3 : 2;   // en el ordenador, más grande
    const caja = document.createElement("div"); caja.className = "of-gato"; caja.tabIndex = 0; caja.setAttribute("role", "button");
    caja.dataset.quien = yo;
    caja.setAttribute("aria-label", `El personaje de la oficina: tócalo y te dice algo`);
    const [c, g] = lienzo(W, H, k); caja.append(c); cab.append(caja);
    let t = 0, P = luz(), que = C.acc[0][0], hasta = 40, boli = null, datos = null, ultimoGlobo = 0, gotas = 0, sube = true, lienzoP = [];
    const grafica = Array.from({length: 12}, () => 3);
    const di = (texto, ms = 4200) => {
      caja.querySelector(".of-globo")?.remove();
      const b = document.createElement("span"); b.className = "of-globo"; b.textContent = texto;
      b.style.animationDuration = ms + "ms";
      caja.append(b); ultimoGlobo = Date.now(); setTimeout(() => b.remove(), ms);
    };
    const precio = () => {
      const [cosa, base] = azar(PRECIOS_M);
      if (!base) return `${cosa}: 0,00 € (la mejor inversión)`;
      const v = (base * (.7 + Math.random() * .7)).toLocaleString("es-ES", {minimumFractionDigits: 2, maximumFractionDigits: 2}) + " €";
      const ch = Math.random() * 9 - 4.5;
      return cosa === cosa.toUpperCase() ? `${cosa} ${v} ${ch >= 0 ? "▲" : "▼"}${Math.abs(ch).toFixed(1).replace(".", ",")} %` : `${cosa} ${v}`;
    };
    const delDia = () => {
      const f = [], h = new Date().getHours(), s = C.sufijo || "";
      f.push(h < 6 ? `¿qué haces despierto?${s}` : h < 13 ? `buenos días${s}` : h < 20 ? `buenas tardes${s}` : "buenas noches... zzz");
      if (!datos) return f;
      const hs = datos.habitos || [], faltan = hs.filter(x => x.plan && !x.hecho).length, hechos = hs.filter(x => x.hecho).length;
      if (faltan) f.push(`te quedan ${faltan} planificados, ¿vamos?`, `${faltan} por hacer... bla bla, yo vigilo`);
      else if (hs.some(x => x.plan || x.hecho)) f.push("¡todo lo de hoy hecho! me tomo un descanso", "día redondo, yoqsé");
      if (hechos) f.push(`${hechos} hábitos hechos hoy, eso es`);
      for (const a of (datos.ayer || []).slice(0, 2)) f.push(`ayer se quedó «${a.n}» sin hacer... nose`);
      if ((datos.sin_venir || 0) >= 2) f.push("¡cuánto tiempo! te eché de menos");
      return f;
    };
    const charla = () => { const x = Math.random(); di(x < .4 ? sinsentido() : x < .7 ? azar(delDia()) : x < .9 ? azar(C.frases) : precio()); };
    const pideDatos = async () => {
      try { const res = await fetch("/api/fantasma", {credentials: "same-origin"}); if (res.ok) datos = await res.json(); } catch { /* sin red */ }
    };
    pideDatos();
    const cada5 = setInterval(() => { if (!document.hidden) pideDatos(); }, 5 * 60 * 1000);
    const decide = () => {
      if ((tipo === "gato" || tipo === "perro") && P.lamparas > .7 && Math.random() < .55) { que = "duerme"; hasta = t + 120; return; }
      const [n, d] = azar(Math.random() < .7 ? C.acc : GEN);
      que = n; hasta = t + d + Math.floor(Math.random() * 30);
      if (n === "boli") boli = {x: 20, y: 18, cae: 0};
      if (n === "pinta" && lienzoP.length > 30) lienzoP = [];
    };
    const reacciona = (estado) => { if (estado === "feliz") { que = "celebra"; hasta = t + 16; sube = true; di(azar(C.celebra)); } };
    const r = (a, b, w, h, col) => { g.fillStyle = col; g.fillRect(a, b, w, h); };

    // ---- los cuerpos ----
    const MESA_X = 6, MESA_Y = 21, MESA_W = 26, PX = 14, PY = 11;   // la mesita y dónde se sienta (cabeza en PY)
    const salto = () => que === "salta" || que === "celebra" ? -Math.round(Math.abs(Math.sin(t / 2.2)) * 3) : que === "flota" ? Math.round(Math.sin(t / 6) * 2) : 0;
    const animal = (x, y, perro) => {   // gato o perro de 9×9, de frente
      const pe = pelo || (perro ? "#8B4A2B" : "#E39B4B"), os = "#00000033", ba = "#F6DCC0";
      if (que === "duerme") {
        r(x, y + 5, 9, 4, pe); r(x + 1, y + 4, 7, 1, pe); r(x + 2, y + 6, 1, 2, os); r(x + 6, y + 5, 3, 1, "#222");
        const z = (t >> 1) % 8; r(x + 10 + (z >> 2), y + 2 - (z >> 1), 2, 1, "#8a8f98");
        return;
      }
      if (perro) { r(x, y + 1, 2, 4, pe); r(x + 7, y + 1, 2, 4, pe); r(x, y + 1, 2, 4, os); r(x + 7, y + 1, 2, 4, os); }   // orejas caídas
      else { r(x + 1, y, 1, 1, pe); r(x + 7, y, 1, 1, pe); r(x + 1, y + 1, 2, 1, pe); r(x + 6, y + 1, 2, 1, pe); }
      r(x + 1, y + 1, 7, 4, pe); r(x + 3, y + 1, 1, 1, os); r(x + 5, y + 1, 1, 1, os);
      const cerrados = (t * 3 + 17) % 41 === 0 || que === "lame";
      r(x + 2, y + 3, 1, 1, cerrados ? pe : "#2a2a2a"); r(x + 6, y + 3, 1, 1, cerrados ? pe : "#2a2a2a");
      r(x + 4, y + 4, 1, 1, perro ? "#222" : "#E8848A");
      if (perro && (que === "jadea" || t % 20 < 8)) r(x + 4, y + 5, 1, 2, "#E8848A");
      const largo = que === "estira" ? 2 : 0;
      r(x + 1, y + 5, 7, 3 + largo, pe); r(x + 3, y + 5, 3, 3 + largo, ba);
      const cola = perro && que === "cola" ? t % 2 : (t >> 2) % 2;
      r(x + 8, y + 6 + largo - cola, 1, 2, pe); r(x + 9, y + 4 + largo + cola, 1, 3, pe);
      if (que === "teclea") { const f = t % 2; r(x + 2, y + 7 - f, 2, 1, ba); r(x + 5, y + 6 + f, 2, 1, ba); }
      else if (que === "lame") { r(x + 3, y + 4, 2, 1, ba); if (t % 4 < 2) r(x + 4, y + 5, 1, 1, "#E8848A"); }
      else { r(x + 2, y + 8 + largo, 2, 1, ba); r(x + 5, y + 8 + largo, 2, 1, ba); }
    };
    const robot = (x, y) => {
      const ch = ropa, os = "#00000040", parpadea = que === "procesa" ? t % 2 : (t >> 3) % 2;
      r(x + 4, y - 2, 1, 2, "#8a8f98"); r(x + 3, y - 3, 3, 1, parpadea ? "#ff5d62" : "#7a2a2c");   // antena
      r(x, y, 9, 6, ch); r(x, y + 5, 9, 1, os); r(x + 1, y + 1, 7, 4, "#11161c");                    // cabeza con pantalla
      const ojo = que === "escanea" ? (t % 6) : 1;
      r(x + 1 + Math.min(5, ojo), y + 2, 1, 1, "#5ef2ff"); r(x + 3 + Math.min(4, ojo), y + 2, 1, 1, "#5ef2ff");
      r(x + 3, y + 4, 3, 1, que === "celebra" ? "#5ef2ff" : "#2a5560");
      r(x + 1, y + 6, 7, 4, ch); r(x + 3, y + 7, 3, 2, "#11161c"); r(x + 4, y + 7, 1, 1, t % 4 < 2 ? "#3ce07a" : "#1a6b3a");
      if (que === "teclea") { const f = t % 2; r(x - 1, y + 8 - f, 2, 1, "#8a8f98"); r(x + 8, y + 7 + f, 2, 1, "#8a8f98"); }
      else { r(x - 1, y + 7, 1, 3, "#8a8f98"); r(x + 9, y + 7, 1, 3, "#8a8f98"); }
    };
    const humano = (x, y) => {
      const pose = ["teclea", "arregla", "aprieta", "saltea", "pincha", "pinta", "mezcla", "escribe", "riega"].includes(que) ? "teclea" : "quieto";
      const pi = muneco(g, x, y, hash(yo), pose, t, {camisa: ropa, corbata: !!C.corbata, piel, pelo});
      // lo que llevan en la cabeza y encima
      if (yo === "tecnico") { r(x + 1, y - 1, 6, 1, "#30343b"); r(x, y + 1, 1, 3, "#30343b"); r(x + 7, y + 1, 1, 3, "#30343b"); r(x + 6, y + 4, 2, 1, "#30343b"); }
      if (yo === "fontanero") { r(x + 1, y - 1, 6, 2, "#D08A2E"); r(x + 6, y, 3, 1, "#D08A2E"); r(x + 2, y + 6, 1, 4, "#3b4552"); r(x + 5, y + 6, 1, 4, "#3b4552"); }
      if (yo === "inversor") { r(x + 1, y, 6, 1, pelo || "#1a1a1a"); r(x + 1, y + 1, 1, 1, pelo || "#1a1a1a"); }
      if (yo === "cocinera") { r(x + 1, y - 4, 6, 4, "#ffffff"); r(x, y - 5, 8, 2, "#ffffff"); r(x + 1, y - 1, 6, 1, "#dddddd"); }
      if (yo === "astronauta") { g.strokeStyle = "#9fd8ff"; g.lineWidth = 1; g.strokeRect(x - .5, y - 1.5, 9, 8); r(x + 1, y, 2, 1, "#ffffff80"); r(x + 2, y + 7, 4, 1, "#c9c9c9"); }
      if (yo === "medica") { r(x + 2, y + 6, 1, 3, "#5b6470"); r(x + 5, y + 6, 1, 3, "#5b6470"); r(x + 4, y + 9, 2, 1, "#5b6470"); }
      if (yo === "pintora") { r(x, y - 1, 8, 2, "#7a1f3d"); r(x + 6, y - 2, 2, 1, "#7a1f3d"); }
      if (yo === "dj") { r(x + 1, y - 1, 6, 1, "#222"); r(x - 1, y + 1, 2, 3, "#222"); r(x + 7, y + 1, 2, 3, "#222"); }
      if (yo === "jardinera") { r(x - 1, y - 1, 10, 1, "#E5C158"); r(x + 1, y - 2, 6, 1, "#E5C158"); r(x + 1, y - 1, 6, 1, "#c7a23a"); }
      if (yo === "programadora") { r(x, y, 1, 6, ropa); r(x + 7, y, 1, 6, ropa); r(x + 1, y - 1, 6, 1, ropa); }   // la capucha
      if (yo === "cientifica") { r(x + 1, y + 2, 6, 1, "#5b6470"); r(x + 2, y + 2, 2, 2, "#9fd8ff"); r(x + 5, y + 2, 2, 2, "#9fd8ff"); }
      // gestos
      if (que === "rasca") r(x + 6, y + (t % 4 < 2 ? 0 : 1), 1, 1, pi);
      if (que === "seca") { r(x + 5, y + 2, 2, 1, pi); r(x + 7, y + 1 + (t % 3), 1, 1, "#8fd3ff"); }
      if (que === "llama") { r(x + 6, y + 2, 1, 3, "#222"); r(x + 7, y + 3, 1, 1, pi); }
      if (que === "periodico") { r(x - 1, y + 5, 10, 5, "#eeeeee"); r(x, y + 6, 4, 1, "#9a9a9a"); r(x + 5, y + 6, 3, 1, "#9a9a9a"); r(x, y + 8, 8, 1, "#c4c4c4"); }
      if (que === "prueba") { r(x + 6, y + 4, 3, 1, "#c9c9c9"); r(x + 5, y + 4, 1, 1, "#D08A2E"); }
      if (que === "piensa") r(x + 5, y + 5, 2, 1, pi);
      if (que === "saluda") r(x + 8, y + 2 + (t % 4 < 2 ? 0 : 1), 1, 3, pi);
      if (que === "grafica" && !sube) r(x + 2, y + 2, 4, 1, pi);
      if (que === "celebra" && t % 2) { r(x - 1, y + 4, 1, 2, pi); r(x + 8, y + 4, 1, 2, pi); }
    };

    // ---- las cosas de cada uno, sobre la mesa o flotando al lado ----
    const cosas = () => {
      const D = MESA_Y;
      const pantalla = (x, encendida) => { r(x, D - 7, 7, 6, P.monitor); r(x + 2, D - 1, 3, 1, P.monitor); r(x + 1, D - 6, 5, 4, encendida ? (t % 4 < 2 ? P.luz : P.luz2) : P.apagada); };
      switch (yo) {
        case "gato": case "perro":
          pantalla(23, que === "teclea");
          if (boli) { r(Math.round(boli.x), Math.round(boli.y), 3, 1, "#2a78d6"); if (que === "boli") { if (boli.x > MESA_X - 2) boli.x -= .5; else { boli.cae += .6; boli.y = Math.min(31, boli.y + boli.cae); } } }
          break;
        case "robot": pantalla(23, true); if (que === "procesa") r(24, D - 5 + t % 3, 4, 1, "#3ce07a"); break;
        case "tecnico":
          r(24, D - 9, 6, 9, "#8a8f98"); r(25, D - 8, 4, 7, "#2f6b3a"); r(26, D - 7, 1, 1, t % 6 < 3 ? "#ffd166" : "#7a5a1a"); r(27, D - 5, 1, 1, t % 4 < 2 ? "#ff5d62" : "#5a1a1a");
          if (que === "arregla" && t % 3 === 0) { r(23, D - 8 + (t % 5), 1, 1, "#fff3a0"); r(30, D - 7 + (t % 4), 1, 1, "#fff3a0"); }
          if (que === "reinicia") r(25, D - 8, 4, 7, t % 6 < 3 ? "#ffffff" : "#111111");
          break;
        case "fontanero": {   // tubería flotante que gotea en un cubo flotante
          r(38, 0, 3, 13, "#9aa0a8"); r(37, 11, 5, 2, "#7d838b");
          const ritmo = que === "gotea" ? 6 : que === "aprieta" ? 24 : 12, cae = t % ritmo;
          if (cae < 9) r(39, 14 + cae, 1, 1, "#8fd3ff");
          if (cae === 8 && t % (ritmo * 4) === 8) gotas = Math.min(4, gotas + 1);
          if (que === "seca" && t % 40 === 0) gotas = 0;
          r(36, 23, 7, 5, "#c94f3d"); r(37, 28 - gotas, 5, gotas, "#8fd3ff"); r(36, 30, 7, 1, "#00000022");
          if (que === "aprieta") { const f = t % 4 < 2; r(PX + 8, PY + 7 - (f ? 1 : 0), 14, 1, "#8a8f98"); }
          break;
        }
        case "inversor":
          for (const mx of [21, 29]) {
            r(mx, D - 8, 7, 7, P.monitor); r(mx + 1, D - 7, 5, 5, "#0e1218"); r(mx + 3, D - 1, 1, 1, P.monitor);
            const o = mx === 21 ? 0 : 6;
            grafica.slice(o, o + 6).forEach((v, i) => { if (i < 5) r(mx + 1 + i, D - 7 + v, 1, 2, grafica[i + o + 1] <= v ? "#2fd17a" : "#ff5d62"); });
          }
          break;
        case "cocinera": {   // la sartén con lo que salta
          r(22, D - 2, 8, 2, "#2b2b2b"); r(30, D - 2, 5, 1, "#5a3a1e");
          const alto = que === "saltea" ? Math.round(Math.abs(Math.sin(t / 2.5)) * 6) : 0;
          r(24, D - 3 - alto, 3, 1, "#f2c14e"); r(25, D - 4 - alto, 1, 1, "#e0a43a");
          if (t % 6 < 3) { r(23, D - 8, 1, 1, "#ffffff80"); r(28, D - 9, 1, 1, "#ffffff80"); }
          break;
        }
        case "astronauta": {   // un planeta con su luna, y estrellas
          r(36, 4, 6, 6, "#e0a43a"); r(37, 5, 2, 2, "#f2c14e"); r(34, 7, 10, 1, "#c9c9c9");
          const a = t / 8; r(39 + Math.round(Math.cos(a) * 6), 7 + Math.round(Math.sin(a) * 3), 1, 1, "#ffffff");
          for (const [sx, sy] of [[2, 3], [30, 2], [44, 18], [3, 16]]) if ((t + sx) % 14 < 9) r(sx, sy, 1, 1, "#ffd166");
          break;
        }
        case "medica": {   // el monitor del pulso
          r(22, D - 7, 10, 6, P.monitor); r(23, D - 6, 8, 4, "#0e1218");
          for (let i = 0; i < 8; i++) { const fase = (t + i) % 10; r(23 + i, fase === 0 ? D - 6 : fase === 1 ? D - 3 : D - 4, 1, 1, "#3ce07a"); }
          if (que === "escribe") { r(8, D - 2, 5, 2, "#ffffff"); r(9, D - 1, 3, 1, "#9a9a9a"); }
          break;
        }
        case "pintora": {   // el caballete flotante y el cuadro que se va pintando
          r(36, 4, 9, 11, "#ffffff"); r(35, 15, 11, 1, "#8a5a3a"); r(37, 16, 1, 8, "#8a5a3a"); r(43, 16, 1, 8, "#8a5a3a");
          if (que === "pinta" && t % 5 === 0 && lienzoP.length < 40) lienzoP.push([37 + Math.floor(Math.random() * 7), 5 + Math.floor(Math.random() * 9), azar(["#c94f3d", "#2a78d6", "#f2c14e", "#3e8e4e", "#8b5cf6"])]);
          for (const [a, b, col] of lienzoP) r(a, b, 1, 1, col);
          if (que === "pinta") r(PX + 8, PY + 5, 6, 1, "#8a5a3a");
          break;
        }
        case "dj": {   // el plato que gira y las notas
          r(21, D - 2, 12, 2, "#2b2b2b"); r(23, D - 3, 7, 1, "#111111");
          const a = t / 2; r(26 + Math.round(Math.cos(a) * 3), D - 3, 1, 1, "#ff5d62");
          if (que === "pincha") for (let i = 0; i < 2; i++) { const s = (t * 2 + i * 9) % 18; r(34 + i * 4, 18 - s, 2, 2, "#8b5cf6"); r(35 + i * 4, 16 - s, 1, 2, "#8b5cf6"); }
          break;
        }
        case "jardinera": {   // la maceta con la planta que crece, y la regadera
          const crece = 2 + Math.floor((t % 400) / 50);
          r(24, D - 4, 6, 4, "#9a5b3a"); r(26, D - 4 - crece, 2, crece, "#3e8e4e"); r(25, D - 5 - crece, 4, 2, "#3e8e4e");
          if (crece >= 7) r(26, D - 7 - crece, 2, 2, "#e8848a");
          if (que === "riega") { r(31, D - 8, 5, 4, "#7d838b"); r(29, D - 8, 2, 1, "#7d838b"); if (t % 3 === 0) r(27 + t % 3, D - 6 - crece + 3, 1, 1, "#8fd3ff"); }
          break;
        }
        case "programadora": {   // el portátil con código verde y su taza
          r(21, D - 1, 12, 1, "#8a8f98"); r(22, D - 7, 10, 6, "#30343b"); r(23, D - 6, 8, 4, "#0e1218");
          for (let i = 0; i < 3; i++) r(23 + ((t + i * 3) % 3), D - 6 + i, 2 + ((t + i) % 5), 1, "#3ce07a");
          r(8, D - 3, 3, 3, "#ffffff"); if (t % 6 < 3) r(9, D - 5, 1, 1, "#c9c9c9");
          break;
        }
        case "cientifica": {   // el matraz que burbujea de colores
          const col = ["#3ce07a", "#8b5cf6", "#f2c14e", "#5ef2ff"][Math.floor(t / 40) % 4];
          r(26, D - 8, 2, 3, "#c9e7f5"); r(24, D - 5, 6, 5, "#c9e7f5"); r(25, D - 3, 4, 3, col);
          const b = t % 8; if (que === "mezcla" || b < 4) r(26 + (t % 2), D - 4 - b, 1, 1, col);
          if (que === "apunta") { r(8, D - 2, 5, 2, "#ffffff"); r(9, D - 1, 3, 1, "#9a9a9a"); }
          break;
        }
      }
    };

    const pinta = () => {
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.setTransform(k, 0, 0, k, 0, 0);
      const flota = Math.round(Math.sin(t / 9) * 1);   // la mesita sube y baja un poco
      g.save(); g.translate(0, flota);
      if (P.lamparas > 0) { g.fillStyle = "#ffd27a"; for (const [rr, al] of [[11, .06], [8, .08]]) { g.globalAlpha = al * P.lamparas; g.fillRect(PX + 4 - rr, PY + 6 - rr, rr * 2, rr * 2); } g.globalAlpha = 1; }
      const y = PY + salto();
      if (tipo === "gato" || tipo === "perro") animal(PX - 1, y + 1, tipo === "perro");
      else if (tipo === "robot") robot(PX - 1, y);
      else humano(PX, y);
      cosas();
      if (que === "cafe" && tipo !== "gato" && tipo !== "perro") { r(PX + 8, MESA_Y - 3, 2, 2, "#ffffff"); if (t % 6 < 3) r(PX + 9, MESA_Y - 5, 1, 1, "#c9c9c9"); }
      // la mesita flotante
      r(MESA_X, MESA_Y, MESA_W, 2, P.mesa); r(MESA_X, MESA_Y + 2, MESA_W, 3, P.mesa2); r(MESA_X + 1, MESA_Y + 5, 1, 2, P.mesa2); r(MESA_X + MESA_W - 2, MESA_Y + 5, 1, 2, P.mesa2);
      g.restore();
      // su sombra en el aire (más pequeña cuando sube)
      g.fillStyle = "rgba(0,0,0,.14)"; g.fillRect(MESA_X + 3 + (flota > 0 ? 1 : 0), H - 2, MESA_W - 6 - (flota > 0 ? 2 : 0), 1); g.fillRect(MESA_X + 6, H - 1, MESA_W - 12, 1);
      g.setTransform(1, 0, 0, 1, 0, 0);
    };
    pinta();
    const reloj = setInterval(() => {
      if (!document.body.contains(caja)) { clearInterval(reloj); clearInterval(cada5); return; }
      if (document.hidden) return;
      t++;
      if (t % 60 === 0) P = luz();
      if (yo === "inversor" && t % 4 === 0) {
        const ult = grafica[grafica.length - 1], v = Math.max(0, Math.min(4, ult + Math.round(Math.random() * 2 - 1)));
        grafica.shift(); grafica.push(v); sube = v <= ult;
      }
      if (t >= hasta) { if (boli && que !== "boli") boli = null; decide(); }
      if (Date.now() - ultimoGlobo > 24000 + Math.random() * 30000 && Math.random() < .02) charla();
      pinta();
    }, quieto() ? 900 : 140);
    let toques = [];
    const toca = () => {
      toques = [...toques.filter(x => Date.now() - x < 2500), Date.now()];
      if (toques.length >= 4) { di(C.protesta); return; }
      que = "mira"; hasta = t + 18; charla();
    };
    caja.addEventListener("click", toca);
    caja.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toca(); } });
    const alTocar = e => {
      if (!e.target.closest?.(".fila, .bx, .mas-tarea, [data-toque], .c-btn.pri") || caja.contains(e.target)) return;
      if (Math.random() < .35 && Date.now() - ultimoGlobo > 6000)
        setTimeout(() => di(azar(["¡apuntado!", "bien hecho", "eso, eso", "lo anoto... bla bla", "yoqsé, pero bien", `ok ${machaca()}`]), 2800), 350);
    };
    document.addEventListener("click", alTocar);
    setTimeout(() => di(azar(delDia())), 1800);
    mascota = {firma: firmaDe(ap), reacciona, quita: () => { document.removeEventListener("click", alTocar); caja.remove(); }};
  }
  // celebra cuando el fantasma se alegra (en Hoy, al marcar un hábito): se envuelve una vez
  function enlazaFantasma() {
    if (typeof fantasma === "undefined" || !fantasma || fantasma.conOficina) return;
    const original = fantasma.reacciona;
    fantasma.reacciona = (e, ms) => { original(e, ms); mascota?.reacciona(e); };
    fantasma.conOficina = true;
  }
  // el personaje y sus colores, de Ajustes (apariencia.oficinista, of_piel, of_pelo, of_ropa)
  let apariencia = {};
  async function leePersonaje() {
    try {
      const res = await fetch("/api/apariencia", {credentials: "same-origin"});
      if (res.ok) apariencia = (await res.json()).apariencia || {};
    } catch { /* sin red: el que hubiera, o el gato */ }
    return apariencia;
  }

  // ---------- montar y desmontar según el aparato ----------
  function aplica() {
    if (activa()) {
      montaBecarios();
      enlazaFantasma();
      // el personaje: el de Ajustes (si cambia, se cambia de inquilino)
      leePersonaje().then(ap => {
        if (!activa()) return;
        if (mascota && mascota.firma !== firmaDe(ap)) { mascota.quita(); mascota = null; }
        montaMascota(ap);
      });
      // Hoy pinta los hábitos después de pedirlos: se reintenta hasta que estén
      const intenta = (n = 0) => { montaFranja(); if (!franja && n < 40) setTimeout(() => intenta(n + 1), 250); };
      intenta();
    } else {
      franja?.remove(); franja = null;
      becarios?.remove(); becarios = null;
      mascota?.quita(); mascota = null;
    }
  }
  addEventListener("calma-tema", aplica);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", aplica); else aplica();
  window.oficina = {altura, luz, aplica};
})();
