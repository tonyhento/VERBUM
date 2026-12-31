/* VERBUM — travessia do dia.
   A rolagem vertical move a página para o lado, avança o relógio e muda a luz da paisagem.
   Sem JavaScript, no celular ou com "reduzir movimento", os momentos ficam um abaixo do outro. */
(function () {
  'use strict';
  const raiz = document.querySelector('.h');
  if (!raiz) return;

  const relogio = raiz.querySelector('.h-hora');
  const menosMovimento = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* Um valor por momento: início, manhã, meio-dia, tarde e noite */
  const MINUTOS = [422, 425, 750, 1090, 1330];
  const FUNDO = [[248, 247, 243], [248, 247, 243], [245, 245, 247], [244, 235, 221], [19, 63, 49]];
  const BRILHO = [1, 1.04, 1.1, 0.92, 0.42];
  const SATURACAO = [1, 1, 0.9, 1.1, 0.6];
  const VEU = [[190, 104, 40], [190, 104, 40], [190, 104, 40], [190, 104, 40], [10, 42, 32]];
  const VEU_FORCA = [0, 0, 0, 0.24, 0.4];
  const ULTIMO = 4;

  let modo = 'pilha';
  let altura = 0;
  let x = 0; // momento em tela, de 0 a 4
  let quadro = 0;

  const limitar = (v, min, max) => Math.max(min, Math.min(max, v));
  const curso = () => altura * 4.4;
  const posicao = () => limitar((-raiz.getBoundingClientRect().top / curso()) * ULTIMO, 0, ULTIMO);

  /* Cada momento descansa um pouco antes de seguir para o próximo */
  function alvo() {
    const p = posicao();
    const i = Math.min(ULTIMO - 1, Math.floor(p));
    const t = limitar((p - i - 0.16) / 0.68, 0, 1);
    return i + t * t * (3 - 2 * t);
  }

  function pintar() {
    const i = Math.min(ULTIMO - 1, Math.floor(x));
    const t = x - i;
    const entre = (a, b, k) => a + (b - a) * k;
    const mix = (v) => entre(v[i], v[i + 1], t);
    const cor = (v, k) => v[i].map((c, n) => Math.round(entre(c, v[i + 1][n], k))).join(',');
    const anoitecer = i === ULTIMO - 1;
    const noite = anoitecer && t > 0.5;
    const s = raiz.style;
    s.setProperty('--x', x.toFixed(4));
    s.setProperty('--fundo', 'rgb(' + cor(FUNDO, anoitecer ? limitar((t - 0.3) / 0.4, 0, 1) : t) + ')');
    s.setProperty('--tinta', noite ? '#FFFFFF' : '#17191A');
    s.setProperty('--marca', noite ? '#FFFFFF' : '#133F31');
    s.setProperty('--letra', noite ? '#133F31' : '#FFFFFF');
    s.setProperty('--br', mix(BRILHO).toFixed(3));
    s.setProperty('--sa', mix(SATURACAO).toFixed(3));
    s.setProperty('--ov', 'rgba(' + cor(VEU, t) + ',' + mix(VEU_FORCA).toFixed(3) + ')');
    const m = Math.round(mix(MINUTOS));
    relogio.textContent = Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0');
  }

  function passo() {
    quadro = 0;
    const a = alvo();
    x += (a - x) * 0.16;
    if (Math.abs(a - x) < 0.0008) x = a;
    pintar();
    if (x !== a) pedir();
  }
  function pedir() {
    if (!quadro && modo === 'pista') quadro = requestAnimationFrame(passo);
  }

  function ajustar() {
    const l = window.innerWidth;
    altura = window.innerHeight;
    modo = l < 720 || altura < 460 || menosMovimento.matches ? 'pilha' : 'pista';
    raiz.dataset.modo = modo;
    raiz.style.setProperty('--h', altura + 'px');
    raiz.style.height = modo === 'pista' ? altura * 5.4 + 'px' : '';
    if (modo === 'pista') {
      x = alvo();
      pintar();
    } else {
      ['--x', '--fundo', '--tinta', '--marca', '--letra', '--br', '--sa', '--ov'].forEach((v) => raiz.style.removeProperty(v));
    }
  }

  function ir(n) {
    if (modo !== 'pista') return;
    const topo = raiz.getBoundingClientRect().top + (limitar(n, 0, ULTIMO) / ULTIMO) * curso();
    window.scrollBy({ top: topo, behavior: 'smooth' });
  }

  window.addEventListener('resize', ajustar);
  window.addEventListener('scroll', pedir, { passive: true });
  menosMovimento.addEventListener('change', ajustar);

  raiz.querySelectorAll('[data-ir]').forEach((b) => b.addEventListener('click', () => ir(Number(b.dataset.ir))));
  raiz.querySelector('[data-antes]').addEventListener('click', () => ir(Math.ceil(posicao() - 0.05) - 1));
  raiz.querySelector('[data-depois]').addEventListener('click', () => ir(Math.floor(posicao() + 0.05) + 1));

  /* Teclado: ao focar algo de outro momento, a página vai até ele */
  raiz.addEventListener('focusin', (ev) => {
    const cena = ev.target.closest('[data-cena]');
    if (cena && ev.target.matches(':focus-visible')) ir(Number(cena.dataset.cena));
  });

  /* Passos do devocional */
  const abas = Array.from(raiz.querySelectorAll('[role="tab"]'));
  const telas = raiz.querySelectorAll('[data-etapa]');
  const texto = document.getElementById('etapa-texto');
  function abrir(n) {
    abas.forEach((a, i) => {
      a.setAttribute('aria-selected', String(i === n));
      a.tabIndex = i === n ? 0 : -1;
    });
    telas.forEach((t, i) => t.classList.toggle('oculta', i !== n));
    texto.textContent = abas[n].dataset.texto;
    texto.setAttribute('aria-labelledby', abas[n].id);
  }
  abas.forEach((a, i) => {
    a.addEventListener('click', () => abrir(i));
    a.addEventListener('keydown', (ev) => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[ev.key];
      if (!d) return;
      ev.preventDefault();
      const n = (i + d + abas.length) % abas.length;
      abrir(n);
      abas[n].focus();
    });
  });

  /* Cor do grifo: muda no texto e na tela do celular */
  const grifo = document.getElementById('grifo');
  const cores = raiz.querySelectorAll('[data-cor]');
  const grifos = raiz.querySelectorAll('[data-grifo]');
  cores.forEach((b) => b.addEventListener('click', () => {
    cores.forEach((c) => c.setAttribute('aria-pressed', String(c === b)));
    grifo.style.backgroundColor = b.dataset.cor;
    grifos.forEach((g) => g.classList.toggle('oculta', g.dataset.grifo !== b.dataset.cor));
  }));

  ajustar();
  if (location.hash.length > 1) {
    const destino = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (destino) destino.scrollIntoView({ behavior: 'auto' });
  }
})();

