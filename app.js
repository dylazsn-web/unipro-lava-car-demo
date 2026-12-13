/* ==========================================================================
   Lógica de la plantilla. No hace falta tocar nada aquí: los datos del taller
   están en config.js (objeto TALLER).
   ========================================================================== */
(() => {
  const T = window.TALLER;
  if (!T) return;
  const EJ = !!T.modoEjemplo;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clp = new Intl.NumberFormat('es-CL');
  const money = (n) => '$' + clp.format(n);
  // SP: el negocio no muestra precios (se cotiza al ver el auto). Un servicio con precio null queda «a confirmar».
  const SP = !!T.sinPrecios;
  const conPrecio = (s) => !SP && s.precio != null;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // canal 'instagram': el negocio no tiene WhatsApp; los botones abren su DM de Instagram y el mensaje se copia al portapapeles
  const IGDM = T.canal === 'instagram' && T.instagramDm ? T.instagramDm : '';
  const waLink = (text) => IGDM || 'https://wa.me/' + String(T.whatsapp || '').replace(/\D/g, '') + '?text=' + encodeURIComponent(text);
  const copiar = (text) => { try { if (navigator.clipboard) navigator.clipboard.writeText(text); } catch (e) { /* sin portapapeles: el DM abre igual */ } };
  const ARROW = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M3 11 11 3M4.5 3H11v6.5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';
  const STAR = '<svg aria-hidden="true"><use href="#i-star"/></svg>';
  const stars = (n) => STAR.repeat(Math.max(0, Math.min(5, Math.round(n))));
  const ZOOM = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M9.5 2.5h4v4M6.5 13.5h-4v-4M13.5 2.5 9 7M2.5 13.5 7 9" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>';
  const CAM = '<svg class="work__cam" viewBox="0 0 30 30" aria-hidden="true"><path d="M4 9.5h5l2-3h8l2 3h5v14H4z" fill="none" stroke="currentColor" stroke-width="1.3"/><circle cx="15" cy="16" r="4.6" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>';

  /* ---------- textos del taller ---------- */
  const put = (key, value, fallback) => {
    $$(`[data-taller="${key}"]`).forEach((el) => {
      const v = value || (EJ ? el.dataset.falta || fallback || '' : '');
      el.textContent = v;
      el.classList.toggle('ph', !value);
      if (!v && el.closest('dd')) el.closest('dd').parentElement.hidden = true;
    });
  };
  put('nombre', T.nombre);
  put('marca', T.marca || T.nombre);
  put('bajada', T.bajada);
  put('ciudad', T.ciudad, '[ciudad]');
  put('direccion', T.direccion, '[dirección]');
  put('subtitulo', T.subtitulo);
  // el título de la pestaña va fijo en index.html (es el mismo que leen las vistas previas del link)
  $$('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });
  $$('[data-ejemplo]').forEach((el) => { el.hidden = !EJ; });

  // título del inicio, línea por línea
  const title = $('[data-titulo]');
  if (title) {
    const lines = String(T.titulo || title.innerText).split(/\n|<br>/).filter(Boolean);
    title.innerHTML = lines.map((l, i) => `<span class="ln"><span style="--i:${i}">${esc(l)}</span></span>`).join('');
    requestAnimationFrame(() => title.classList.add('is-ready'));
  }

  /* ---------- enlaces ---------- */
  const links = {
    google: T.google,
    instagram: T.instagram,
    mapa: T.direccion ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(`${T.direccion}, ${T.ciudad || ''}`) : '',
  };
  $$('[data-taller-link]').forEach((a) => {
    const url = links[a.dataset.tallerLink];
    if (url) { a.href = url; a.target = '_blank'; a.rel = 'noopener'; }
    else (a.closest('li') || a).hidden = true;
  });
  const hola = T.saludoWa || `Hola ${T.marca || T.nombre || ''}, quiero cotizar un servicio para mi auto`.replace('  ', ' ');
  $$('[data-wa-plain]').forEach((a) => { a.href = waLink(hola); a.target = '_blank'; a.rel = 'noopener'; });
  if (IGDM) {
    $$('[data-wa-plain]').forEach((a) => a.addEventListener('click', () => copiar(hola)));
    document.addEventListener('click', (e) => { const b = e.target.closest('#wa-send'); if (b && b.dataset.msg) copiar(b.dataset.msg.replace(/\*/g, '')); });
  }

  /* ---------- horario en hora de Chile ---------- */
  const KEYS = ['dom', 'lun', 'mar', 'mie', 'jue', 'vie', 'sab'];
  const NOMBRES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const H = T.horario || { dias: {} };
  const zona = H.zona || 'America/Santiago';
  const toMin = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
  const fmtH = (hhmm) => hhmm.replace(/^0/, '');
  const iso = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const now = () => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
      timeZone: zona, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(new Date()).map((x) => [x.type, x.value]));
    const y = +p.year, m = +p.month, d = +p.day;
    return { y, m, d, dow: new Date(Date.UTC(y, m - 1, d)).getUTCDay(), min: (+p.hour % 24) * 60 + +p.minute };
  };
  const dayAt = (base, plus) => {
    const t = new Date(Date.UTC(base.y, base.m - 1, base.d + plus));
    return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), dow: t.getUTCDay() };
  };
  const tramos = (day) => (H.feriados || []).includes(iso(day.y, day.m, day.d)) ? [] : (H.dias[KEYS[day.dow]] || []);

  const estado = () => {
    const n = now();
    const hoy = tramos(n);
    const abierto = hoy.find(([a, b]) => n.min >= toMin(a) && n.min < toMin(b));
    if (abierto) return { open: true, text: `Atendiendo ahora · hasta las ${fmtH(abierto[1])}` };
    const luego = hoy.find(([a]) => toMin(a) > n.min);
    if (luego) return { open: false, text: `Fuera de horario · abre hoy a las ${fmtH(luego[0])}` };
    for (let i = 1; i <= 7; i++) {
      const d = dayAt(n, i);
      const t = tramos(d);
      if (t.length) return { open: false, text: `Fuera de horario · abre ${i === 1 ? 'mañana' : 'el ' + NOMBRES[d.dow].toLowerCase()} a las ${fmtH(t[0][0])}` };
    }
    return { open: false, text: 'Fuera de horario' };
  };
  const pintarEstado = () => {
    const e = estado();
    $$('[data-status]').forEach((el) => { el.classList.toggle('is-open', e.open); $('[data-status-text]', el).textContent = e.text; });
    const hoy = $('[data-hoy]');
    if (hoy) hoy.textContent = e.text.replace(' · ', ', ');
  };
  pintarEstado();
  setInterval(pintarEstado, 60000);

  const tabla = $('[data-render="horario"]');
  if (tabla) {
    const n = now();
    const orden = [1, 2, 3, 4, 5, 6, 0];
    tabla.innerHTML = orden.map((dow) => {
      const t = H.dias[KEYS[dow]] || [];
      const txt = t.length ? t.map(([a, b]) => `${fmtH(a)} a ${fmtH(b)}`).join(' · ') : 'Cerrado';
      return `<tr class="${dow === n.dow ? 'is-today' : ''}"><th scope="row">${NOMBRES[dow]}${dow === n.dow ? ' <span class="sr">(hoy)</span>' : ''}</th><td class="${t.length ? '' : 'is-closed'}">${txt}</td></tr>`;
    }).join('');
  }

  /* ---------- reseñas y nota de Google ---------- */
  const R = T.resenas || {};
  const reales = (R.lista || []).filter((r) => r.texto);
  const notaTxt = R.nota ? `${R.nota}${R.total ? ' · ' + R.total + ' reseñas' : ''}` : (EJ ? '[nota]' : '');
  const notaEl = $('[data-nota]');
  if (notaEl) {
    notaEl.innerHTML = notaTxt ? `${esc(notaTxt)}<svg class="star-ico" aria-hidden="true"><use href="#i-star"/></svg>` : '';
    notaEl.classList.toggle('ph', !R.nota);
    if (!notaTxt) notaEl.parentElement.hidden = true;
  }
  $$('[data-stars]').forEach((el) => { el.innerHTML = stars(5); });
  const numEl = $('[data-nota-num]');
  if (numEl) {
    numEl.textContent = R.nota || '[nota]';
    numEl.classList.toggle('ph', !R.nota);
    $('[data-total]').textContent = `${R.total || '[total]'} reseñas en Google`;
    if (!R.nota && !EJ) $('.rating').hidden = true;
  }
  const revList = $('[data-render="resenas"]');
  if (revList) {
    const items = reales.length ? reales : (EJ ? (R.lista || []).slice(0, 3) : []);
    if (!items.length) $('#resenas').hidden = true;
    revList.innerHTML = items.map((r, i) => r.texto
      ? `<li class="review reveal" style="--rd:${i * 80}ms">${r.estrellas ? `<span class="stars" role="img" aria-label="${esc(r.estrellas)} de 5 estrellas">${stars(r.estrellas)}</span>` : ''}<blockquote>${esc(r.texto)}</blockquote><footer><span class="review__who">${esc(r.autor || '')}</span><span class="micro dim">${esc(r.cuando || 'Google')}</span></footer></li>`
      : `<li class="review review--ph reveal" style="--rd:${i * 80}ms"><span class="micro dim">Reseña ${i + 1} · por completar</span><blockquote>[Copiar aquí una reseña real de Google del taller, tal cual]</blockquote><footer><span class="review__who ph">[Nombre]</span><span class="micro dim">[hace cuánto]</span></footer></li>`).join('');
  }

  /* ---------- servicios ---------- */
  const S = T.servicios || [];
  const unidad = (s) => s.unidad || (s.usaTamano ? 'sedán' : '');
  const chips = $('[data-render="destacados"]');
  const dest = S.filter((s) => s.destacado).slice(0, 4);
  if (chips) chips.innerHTML = (dest.length ? dest : S.slice(0, 4)).map((s) => `<li>${esc(s.corto || s.nombre)}</li>`).join('');

  const list = $('[data-render="servicios-lista"]');
  if (list) {
    list.innerHTML = S.map((s, i) => `
      <li class="svc reveal" style="--rd:${Math.min(i, 5) * 50}ms">
        <span class="svc__n mono">${String(i + 1).padStart(2, '0')}</span>
        <div class="svc__head"><h3 class="svc__name">${esc(s.nombre)}</h3><p class="svc__for">${esc(s.para)}</p></div>
        <p class="svc__inc">${esc(s.incluye)}</p>
        ${conPrecio(s)
          ? `<p class="svc__price"><span class="micro">Desde</span><b>${money(s.precio)}</b>${unidad(s) ? `<span class="micro">${esc(unidad(s))}</span>` : ''}</p>`
          : SP ? '' : `<p class="svc__price svc__price--q"><span class="micro">Precio a confirmar</span></p>`}
        <span class="svc__go" aria-hidden="true">${ARROW}</span>
        <a class="svc__hit" href="#cotizar" data-pick="${esc(s.id)}" aria-label="Cotizar ${esc(s.nombre)}"></a>
      </li>`).join('');
  }

  /* ---------- trabajos ---------- */
  const works = $('[data-render="fotos"]');
  const fotos = (T.fotos || []).filter((f) => f.src);
  if (works) {
    const F = (T.fotos || []).filter((f) => f.src || EJ);
    if (!fotos.length && !EJ) $('#trabajos').hidden = true;
    const total = String(fotos.length).padStart(2, '0');
    let k = 0;
    works.innerHTML = F.map((f, i) => {
      if (!f.src) return `<li class="work work--ph"><span class="work__tag mono">Foto ${String(i + 1).padStart(2, '0')} · [Instagram]</span>${CAM}<p class="work__cap"><span>${esc(f.texto || '')}</span></p></li>`;
      const n = k++;
      const pos = f.pos ? ` style="--pos:${esc(f.pos)}"` : '';
      return `<li class="work"><button class="work__btn" type="button" data-foto="${n}" aria-label="Ver foto completa: ${esc(f.texto || 'trabajo del taller')}">`
        + `<img src="${esc(f.src)}" alt="${esc(f.texto || 'Trabajo del taller')}"${pos} loading="lazy" decoding="async" width="960" height="1200"></button>`
        + `<span class="work__zoom" aria-hidden="true">${ZOOM}</span>`
        + `<p class="work__cap"><span>${esc(f.texto || '')}</span><span class="mono">${String(n + 1).padStart(2, '0')} / ${total}</span></p></li>`;
    }).join('');
    // la foto aparece cuando terminó de cargar, nunca a medias
    $$('img', works).forEach((img) => {
      const done = () => img.classList.add('is-loaded');
      if (img.complete && img.naturalWidth) done(); else img.addEventListener('load', done, { once: true });
      img.addEventListener('error', () => { const li = img.closest('.work'); if (li) li.hidden = true; }, { once: true });
    });
    // carril del celular: contador y barra
    const count = $('[data-works-count]'), wbar = $('.works__bar span'), rail = $('.works__rail');
    const items = $$('.work', works);
    if (rail) rail.hidden = items.length < 2;
    const onRail = () => {
      const w = items[0] ? items[0].getBoundingClientRect().width + 10 : 1;
      const i = Math.min(items.length - 1, Math.round(works.scrollLeft / w));
      if (count) count.textContent = `${i + 1} / ${items.length}`;
      if (wbar) wbar.style.setProperty('--p', String((i + 1) / items.length));
    };
    works.addEventListener('scroll', onRail, { passive: true });
    onRail();
  }

  /* ---------- visor de fotos: la foto completa, sin recorte ---------- */
  const lb = $('[data-lb]');
  if (lb && works && fotos.length && typeof lb.showModal === 'function') {
    const img = $('[data-lb-img]', lb), cap = $('[data-lb-cap]', lb), cnt = $('[data-lb-count]', lb);
    const solo = fotos.length < 2;
    let at = 0, from = null;
    const view = (i, dir) => {
      at = (i + fotos.length) % fotos.length;
      const f = fotos[at];
      img.src = f.src;
      img.alt = f.texto || 'Trabajo del taller';
      cap.textContent = f.texto || '';
      cnt.textContent = `${at + 1} / ${fotos.length}`;
      if (dir) {
        lb.style.setProperty('--dir', dir);
        lb.classList.toggle('is-swap', false);
        void img.offsetWidth;
        lb.classList.toggle('is-swap', true);
      }
    };
    const open = (i, btn) => { from = btn; lb.classList.toggle('is-swap', false); view(i); lb.showModal(); lb.focus(); document.documentElement.classList.add('lb-open'); };
    lb.addEventListener('close', () => { document.documentElement.classList.toggle('lb-open', false); if (from) from.focus({ preventScroll: true }); });
    works.addEventListener('click', (e) => { const b = e.target.closest('[data-foto]'); if (b) open(+b.dataset.foto, b); });
    $('[data-lb-close]', lb).addEventListener('click', () => lb.close());
    $('[data-lb-prev]', lb).addEventListener('click', () => view(at - 1, -1));
    $('[data-lb-next]', lb).addEventListener('click', () => view(at + 1, 1));
    $('.lb__nav', lb).hidden = solo;
    lb.addEventListener('keydown', (e) => {
      if (solo) return;
      if (e.key === 'ArrowLeft') view(at - 1, -1);
      if (e.key === 'ArrowRight') view(at + 1, 1);
    });
    // tocar fuera de la foto cierra; deslizar cambia de foto
    let x0 = null;
    lb.addEventListener('pointerdown', (e) => { x0 = e.clientX; });
    lb.addEventListener('pointerup', (e) => {
      if (x0 === null) return;
      const dx = e.clientX - x0; x0 = null;
      if (!solo && Math.abs(dx) > 50) { view(at + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1); }
    });
  }

  /* ---------- tacómetro de precios ---------- */
  const gauge = $('[data-gauge]');
  const gList = (dest.length ? dest : S.slice(0, 4)).filter(conPrecio);
  if (gauge && !gList.length) gauge.hidden = true;
  if (gauge && gList.length) {
    const top = Math.max(...gList.map((s) => s.precio));
    const step = top <= 200000 ? 50000 : top <= 500000 ? 100000 : 200000;
    const max = Math.ceil((top * 1.08) / step) * step;
    const ang = (v) => -120 + 240 * Math.min(1, v / max);
    const NT = 40, svg = $('[data-gauge-ticks]');
    let out = '<path class="arc" d="' + (() => {
      const r = 93, a0 = (-210 * Math.PI) / 180, a1 = (30 * Math.PI) / 180;
      return `M${100 + r * Math.cos(a0)} ${100 + r * Math.sin(a0)} A${r} ${r} 0 1 1 ${100 + r * Math.cos(a1)} ${100 + r * Math.sin(a1)}`;
    })() + '"/>';
    // arco encendido que sigue a la aguja (mismo radio, largo normalizado a 1)
    out += '<path class="sweep" pathLength="1" d="' + (() => {
      const r = 93, a0 = (-210 * Math.PI) / 180, a1 = (30 * Math.PI) / 180;
      return `M${100 + r * Math.cos(a0)} ${100 + r * Math.sin(a0)} A${r} ${r} 0 1 1 ${100 + r * Math.cos(a1)} ${100 + r * Math.sin(a1)}`;
    })() + '"/>';
    const majors = max / step;
    for (let i = 0; i <= NT; i++) {
      const a = ((-210 + (240 * i) / NT) * Math.PI) / 180;
      const isMaj = (i * majors) % NT === 0;
      const r1 = 87, r2 = isMaj ? 75 : 81;
      const red = i / NT > 0.84;
      out += `<line class="t${isMaj ? ' t--maj' : ''}${red ? ' t--red' : ''}" x1="${(100 + r1 * Math.cos(a)).toFixed(2)}" y1="${(100 + r1 * Math.sin(a)).toFixed(2)}" x2="${(100 + r2 * Math.cos(a)).toFixed(2)}" y2="${(100 + r2 * Math.sin(a)).toFixed(2)}"/>`;
      if (isMaj) {
        const v = (i / NT) * max / 1000;
        out += `<text x="${(100 + 62 * Math.cos(a)).toFixed(1)}" y="${(100 + 62 * Math.sin(a) + 3.5).toFixed(1)}" text-anchor="middle">${v}</text>`;
      }
    }
    out += '<text x="100" y="158" text-anchor="middle" style="font-size:8px;letter-spacing:.08em">× $1.000</text>';
    svg.innerHTML = out;

    const needle = $('.gauge__needle', gauge);
    const sweep = $('.sweep', svg);
    const point = (deg) => {
      needle.style.setProperty('--a', deg + 'deg');
      sweep.style.setProperty('--off', String(1 - (deg + 120) / 240));
    };
    const nameEl = $('[data-gauge-name]'), numEl2 = $('[data-gauge-num]'), unitEl = $('[data-gauge-unit]');
    [nameEl.parentElement, numEl2, unitEl].forEach((el) => el.classList.add('swap'));
    const pips = $('[data-gauge-pips]');
    pips.innerHTML = gList.map(() => '<li></li>').join('');
    let k = 0;
    const paint = (i) => {
      const s = gList[i];
      nameEl.textContent = s.corto || s.nombre;
      numEl2.textContent = money(s.precio);
      unitEl.textContent = [unidad(s), EJ ? 'precio de ejemplo' : 'precio de referencia'].filter(Boolean).join(', ');
      unitEl.textContent = unitEl.textContent.charAt(0).toUpperCase() + unitEl.textContent.slice(1);
      $$('li', pips).forEach((li, j) => {
        li.classList.toggle('is-done', j < i);
        li.classList.toggle('is-on', false);
        if (j === i) { void li.offsetWidth; li.classList.toggle('is-on', true); }
      });
      point(ang(s.precio));
    };
    paint(0);
    if (reduced) {
      point(ang(gList[0].precio));
    } else {
      // arranque: la aguja parte en cero y sube al primer precio
      point(-120);
      setTimeout(() => point(ang(gList[0].precio)), 450);
      const DWELL = 3400;
      gauge.style.setProperty('--dwell', DWELL + 'ms');
      let visible = true, paused = false, left = DWELL, t0 = performance.now();
      if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(gauge);
      // con el mouse encima se queda quieto para leer el precio
      gauge.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { paused = true; gauge.classList.add('is-paused'); } });
      gauge.addEventListener('pointerleave', () => { paused = false; gauge.classList.toggle('is-paused', false); });
      if (gList.length > 1) {
        const tick = (now) => {
          if (paused || !visible || document.hidden) { t0 = now; requestAnimationFrame(tick); return; }
          left -= now - t0; t0 = now;
          if (left <= 0) {
            left = DWELL;
            gauge.classList.add('is-out');
            setTimeout(() => { k = (k + 1) % gList.length; paint(k); gauge.classList.toggle('is-out', false); }, 260);
          }
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }
    }
  }

  /* ---------- luces hexagonales ---------- */
  const buildHex = (el) => {
    const w = Math.max(320, el.clientWidth), h = Math.max(320, el.clientHeight);
    const Rr = w < 700 ? 40 : 58, GAP = 0.16;
    const fx = w * (el.classList.contains('hex--close') ? 0.5 : 0.7), fy = h * (el.classList.contains('hex--close') ? 0.45 : 0.3);
    const dx = Rr * 1.5, dy = Rr * Math.sqrt(3);
    const seen = new Set(), segs = [];
    for (let c = -1; c * dx < w + Rr; c++) {
      for (let r = -1; r * dy < h + Rr; r++) {
        const cx = c * dx, cy = r * dy + (c % 2 ? dy / 2 : 0);
        const pts = Array.from({ length: 6 }, (_, q) => [cx + Rr * Math.cos((Math.PI / 3) * q), cy + Rr * Math.sin((Math.PI / 3) * q)]);
        for (let q = 0; q < 6; q++) {
          const [x1, y1] = pts[q], [x2, y2] = pts[(q + 1) % 6];
          const key = `${Math.round((x1 + x2) * 5)}|${Math.round((y1 + y2) * 5)}`;
          if (seen.has(key)) continue;
          seen.add(key);
          const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
          if (mx < -Rr || my < -Rr || mx > w + Rr || my > h + Rr) continue;
          segs.push({
            d: `M${(x1 + (x2 - x1) * GAP).toFixed(1)} ${(y1 + (y2 - y1) * GAP).toFixed(1)}L${(x2 - (x2 - x1) * GAP).toFixed(1)} ${(y2 - (y2 - y1) * GAP).toFixed(1)}`,
            dist: Math.hypot(mx - fx, my - fy),
          });
        }
      }
    }
    segs.sort((a, b) => a.dist - b.dist);
    const total = 1.5;
    el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice"><g stroke="currentColor" stroke-width="1.3" stroke-linecap="round" fill="none">${
      segs.map((s, i) => `<path d="${s.d}" style="--d:${((i / segs.length) * total).toFixed(3)}s"/>`).join('')}</g></svg>`;
    return { w, h, d: segs.map((s) => s.d).join('') };
  };
  // inicio, en computador: los tubos cercanos al cursor se encienden con el color del taller
  const glowHex = (el, geo) => {
    const hero = el.parentElement;
    const mask = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${geo.w}" height="${geo.h}" viewBox="0 0 ${geo.w} ${geo.h}"><path d="${geo.d}" stroke="#000" stroke-width="2.2" stroke-linecap="round" fill="none"/></svg>`)}")`;
    const g = document.createElement('div');
    g.className = 'hex__glow';
    g.setAttribute('aria-hidden', 'true');
    g.style.webkitMaskImage = mask;
    g.style.maskImage = mask;
    g.innerHTML = '<i></i>';
    el.after(g);
    const dot = g.firstChild;
    let raf = 0, x = 0, y = 0;
    hero.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = hero.getBoundingClientRect();
      x = e.clientX - r.left; y = e.clientY - r.top;
      hero.classList.add('is-glow');
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; dot.style.transform = `translate3d(${x}px, ${y}px, 0)`; });
    });
    hero.addEventListener('pointerleave', () => hero.classList.toggle('is-glow', false));
  };
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const light = (el) => { el.classList.add(reduced ? 'is-lit' : 'is-anim'); };
  $$('[data-hex]').forEach((el) => {
    const geo = buildHex(el);
    if (el.classList.contains('hex--hero') && fine && !reduced) glowHex(el, geo);
    if (el.classList.contains('hex--hero') || !('IntersectionObserver' in window)) { light(el); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { light(el); io.disconnect(); } }, { rootMargin: '0px 0px -25% 0px' });
    io.observe(el);
  });

  /* ---------- entradas al hacer scroll ---------- */
  $$('.band__head').forEach((el) => el.classList.add('reveal'));
  if (!reduced && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    $$('.reveal').forEach((el) => io.observe(el));
  } else {
    $$('.reveal').forEach((el) => el.classList.add('is-in'));
  }

  /* ---------- nav y botón flotante ---------- */
  const nav = $('.nav');
  const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 8);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  // la sección en pantalla queda marcada en el menú
  const navLinks = $$('.nav__links a');
  if (navLinks.length && 'IntersectionObserver' in window) {
    const spy = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      navLinks.forEach((a) => a.classList.toggle('is-here', a.getAttribute('href') === '#' + e.target.id));
    }), { rootMargin: '-45% 0px -50% 0px' });
    navLinks.forEach((a) => { const sec = $(a.getAttribute('href')); if (sec) spy.observe(sec); });
  }
  const fab = $('[data-fab]');
  if (fab && 'IntersectionObserver' in window) {
    const seen = new Set();
    fab.classList.add('is-away');
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)));
      fab.classList.toggle('is-away', seen.size > 0);
    });
    [$('.hero__ctas'), ...$$('[data-watch]')].filter(Boolean).forEach((el) => io.observe(el));
  }

  /* ==========================================================================
     COTIZADOR POR PASOS
     servicio → tamaño (si algún servicio lo usa) → pintura (si alguno la usa) → fecha → datos → resumen
     ========================================================================== */
  const form = $('#quote-form');
  if (!form) return;
  const TAM = T.tamanos || [], PIN = T.pinturas || [], BLO = (T.agenda && T.agenda.bloques) || [];
  const DOW = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

  const opt = (type, name, value, inner, extra = '') => {
    const id = `${name}-${value}`;
    return `<div class="opt"><input type="${type}" name="${name}" id="${esc(id)}" value="${esc(value)}" ${extra}><label for="${esc(id)}">${inner}</label></div>`;
  };
  $('[data-render="servicios"]').innerHTML = S.map((s) => opt('checkbox', 'servicio', s.id,
    `<span class="opt__name">${esc(s.nombre)}</span><span class="opt__line">${esc(s.incluye)}</span>${SP ? '' : `<span class="opt__price">${conPrecio(s) ? `desde ${money(s.precio)}${s.unidad ? ' ' + esc(s.unidad) : ''}` : 'precio a confirmar'}</span>`}`)).join('');
  $('[data-render="tamanos"]').innerHTML = TAM.map((t) => opt('radio', 'tamano', t.id, `<span class="opt__name">${esc(t.nombre)}</span>`)).join('');
  $('[data-render="pinturas"]').innerHTML = PIN.map((p) => opt('radio', 'pintura', p.id,
    `<span class="opt__name">${esc(p.nombre)}</span><span class="opt__line">${esc(p.linea)}</span>`)).join('');

  const days = (() => {
    const out = [], base = now(), want = (T.agenda && T.agenda.diasAMostrar) || 6;
    for (let i = 1; out.length < want && i < 60; i++) {
      const d = dayAt(base, i);
      if (tramos(d).length) out.push({ iso: iso(d.y, d.m, d.d), dow: d.dow, day: d.d, month: d.m - 1 });
    }
    return out;
  })();
  $('[data-render="dias"]').innerHTML = days.map((d) => opt('radio', 'dia', d.iso,
    `<span class="day__dow">${DOW[d.dow].slice(0, 3)}</span><span class="day__num">${d.day}</span><span class="day__dow">${MES[d.month]}</span>`,
    `aria-label="${DOW[d.dow]} ${d.day} de ${MES[d.month]}"`)).join('');
  $('[data-render="bloques"]').innerHTML = BLO.map((b) => opt('radio', 'bloque', b.id,
    `<span class="opt__name">${esc(b.nombre)}</span><span class="opt__line">${esc(b.rango)}</span>`)).join('');

  const byId = (arr, id) => arr.find((x) => x.id === id);
  const read = () => {
    const fd = new FormData(form);
    return {
      servicios: fd.getAll('servicio').map((id) => byId(S, id)).filter(Boolean),
      tamano: byId(TAM, fd.get('tamano')),
      pintura: byId(PIN, fd.get('pintura')),
      dia: days.find((d) => d.iso === fd.get('dia')),
      bloque: byId(BLO, fd.get('bloque')),
      nombre: (fd.get('nombre') || '').trim(),
      modelo: (fd.get('modelo') || '').trim(),
    };
  };
  const needsSize = (s) => s.servicios.some((x) => x.usaTamano);
  const needsPaint = (s) => s.servicios.some((x) => x.usaPintura);
  const rnd = (n) => { const r = T.redondeo || 1; return Math.round(n / r) * r; };
  // precios: tabla real por tamaño (ej. { v4: 50000, v6: 60000 }); si el tamaño no está en la tabla, el valor queda a confirmar (null)
  const lineAmount = (svc, s) => {
    if (SP || svc.precio == null) return null;
    if (svc.precios && svc.usaTamano && s.tamano) return svc.precios[s.tamano.id] != null ? svc.precios[s.tamano.id] : null;
    return svc.precio * (svc.usaTamano && s.tamano ? s.tamano.mult : 1) * (svc.usaPintura && s.pintura ? s.pintura.mult : 1);
  };
  const totalOf = (s) => rnd(s.servicios.reduce((sum, svc) => sum + (lineAmount(svc, s) || 0), 0));
  const porConfirmar = (s) => s.servicios.filter((svc) => lineAmount(svc, s) == null);

  const message = (s) => {
    const veh = [needsSize(s) && s.tamano ? s.tamano.nombre : '', s.modelo].filter(Boolean).join(' · ');
    const lines = [
      `Hola ${T.marca || T.nombre || ''}, ${SP ? (T.pedidoWa || 'quiero pedir una hora de evaluación') : 'quiero cotizar'}:`.replace(' ,', ','),
      `*Servicio:* ${s.servicios.map((x) => x.corto || x.nombre).join(' + ')}`,
    ];
    if (veh) lines.push(`*Vehículo:* ${veh}`);
    if (needsPaint(s) && s.pintura) lines.push(`*${T.etiquetaPintura || 'Pintura'}:* ${s.pintura.msg}`);
    if (s.dia) lines.push(`*Fecha:* ${DOW[s.dia.dow]} ${s.dia.day} de ${MES[s.dia.month]}${s.bloque ? ', en la ' + s.bloque.nombre.toLowerCase() : ''}`);
    if (!SP) {
      const pc = porConfirmar(s);
      const conValor = s.servicios.length - pc.length;
      if (conValor) lines.push(`*Estimado en la web:* ${money(totalOf(s))}${pc.length ? ' + ' + pc.map((x) => x.corto || x.nombre).join(', ') + ' a confirmar' : ''}`);
      else if (pc.length) lines.push('*Precio:* a confirmar');
    }
    if (s.nombre) lines.push(`*Nombre:* ${s.nombre}`);
    return lines.join('\n');
  };

  const totalEl = $('#total'), linesEl = $('#total-lines');
  // el total corre hasta el nuevo valor (como un cuentakilómetros), sin pasar de 420 ms
  let shown = 0, runId = 0;
  const setTotal = (to) => {
    if (reduced || to === shown) { shown = to; totalEl.textContent = money(to); return; }
    const from = shown, t0 = performance.now(), id = ++runId, dur = 420;
    const ease = (t) => 1 - Math.pow(1 - t, 4);
    const step = (now) => {
      if (id !== runId) return;
      const t = Math.min(1, (now - t0) / dur);
      shown = rnd(from + (to - from) * ease(t));
      if (t === 1) shown = to;
      totalEl.textContent = money(shown);
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const render = () => {
    const s = read();
    if (!SP) setTotal(totalOf(s));
    linesEl.innerHTML = s.servicios.map((svc) => { const v = lineAmount(svc, s); return `<li><span>${esc(svc.corto || svc.nombre)}</span><span class="num">${SP ? '' : v == null ? 'a confirmar' : money(rnd(v))}</span></li>`; }).join('')
      + (s.tamano && needsSize(s) ? `<li><span>Vehículo</span><span>${esc(s.tamano.nombre)}</span></li>` : '');
    const msg = message(s);
    $('#wa-preview').innerHTML = esc(msg).replace(/\*(.+?)\*/g, '<b>$1</b>');
    $('#wa-send').href = waLink(msg);
    $('#wa-send').dataset.msg = msg;
  };
  form.addEventListener('change', render);
  form.addEventListener('input', render);

  const STEPS = ['servicio', 'tamano', 'pintura', 'fecha', 'datos', 'resumen'];
  const stepEl = (name) => $(`[data-step="${name}"]`, form);
  const active = () => { const s = read(); return STEPS.filter((n) => (n !== 'tamano' || needsSize(s)) && (n !== 'pintura' || needsPaint(s))); };
  let current = 'servicio';

  const err = (name, text, focusEl) => {
    const box = $(`#err-${name}`);
    if (box) box.textContent = text || '';
    if (text && focusEl) focusEl.focus();
    return !text;
  };
  const validate = (name) => {
    const s = read();
    $$('[aria-invalid]', form).forEach((el) => el.removeAttribute('aria-invalid'));
    if (name === 'servicio') return err(name, s.servicios.length ? '' : 'Elija al menos un servicio para seguir.', $('[name="servicio"]', form));
    if (name === 'tamano') return err(name, s.tamano ? '' : 'Elija el tamaño del vehículo.', $('[name="tamano"]', form));
    if (name === 'pintura') return err(name, s.pintura ? '' : T.errorPintura || 'Elija cómo está la pintura.', $('[name="pintura"]', form));
    if (name === 'fecha') {
      if (!s.dia) return err(name, 'Elija un día.', $('[name="dia"]', form));
      return err(name, s.bloque ? '' : 'Elija mañana o tarde.', $('[name="bloque"]', form));
    }
    if (name === 'datos') {
      const n = $('#f-nombre'), m = $('#f-modelo');
      if (!s.nombre) { n.setAttribute('aria-invalid', 'true'); return err(name, 'Escriba su nombre.', n); }
      if (!s.modelo) { m.setAttribute('aria-invalid', 'true'); return err(name, `Escriba la marca y el modelo, por ejemplo ${T.ejemploModelo || 'Toyota RAV4'}.`, m); }
      return err(name, '');
    }
    return true;
  };

  const progressText = $('#progress-text');
  const bar = $('.progress__bar span');
  const back = $('#btn-back'), next = $('#btn-next');
  const box = $('.quote__main');

  const show = (name, { focus = true } = {}) => {
    const steps = active();
    if (!steps.includes(name)) name = steps[0];
    const isBack = steps.indexOf(name) < steps.indexOf(current);
    current = name;
    STEPS.forEach((n) => {
      const el = stepEl(n), on = n === name;
      el.hidden = !on;
      el.classList.toggle('is-entering', false);
      el.classList.toggle('is-back', on && isBack);
      if (on && focus) { void el.offsetWidth; el.classList.toggle('is-entering', true); }
    });
    const i = steps.indexOf(name), inputs = steps.length - 1, last = name === 'resumen';
    progressText.textContent = last ? 'Listo para enviar' : `Paso ${i + 1} de ${inputs}`;
    bar.style.setProperty('--p', String(Math.max(0.08, last ? 1 : (i + 1) / (inputs + 1))));
    back.hidden = i === 0;
    next.hidden = last;
    next.textContent = name === 'datos' ? 'Ver mensaje' : 'Siguiente';
    render();
    if (focus) {
      const head = $('legend, .step__title', stepEl(name));
      if (head) head.focus({ preventScroll: true });
      const r = box.getBoundingClientRect();
      if (r.top < 0 || r.top > window.innerHeight * 0.5) box.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' });
    }
  };

  next.addEventListener('click', () => {
    if (!validate(current)) return;
    const steps = active();
    show(steps[Math.min(steps.indexOf(current) + 1, steps.length - 1)]);
  });
  back.addEventListener('click', () => {
    const steps = active();
    show(steps[Math.max(steps.indexOf(current) - 1, 0)]);
  });
  form.addEventListener('submit', (e) => { e.preventDefault(); next.click(); });
  form.addEventListener('change', () => { const b = $(`#err-${current}`); if (b) b.textContent = ''; });

  // «Cotizar» desde la lista de servicios: marca ese servicio y vuelve al paso 1
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-pick]');
    if (!a) return;
    const cb = document.getElementById(`servicio-${a.dataset.pick}`);
    if (cb) cb.checked = true;
    show('servicio', { focus: false });
  });

  show('servicio', { focus: false });
})();
