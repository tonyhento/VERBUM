/* VERBUM no celular: o leque dos horários e os recursos que passam de lado.
   O leque começa fechado e se abre; gira sozinho e espera quando alguém toca.
   Tocar num cartão faz ele crescer; o botão do meio fecha e abre. */
(function () {
  'use strict';
  const topo = document.querySelector('.m-topo');
  if (!topo) return;
  const q = (s) => document.querySelector(s);
  const calmo = window.matchMedia('(prefers-reduced-motion: reduce)');
  const celular = window.matchMedia('(max-width: 719px)');

  const MOMENTOS = [
    { nome: 'Início', min: 422, fundo: [248, 247, 243] },
    { nome: 'Manhã', min: 425, fundo: [240, 243, 234] },
    { nome: 'Meio-dia', min: 750, fundo: [245, 245, 247] },
    { nome: 'Tarde', min: 1090, fundo: [244, 235, 221] },
    { nome: 'Noite', min: 1330, fundo: [19, 63, 49] },
  ];
  const mod = (a, n) => ((a % n) + n) % n;
  const perto = (d, n) => mod(d + n / 2, n) - n / 2; // menor distância dando a volta
  const hora = (m) => Math.floor(mod(m, 1440) / 60) + ':' + String(mod(m, 1440) % 60).padStart(2, '0');

  const roda = q('.m-roda');
  const cartas = Array.from(roda.children);
  const textos = Array.from(document.querySelectorAll('.m-textos div'));
  const relogio = q('.m-hora b');
  const nome = q('.m-hora span');
  const centro = q('.m-centro');
  const pausa = q('.m-pausa');
  const grande = q('.m-grande');

  let pos = 0; // horário em tela; cresce sem parar, a volta é infinita
  let vel = 0;
  let alvo = null;
  let aberto = 0; // 0 fechado, 1 aberto
  let abrirAte = 0;
  let toque = null;
  let quadro = 0;
  let antes = 0;
  let parado = calmo.matches;
  let proximo = 0;
  let visivel = true;

  function pintar() {
    const i = Math.floor(pos);
    const f = pos - i;
    const a = MOMENTOS[mod(i, 5)];
    const b = MOMENTOS[mod(i + 1, 5)];
    const s = Math.max(0, Math.min(1, (f - 0.3) / 0.4));
    const cor = a.fundo.map((c, n) => Math.round(c + (b.fundo[n] - c) * s));
    const escuro = cor[0] < 130;
    topo.style.background = 'rgb(' + cor + ')';
    topo.style.color = escuro ? '#FFFFFF' : '#17191A';
    topo.style.setProperty('--ma', escuro ? '#FFFFFF' : '#133F31');
    topo.style.setProperty('--le', escuro ? '#133F31' : '#FFFFFF');
    relogio.textContent = hora(Math.round(a.min + mod(b.min - a.min, 1440) * f));
    const atual = mod(Math.round(pos), 5);
    nome.textContent = MOMENTOS[atual].nome;
    roda.setAttribute('aria-valuenow', atual + 1);
    roda.setAttribute('aria-valuetext', MOMENTOS[atual].nome + ', ' + hora(MOMENTOS[atual].min));
    textos.forEach((t, n) => {
      const d = Math.abs(perto(n - pos, 5));
      t.style.opacity = Math.max(0, 1 - d * 2.4);
      t.style.transform = 'translateY(' + Math.min(1, d) * 10 + 'px)';
      t.setAttribute('aria-hidden', String(n !== atual));
    });
    cartas.forEach((c, k) => {
      const d = perto(k - pos, 10);
      c.style.transform = 'translateY(' + (1 - aberto) * 34 + 'px) rotate(' + d * (36 * aberto + 3.2 * (1 - aberto)) + 'deg)';
      c.style.zIndex = 20 - Math.round(Math.abs(d) * 2);
      c.style.opacity = aberto < 0.5 && Math.abs(d) > 2.5 ? 0 : 1;
    });
  }

  function passo(t) {
    const dt = Math.min(0.032, (t - antes) / 1000 || 0.016);
    antes = t;
    if (!toque) {
      if (alvo !== null) {
        const mola = 60;
        vel += ((alvo - pos) * mola - vel * 2 * Math.sqrt(mola)) * dt;
        pos += vel * dt;
        if (Math.abs(alvo - pos) < 0.002 && Math.abs(vel) < 0.02) { pos = alvo; vel = 0; alvo = null; }
      } else if (vel) {
        vel *= Math.exp(-1.7 * dt);
        pos += vel * dt;
        if (Math.abs(vel) < 0.8) alvo = Math.round(pos + vel * 0.3);
      }
    }
    aberto += (abrirAte - aberto) * (1 - Math.exp(-7 * dt));
    if (Math.abs(abrirAte - aberto) < 0.002) aberto = abrirAte;
    pintar();
    quadro = toque || alvo !== null || vel || aberto !== abrirAte ? requestAnimationFrame(passo) : 0;
  }
  function andar() {
    if (calmo.matches && !toque) {
      pos = alvo === null ? Math.round(pos) : alvo;
      alvo = null; vel = 0; aberto = abrirAte;
      pintar();
    } else if (!quadro) {
      antes = performance.now();
      quadro = requestAnimationFrame(passo);
    }
  }
  const ir = (n) => { alvo = n; andar(); };
  const esperar = (ms) => { proximo = performance.now() + ms; };

  function leque(abre) {
    abrirAte = abre ? 1 : 0;
    centro.setAttribute('aria-expanded', String(abre));
    centro.setAttribute('aria-label', abre ? 'Fechar o leque de horários' : 'Abrir o leque de horários');
    esperar(4000);
    andar();
  }
  centro.addEventListener('click', () => leque(!abrirAte));

  /* arrastar gira em volta do centro; soltar com força faz embalar */
  function angulo(ev) {
    const r = roda.getBoundingClientRect();
    return (Math.atan2(ev.clientX - (r.left + r.width / 2), r.bottom - ev.clientY + 10) * 180) / Math.PI / 36;
  }
  roda.addEventListener('pointerdown', (ev) => {
    if (ev.button) return;
    toque = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, g: angulo(ev), pos: pos, andou: false, carta: ev.target.closest('.m-carta'), hist: [] };
    vel = 0;
    alvo = null;
  });
  roda.addEventListener('pointermove', (ev) => {
    if (!toque || ev.pointerId !== toque.id || aberto < 0.5) return;
    if (!toque.andou) {
      if (Math.hypot(ev.clientX - toque.x, ev.clientY - toque.y) < 6) return;
      toque.andou = true;
      toque.g = angulo(ev);
      roda.setPointerCapture(ev.pointerId);
    }
    const g = angulo(ev);
    pos -= perto(g - toque.g, 10);
    toque.g = g;
    const t = performance.now();
    toque.hist.push([t, pos]);
    toque.hist = toque.hist.filter((h) => t - h[0] < 90);
    andar();
  });
  function soltar(ev) {
    if (!toque || ev.pointerId !== toque.id) return;
    const t = toque;
    toque = null;
    esperar(6000);
    if (t.andou) {
      const h = t.hist;
      const agora = performance.now();
      const v = h.length > 1 && agora - h[h.length - 1][0] < 60 ? (pos - h[0][1]) / Math.max(0.016, (agora - h[0][0]) / 1000) : 0;
      vel = Math.max(-16, Math.min(16, v));
      if (Math.abs(vel) < 0.8) { vel = 0; alvo = Math.round(pos); }
      andar();
      return;
    }
    if (ev.type === 'pointercancel' || !t.carta) { ir(Math.round(pos)); return; }
    if (!abrirAte) { leque(true); return; }
    const n = Math.round(t.pos + perto(Number(t.carta.dataset.k) - t.pos, 10));
    ir(n);
    setTimeout(() => crescer(mod(n, 5)), Math.abs(n - t.pos) > 0.1 && !calmo.matches ? 420 : 0);
  }
  roda.addEventListener('pointerup', soltar);
  roda.addEventListener('pointercancel', soltar);
  roda.addEventListener('keydown', (ev) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[ev.key];
    if (d) {
      ev.preventDefault();
      esperar(6000);
      ir((alvo === null ? Math.round(pos) : alvo) + d);
    } else if (ev.key === 'Enter') crescer(mod(Math.round(pos), 5));
  });

  /* o cartão vira a tela do horário */
  function crescer(n) {
    if (grande.open) return;
    const r = roda.getBoundingClientRect();
    const meio = r.left + r.width / 2;
    grande.style.setProperty('--de', Math.max(0, r.top) + 'px ' + (innerWidth - meio - 71) + 'px ' + Math.max(0, innerHeight - r.top - 166) + 'px ' + (meio - 71) + 'px round 20px');
    grande.querySelectorAll('article').forEach((a, k) => { a.hidden = k !== n; });
    grande.showModal();
    grande.scrollTop = 0;
    document.documentElement.style.overflow = 'hidden';
    grande.getBoundingClientRect();
    grande.classList.add('m-on');
  }
  function fechar() {
    grande.classList.remove('m-on');
    setTimeout(() => grande.close(), calmo.matches ? 0 : 480);
  }
  q('.m-fechar').addEventListener('click', fechar);
  grande.addEventListener('cancel', (ev) => { ev.preventDefault(); fechar(); });
  grande.addEventListener('close', () => {
    grande.classList.remove('m-on');
    document.documentElement.style.overflow = '';
    esperar(5000);
  });

  /* girar sozinho */
  const rotulo = () => { pausa.textContent = parado ? 'Girar' : 'Pausar'; pausa.setAttribute('aria-label', parado ? 'Girar os horários sozinho' : 'Pausar o giro dos horários'); };
  pausa.addEventListener('click', () => { parado = !parado; if (!parado && !abrirAte) leque(true); esperar(500); rotulo(); });
  new IntersectionObserver((e) => { visivel = e[0].isIntersecting; }, { threshold: 0.5 }).observe(topo);
  setInterval(() => {
    if (parado || !visivel || !abrirAte || toque || alvo !== null || vel || grande.open || document.hidden || !celular.matches) return;
    if (roda.matches(':focus-visible') || performance.now() < proximo) return;
    esperar(4200);
    ir(Math.round(pos) + 1);
  }, 250);

  rotulo();
  pintar();
  if (calmo.matches) leque(true);
  else setTimeout(() => leque(true), 900);

  /* Instalar: quando o navegador permite, instala direto; senão, leva aos passos */
  q('.m-inst').addEventListener('click', (ev) => {
    const pronto = q('[data-instalar]');
    if (!pronto || pronto.hidden) return;
    ev.preventDefault();
    pronto.querySelector('button').click();
  });

  /* recursos */
  const trilha = q('.m-trilha');
  const pontos = Array.from(document.querySelectorAll('.m-pontos button'));
  const largura = () => trilha.children[1].offsetLeft - trilha.children[0].offsetLeft;
  const mostrar = (n) => trilha.scrollTo({ left: n * largura(), behavior: calmo.matches ? 'auto' : 'smooth' });
  pontos.forEach((b, n) => b.addEventListener('click', () => mostrar(n)));
  trilha.addEventListener('scroll', () => {
    const fim = trilha.scrollLeft > trilha.scrollWidth - trilha.clientWidth - 4;
    const n = fim ? pontos.length - 1 : Math.round(trilha.scrollLeft / largura());
    pontos.forEach((b, k) => (k === n ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
  }, { passive: true });
  let puxa = null; // com o mouse, arrastar também funciona
  trilha.addEventListener('pointerdown', (ev) => {
    if (ev.pointerType !== 'mouse') return;
    puxa = { x: ev.clientX, de: trilha.scrollLeft };
    trilha.setPointerCapture(ev.pointerId);
  });
  trilha.addEventListener('pointermove', (ev) => {
    if (!puxa) return;
    trilha.classList.add('m-puxa');
    trilha.scrollLeft = puxa.de - (ev.clientX - puxa.x);
  });
  const largar = (ev) => {
    if (!puxa) return;
    const d = ev.clientX - puxa.x;
    const n = Math.round(puxa.de / largura()) - (Math.abs(d) > 30 ? Math.sign(d) : 0);
    puxa = null;
    mostrar(Math.max(0, Math.min(pontos.length - 1, n)));
    setTimeout(() => trilha.classList.remove('m-puxa'), 450);
  };
  trilha.addEventListener('pointerup', largar);
  trilha.addEventListener('pointercancel', largar);
})();