/* Instalar no celular: aba do sistema, botão do navegador */
(function () {
  'use strict';
  const abas = Array.from(document.querySelectorAll('.h-sist [role="tab"]'));
  if (!abas.length) return;
  function abrir(n) {
    abas.forEach((a, i) => {
      a.setAttribute('aria-selected', String(i === n));
      a.tabIndex = i === n ? 0 : -1;
      document.getElementById(a.getAttribute('aria-controls')).hidden = i !== n;
    });
  }
  abas.forEach((a, i) => {
    a.addEventListener('click', () => abrir(i));
    a.addEventListener('keydown', (ev) => {
      if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft') return;
      ev.preventDefault();
      abrir(1 - i);
      abas[1 - i].focus();
    });
  });
  /* O iPad se apresenta como Mac, mas tem toque */
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) abrir(1);

  /* O Chrome avisa quando dá para instalar com um toque */
  const instalar = document.querySelector('[data-instalar]');
  let convite = null;
  window.addEventListener('beforeinstallprompt', (ev) => {
    ev.preventDefault();
    convite = ev;
    instalar.hidden = false;
  });
  instalar.querySelector('button').addEventListener('click', async () => {
    if (!convite) return;
    convite.prompt();
    await convite.userChoice;
    convite = null;
    instalar.hidden = true;
  });
})();
