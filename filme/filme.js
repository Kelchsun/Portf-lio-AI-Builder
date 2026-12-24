import * as T from './three.js';
import { DUR, ESPERA, CARIMBO, TOPO, PULOS, PULOS_58, MARCAS, LEITURA, PONTEIRO, CANCELA, ESMAGA, LETRAS } from './tempo.js';

const C = { ink: '#171915', papel: '#f3efe5', card: '#fffdf7', lima: '#c5f36b', verde: '#38711d', aqua: '#bdeee2', lilas: '#cbbcff', ambar: '#ffd99a', coral: '#ff8f73' };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, k) => a + (b - a) * k;
const passo = (t, a, b) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };
const saida = k => 1 - (1 - clamp(k)) ** 3;
// mola subamortecida: 0 em t=0, assenta em 1
const mola = (t, freq = 2.6, am = .5) => t <= 0 ? 0 : 1 - Math.exp(-am * freq * 6.283 * t) * (Math.cos(freq * 6.283 * Math.sqrt(1 - am * am) * t) + am / Math.sqrt(1 - am * am) * Math.sin(freq * 6.283 * Math.sqrt(1 - am * am) * t));
const acaso = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

export async function criarFilme(canvas) {
  const [letras] = await Promise.all([
    fetch('./letras.json').then(r => r.json()),
    ...[['Archivo Black', './archivo-black.woff2'], ['Inter', './inter.woff2']].map(async ([n, u]) => document.fonts.add(await new FontFace(n, `url(${u})`).load())),
  ]);
  const fonte = new T.FontLoader().parse(letras);
  const R = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap;
  const cena = new T.Scene(), cam = new T.PerspectiveCamera(30, 16 / 9, .5, 260);
  cena.background = new T.Color(C.papel); cena.fog = new T.Fog(C.papel, 42, 95);
  const pm = new T.PMREMGenerator(R); cena.environment = pm.fromScene(new T.RoomEnvironment(), .04).texture; cena.environmentIntensity = .24;
  const sol = new T.DirectionalLight('#fff3dc', 2.35); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -26, right: 26, top: 24, bottom: -20, near: 1, far: 90 }); sol.shadow.bias = -.0006; sol.shadow.normalBias = .03; sol.shadow.radius = 5;
  cena.add(sol, sol.target, new T.HemisphereLight('#ffffff', '#e6dcc4', .8));

  const mat = (color, roughness = .62, mais = {}) => new T.MeshStandardMaterial({ color, roughness, ...mais });
  const M = Object.fromEntries(Object.entries(C).map(([k, v]) => [k, mat(v)]));
  const malha = (geo, m, x = 0, y = 0, z = 0, pai = cena) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; pai.add(o); return o; };
  const caixa = (w, h, d, r, m, x, y, z, pai) => malha(new T.RoundedBoxGeometry(w, h, d, 4, r), m, x, y, z, pai);
  const grupo = (x = 0, y = 0, z = 0, pai = cena) => { const g = new T.Group(); g.position.set(x, y, z); pai.add(g); return g; };
  const lados = { lima: mat(C.lima), verde: mat(C.verde), card: mat(C.card) };
  // cada letra é uma malha com a origem no pé, para poder cair, inclinar e ser esmagada sozinha
  function palavra(txt, tam, x, y, z, lado = lados.lima, frente = M.ink, fundo = .28) {
    const g = grupo(x, y, z), esc = tam / letras.resolution, itens = []; let cx = 0;
    for (const ch of txt) {
      const ha = letras.glyphs[ch].ha * esc * .965;
      if (ch !== ' ') {
        const geo = new T.TextGeometry(ch, { font: fonte, size: tam, depth: tam * fundo, curveSegments: 7, bevelEnabled: true, bevelSize: tam * .008, bevelThickness: tam * .012, bevelSegments: 2 });
        geo.translate(-ha / 2, 0, -tam * fundo);
        const p = grupo(cx + ha / 2, 0, 0, g); malha(geo, [frente, lado], 0, 0, 0, p); itens.push(p);
      }
      cx += ha;
    }
    g.position.x -= cx / 2; return { g, itens, larg: cx };
  }
  const tela = (w, h, pinta) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); pinta(g, w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return { t, g, c }; };

  // ---------- chão com a grade do portfólio
  const grade = tela(512, 512, (g, w) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); g.strokeStyle = 'rgba(23,25,21,.13)'; g.lineWidth = 3; g.strokeRect(0, 0, w, w); }).t;
  grade.wrapS = grade.wrapT = T.RepeatWrapping; grade.repeat.set(130, 60);
  const chaoM = mat(C.papel, .95, { map: grade, envMapIntensity: .5 });
  const chao = malha(new T.PlaneGeometry(390, 180), chaoM, 55, 0, 0); chao.rotation.x = -Math.PI / 2; chao.castShadow = false;
  const ondaM = mat(C.lima, .95, { map: grade, envMapIntensity: .5 });
  const uvOnda = new T.CircleGeometry(1, 96);
  const onda = malha(uvOnda, ondaM, 62, .02, 0); onda.rotation.x = -Math.PI / 2; onda.castShadow = false;
  ondaM.map = null;

  // ---------- papel genérico das pilhas
  const verso = tela(384, 512, (g, w, h) => {
    g.fillStyle = C.card; g.fillRect(0, 0, w, h); g.fillStyle = C.ink; g.font = '30px "Archivo Black"'; g.fillText('MANIFESTAÇÃO', 32, 62);
    g.fillStyle = 'rgba(23,25,21,.32)'; for (let i = 0; i < 9; i++) g.fillRect(32, 104 + i * 40, (w - 64) * (.55 + .45 * acaso(i + 3)), 12); g.strokeStyle = C.ink; g.lineWidth = 7; g.strokeRect(0, 0, w, h);
  }).t;
  const papelM = [M.card, M.card, mat('#fff', .8, { map: verso }), M.card, M.card, M.card];
  const NP = 330, pilhas = new T.InstancedMesh(new T.BoxGeometry(2.4, .075, 3.2), papelM, NP); pilhas.castShadow = pilhas.receiveShadow = true; pilhas.frustumCulled = false; cena.add(pilhas); for (let i = 0; i < NP; i++) pilhas.setColorAt(i, new T.Color(['#ffffff', '#ffffff', '#f4ead4', '#ffffff', '#e9e4ff', '#ffffff', '#dff5ee'][i % 7]));
  const torres = [[0, 0, 72], [-4.1, -.6, 60], [-8.1, .5, 44], [4.3, -1.9, 50], [8, -.9, 28], [-6.2, 4.1, 26], [-11.8, -1, 34]];
  const folhas = []; const O = new T.Object3D();
  torres.forEach(([x, z, n], k) => { for (let i = 0; i < n; i++) { const s = k * 100 + i; folhas.push({ x: x + (acaso(s) - .5) * .5, z: z + (acaso(s + .3) - .5) * .5, y: .04 + i * (k ? .078 : TOPO / 72), ry: (acaso(s + .6) - .5) * .5, cai: -4.6 + 9 * (i / n) ** .8 + acaso(s) * .3, s }); } });
  function moverPilhas(t) {
    pilhas.visible = t < 13; if (!pilhas.visible) return;
    folhas.forEach((f, i) => {
      const k = clamp((t - f.cai) / 1.1), alto = (1 - k * k) * 15, solto = 1 - k;
      O.position.set(f.x + Math.sin(solto * 7 + f.s) * solto * 2.2, f.y + alto, f.z + Math.cos(solto * 6 + f.s) * solto * 1.4);
      O.rotation.set(Math.sin(solto * 9 + f.s) * solto * .9, f.ry + solto * 3, Math.cos(solto * 8 + f.s) * solto * .9);
      O.scale.setScalar(k > 0 ? 1 : 0); O.updateMatrix(); pilhas.setMatrixAt(i, O.matrix);
    });
    for (let i = folhas.length; i < NP; i++) { O.scale.setScalar(0); O.updateMatrix(); pilhas.setMatrixAt(i, O.matrix); }
    pilhas.instanceMatrix.needsUpdate = true;
  }

  // ---------- personagem: uma folha com olhos, braços e pernas
  function folha(num, cor) {
    const raiz = grupo(), corpo = grupo(0, .55, 0, raiz), L = 2.6, A = 3.4;
    const pinta = tela(780, 1020, () => {}); let chave = '';
    const geo = new T.BoxGeometry(L, A, .1, 1, 14, 1); geo.translate(0, A / 2, 0); const base = geo.attributes.position.array.slice();
    malha(geo, [M.card, M.card, M.card, M.card, mat('#fff', .75, { map: pinta.t }), mat(cor)], 0, 0, 0, corpo);
    const olhos = [-.42, .42].map(x => { const o = grupo(x, A * .8, .06, corpo); malha(new T.SphereGeometry(.17, 24, 18), mat(C.ink, .18), 0, 0, 0, o).scale.set(1, 1.35, .45); const b = malha(new T.SphereGeometry(.055, 12, 10), new T.MeshBasicMaterial({ color: '#fff' }), .05, .09, .075, o); b.castShadow = false; return o; });
    const membro = (x, y, comp, pai) => { const g = grupo(x, y, 0, pai); malha(new T.CapsuleGeometry(.075, comp, 6, 12), M.ink, 0, -comp / 2, 0, g); return g; };
    const pernas = [-.5, .5].map(x => { const p = membro(x, .6, .5, raiz); caixa(.34, .18, .5, .08, M.ink, 0, -.5, .1, p); return p; });
    const bracos = [-1, 1].map(s => membro(s * (L / 2 - .02), A * .5, .85, corpo));
    function rosto(e) {
      const k = JSON.stringify(e); if (k === chave) return; chave = k; const g = pinta.g, W = 780;
      const F = '"Archivo Black"', I = '600 41px Inter';
      g.fillStyle = C.card; g.fillRect(0, 0, W, 1020); g.fillStyle = cor; g.fillRect(0, 0, W, 74);
      g.fillStyle = C.ink; g.font = `31px ${F}`; g.fillText('MANIFESTAÇÃO', 44, 49); g.textAlign = 'right'; g.fillText('Nº ' + num, W - 44, 49); g.textAlign = 'left';
      g.lineWidth = 11; g.lineCap = 'round'; g.strokeStyle = C.ink; g.beginPath();
      if (e.boca === 'o') g.ellipse(390, 302, 17, 22, 0, 0, 7); else if (e.boca === 'riso') g.arc(390, 266, 50, .35, Math.PI - .35); else if (e.boca === 'triste') g.arc(390, 340, 42, Math.PI + .5, -.5); else { g.moveTo(364, 298); g.lineTo(416, 298); } g.stroke();
      const linhas = num === '0142' ? ['Meu carro está na oficina', 'há 40 dias e ninguém', 'dá retorno do sinistro.'] : ['Fui cobrado e não sei', 'por quê. Era isso', 'que vocês diziam?'];
      const lido = i => clamp(e.lido - i); // cada linha é lida em sequência
      g.font = I; const realce = (i, s, c) => { const x = 44 + g.measureText(linhas[i].split(s)[0]).width; g.fillStyle = c; g.fillRect(x - 6, 408 + i * 66 - 39, (g.measureText(s).width + 12) * lido(i), 52); };
      if (num === '0142') { realce(0, 'carro', C.aqua); realce(1, '40 dias', C.lima); realce(2, 'sinistro', C.lilas); }
      g.font = I; g.fillStyle = C.ink; linhas.forEach((s, i) => g.fillText(s, 44, 408 + i * 66));
      g.fillStyle = 'rgba(23,25,21,.16)'; g.fillRect(44, 578, W - 88, 4); g.fillStyle = C.ink;
      g.fillText('CPF', 44, 652); g.fillText('E-mail', 44, 718); g.fillText('000.000.000-00', 210, 652); g.fillText('cliente@exemplo.com', 210, 718);
      g.fillStyle = C.ink; ['000.000.000-00', 'cliente@exemplo.com'].forEach((s, i) => g.fillRect(202, 612 + i * 66, (g.measureText(s).width + 16) * lido(3 + i), 54));
      if (e.marcas) [['Auto', C.aqua, 44, 160], ['Sinistro', C.lilas, 222, 238], [num === '0142' ? '91%' : '58%', num === '0142' ? C.lima : C.coral, 478, 150]].slice(0, e.marcas).forEach(([s, c, x, w]) => { g.fillStyle = c; g.strokeStyle = C.ink; g.lineWidth = 5; g.beginPath(); g.roundRect(x, 800, w, 82, 41); g.fill(); g.stroke(); g.fillStyle = C.ink; g.font = `37px ${F}`; g.textAlign = 'center'; g.fillText(s, x + w / 2, 855); g.textAlign = 'left'; });
      if (e.carimbo) { g.save(); g.translate(395, 640); g.rotate(-.2); g.fillStyle = 'rgba(197,243,107,.9)'; g.strokeStyle = C.verde; g.lineWidth = 17; g.beginPath(); g.roundRect(-315, -100, 630, 200, 34); g.fill(); g.stroke(); g.fillStyle = C.verde; g.font = `98px ${F}`; g.textAlign = 'center'; g.fillText('APROVADO', 0, 36); g.restore(); }
      g.strokeStyle = C.ink; g.lineWidth = 16; g.strokeRect(0, 0, W, 1020); pinta.t.needsUpdate = true;
    }
    function posar(p) { // curva, esmaga, olha, pisca
      const a = geo.attributes.position.array; for (let i = 0; i < a.length; i += 3) { const y = base[i + 1] / A; a[i + 2] = base[i + 2] + p.curva * y * y; } geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
      const e = p.esmaga; raiz.scale.set(1 / Math.sqrt(e), e, 1 / Math.sqrt(e));
      olhos.forEach((o, i) => { o.position.set((i ? .42 : -.42) + p.olhar[0] * .12, A * .8 + p.olhar[1] * .1, .06 + p.curva * .64); o.scale.set(p.susto, p.susto * p.pisca, 1); });
      pernas.forEach((g, i) => { g.rotation.x = (i ? 1 : -1) * p.perna; g.scale.y = 1 - .35 * p.ar; });
      bracos[0].rotation.z = -.35 - p.braco[0]; bracos[1].rotation.z = .35 + p.braco[1];
    }
    return { raiz, corpo, rosto, posar };
  }
  function percurso(pulos, t, ini) {
    let de = ini, r = { x: ini[0], y: ini[1], z: ini[2], ar: 0, desde: 9, prox: 9, vx: 0 };
    for (const [a, b, x, y, z, h] of pulos) {
      if (t < a) { r.prox = a - t; return r; }
      if (t < b) { const k = (t - a) / (b - a); return { x: mix(de[0], x, k), y: mix(de[1], y, k) + 4 * h * k * (1 - k), z: mix(de[2], z, k), ar: Math.sin(k * Math.PI), desde: 9, prox: 9, vx: x - de[0], k }; }
      de = [x, y, z]; r = { x, y, z, ar: 0, desde: t - b, prox: 9, vx: 0 };
    }
    return r;
  }
  const corpoDe = p => (1 + .14 * p.ar) * (1 - .3 * Math.exp(-p.desde * 9) * Math.cos(p.desde * 26)) * (1 - .16 * clamp(1 - p.prox / .12) * (p.prox < 9 ? 1 : 0));
  const heroi = folha('0142', C.lima), outra = folha('0097', C.coral);

  const titulos = []; // [palavra, entra, sai]
  const titulo = (entra, sai, ...a) => { const w = palavra(...a); titulos.push([w, entra, sai]); return w; };

  // ---------- cenário 1: a pilha
  titulo(-2, 6.6, 'TODO DIA,', 3.4, -1, 10.6, -9); titulo(-2, 6.7, 'A MESMA PILHA.', 3.4, -1, 7.1, -9);

  // ---------- cenário 2: a IA lê
  titulo(6.9, 13.6, 'A IA SUGERE.', 3.3, 22, 10.2, -5);
  const portal = grupo(22, 0, -.6);
  for (const s of [-1, 1]) { caixa(.9, 7.2, 1.5, .3, M.lima, s * 3, 3.6, 0, portal); caixa(1.7, .5, 2.4, .2, M.ink, s * 3, .25, 0, portal); }
  caixa(6.9, 1.1, 1.5, .3, M.lima, 0, 7, 0, portal);
  const astro = grupo(0, 7, .95, portal); for (let i = 0; i < 4; i++) caixa(1.25, .2, .2, .09, M.ink, 0, 0, 0, astro).rotation.z = i * Math.PI / 4;
  const luz = grupo(0, 0, 1, portal); caixa(5.4, .2, .28, .09, mat(C.ink, .4), 0, 0, 0, luz);
  const feixeM = new T.MeshBasicMaterial({ color: C.lima, transparent: true, opacity: .4, side: T.DoubleSide, depthWrite: false });
  const feixe = new T.Mesh(new T.PlaneGeometry(5, .55), feixeM); feixe.position.set(0, .34, -.02); luz.add(feixe);
  const marcas = [['AUTO', M.aqua, -4.9, 5.4], ['SINISTRO', M.lilas, 5.7, 5.2], ['91%', M.lima, 5.1, 2.7]].map(([s, m, x, y]) => {
    const g = grupo(22, 3, .7), p = palavra(s, .72, 0, 0, 0, M.ink, M.ink, .1); p.g.position.set(-p.larg / 2, -.36, .24); g.add(p.g); caixa(p.larg + 1.05, 1.5, .4, .19, m, 0, 0, 0, g); caixa(p.larg + 1.17, 1.62, .3, .14, M.ink, 0, 0, -.1, g); return { g, x, y };
  });

  // ---------- cenário 3: o código confere
  titulo(13.9, 19.6, 'O CÓDIGO', 3, 42.5, 10.5, -8); titulo(14.1, 19.7, 'CONFERE.', 3, 42.5, 7.2, -8);
  const mostrador = grupo(42, 2.6, -3.2);
  const arco = (de, ate, m, r1 = 1.75, r2 = 2.65) => { const s = Math.PI * (1 - ate / 100), g = new T.RingGeometry(r1, r2, 48, 1, s, Math.PI * (ate - de) / 100); return malha(g, m, 0, 0, .33, mostrador); };
  const costas = malha(new T.CylinderGeometry(3, 3, .5, 64, 1, false, Math.PI / 2, Math.PI), M.card, 0, 0, 0, mostrador); costas.rotation.x = Math.PI / 2; costas.rotation.y = 0;
  caixa(6.1, .5, .8, .15, M.ink, 0, -.2, 0, mostrador); caixa(.6, 2.6, .6, .15, M.ink, 0, -1.4, -.1, mostrador);
  arco(0, 69.4, M.coral); arco(70.6, 100, mat(C.lima));
  const setenta = palavra('70%', .62, 0, 0, 0, M.ink, M.ink, .12); mostrador.add(setenta.g); setenta.g.position.set(1.55, 2.8, 0);
  const ponteiro = grupo(0, 0, .5, mostrador); caixa(.17, 2.3, .14, .06, M.ink, 0, 1.1, 0, ponteiro); malha(new T.SphereGeometry(.34, 24, 16), M.ink, 0, 0, 0, ponteiro);
  const poste = grupo(42.6, 0, -1.9); caixa(.8, 2.3, .8, .2, M.ink, 0, 1.15, 0, poste);
  const cancela = grupo(0, 1.9, .1, poste); for (let i = 0; i < 7; i++) caixa(.24, .34, .72, .07, i % 2 ? M.card : M.coral, .5, 0, .35 + i * .7, cancela);
  const tapete = caixa(6, .08, 3.4, .04, M.coral, 35.6, .04, 4.1); tapete.castShadow = false;
  const fila = palavra('FILA HUMANA', .8, 35.6, .02, 6.3, M.coral, M.ink, .4);

  // ---------- cenário 4: a pessoa aprova
  for (const [i, s, z] of [[21.3, 'UMA PESSOA', 5], [21.9, 'APROVA.', 7.2]]) titulo(i, 27.6, s, 2, 62, .3, z).g.rotation.x = -Math.PI / 2; // deitado no chão: o carimbo não tapa
  const base = malha(new T.CylinderGeometry(4.3, 4.5, .3, 72), M.card, 62, .15, -1.6);
  const aro = malha(new T.TorusGeometry(4.35, .07, 12, 90), M.ink, 62, .3, -1.6); aro.rotation.x = Math.PI / 2;
  const carimbo = grupo(62, 9, -1.55);
  caixa(3.5, .3, 2, .1, mat(C.verde, .8), 0, .15, 0, carimbo); caixa(3.8, .8, 2.3, .2, M.ink, 0, .7, 0, carimbo);
  malha(new T.LatheGeometry([[0, 0], [1, 0], [.82, .25], [.42, .8], [.36, 1.5], [.6, 2.1], [.92, 2.55], [1.02, 3.05], [.84, 3.55], [.42, 3.85], [0, 3.92]].map(p => new T.Vector2(...p)), 48), mat(C.lima, .3), 0, 1.05, 0, carimbo);
  const NC = 170, confete = new T.InstancedMesh(new T.BoxGeometry(.34, .02, .46), mat('#fff', .7, { side: T.DoubleSide }), NC); confete.castShadow = true; confete.frustumCulled = false; cena.add(confete);
  [C.card, C.ink, C.lilas, C.coral, C.aqua, C.ambar].forEach((c, j, a) => { for (let i = j; i < NC; i += a.length) confete.setColorAt(i, new T.Color(c)); });
  function moverConfete(t) {
    const s = t - CARIMBO; confete.visible = s > 0 && s < 6; if (!confete.visible) return;
    for (let i = 0; i < NC; i++) {
      const a = acaso(i) * 6.283, v = 3 + acaso(i + .2) * 11, vy = 9 + acaso(i + .4) * 13, q = (1 - Math.exp(-1.3 * s)) / 1.3; // arrasto do ar
      const y = .4 + (vy + 7) * q - 7 * s; O.position.set(62 + Math.cos(a) * v * q, Math.max(.05, y), -1.5 + Math.sin(a) * v * q);
      y > .05 ? O.rotation.set(s * (3 + acaso(i) * 6), i, s * (2 + acaso(i + .5) * 5)) : O.rotation.set(0, i, 0); O.scale.setScalar(clamp(s * 12)); O.updateMatrix(); confete.setMatrixAt(i, O.matrix);
    }
    confete.instanceMatrix.needsUpdate = true;
  }

  // ---------- cenário 5: 3 min viram 30 s
  const tres = palavra('3 MIN', 5.2, 91, .02, -3, lados.card), trinta = palavra('30 S', 6.4, 91, 0, -3, lados.card), cert = palavra('POR CERTIFICADO', 1.35, 91, .02, 2.6, lados.card);
  const certT = tela(640, 450, (g, w, h) => { g.fillStyle = C.card; g.fillRect(0, 0, w, h); g.strokeStyle = C.ink; g.lineWidth = 8; g.strokeRect(24, 24, w - 48, h - 48); g.textAlign = 'center'; g.fillStyle = C.ink; g.font = '56px "Archivo Black"'; g.fillText('CERTIFICADO', w / 2, 142); g.fillStyle = 'rgba(23,25,21,.3)'; g.fillRect(150, 190, 340, 14); g.fillRect(200, 226, 240, 14); g.fillStyle = C.lima; g.beginPath(); g.arc(500, 335, 48, 0, 7); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 6; g.stroke(); g.beginPath(); g.moveTo(480, 336); g.lineTo(495, 352); g.lineTo(522, 318); g.stroke(); g.fillRect(90, 340, 200, 7); }).t;
  const NV = 64, voo = new T.InstancedMesh(new T.BoxGeometry(2.3, 1.62, .04), [M.card, M.card, M.card, M.card, mat('#fff', .7, { map: certT }), M.card], NV); voo.castShadow = true; voo.frustumCulled = false; cena.add(voo);
  function moverVoo(t) {
    voo.visible = t > ESMAGA && t < 37; if (!voo.visible) return;
    for (let i = 0; i < NV; i++) { // revoada em arco, da esquerda para a direita, por trás e por cima do número
      const s = (t - ESMAGA - i * .055) / 2.6, k = clamp(s), f = acaso(i), z = -6 - acaso(i + .3) * 7;
      O.position.set(mix(76, 112, k) + f * 3, 1.5 + Math.sin(k * Math.PI) * (7 + f * 6) + Math.sin(t * 5 + i) * .3, z);
      O.rotation.set(Math.sin(t * 4 + i) * .35, Math.sin(t * 3 + i * 2) * .5, .5 - k + Math.sin(t * 3.4 + i) * .2); O.scale.setScalar(s > 0 && s < 1 ? Math.min(1, s * 9, (1 - s) * 9) : 0); O.updateMatrix(); voo.setMatrixAt(i, O.matrix);
    }
    voo.instanceMatrix.needsUpdate = true;
  }

  // ---------- cenário 6: assinatura
  const nome1 = palavra('KELVIN', 3.9, 117.5, 6.7, -4, lados.card), nome2 = palavra('DE SOUZA SILVA', 1.95, 117.5, 4.1, -4, lados.card), nome3 = palavra('AI BUILDER', 2.95, 117.5, .02, -4, lados.verde, M.card);
  const selo = grupo(128.6, 8.6, -3.8); const disco = malha(new T.CylinderGeometry(1.7, 1.7, .5, 64), M.ink, 0, 0, 0, selo); disco.rotation.x = Math.PI / 2;
  for (let i = 0; i < 4; i++) caixa(2.3, .36, .25, .1, M.lima, 0, 0, .3, selo).rotation.z = i * Math.PI / 4;

  // ---------- câmera: [t, px,py,pz, ax,ay,az, fov]
  const K = [
    [0, -7, 3.2, 22, -2.4, 7.4, -3, 40], [3.1, 0, 5.4, 22, -.8, 7.4, -3, 38], [4.7, 1.2, 7, 19, .2, 7.6, 0, 36], [6, 11, 4.4, 18, 9, 4, 0, 37], [8, 21.4, 5, 22, 22, 6.3, 0, 37],
    [9.3, 21, 4, 12, 22, 3.4, 0, 32], [10.7, 22.4, 4, 12, 22, 3.3, 0, 32], [12.2, 23, 5, 22, 22.2, 6.5, 0, 37], [13, 23.6, 5, 22, 22.6, 6.4, 0, 37], [15, 43.4, 6, 23, 40, 5.7, 0, 39], [18, 44.6, 6, 22.4, 40.6, 5.7, 0, 39],
    [19.5, 51, 5, 20, 48.5, 4, 0, 37], [21.2, 62, 12, 22, 62, 2.6, 0, 40], [22.6, 62, 14.2, 16.4, 62, 1.7, .6, 41], [ESPERA, 62, 14, 16, 62, 1.7, .6, 41], [24.8, 62, 15.4, 17.2, 62, 1.7, .6, 42],
    [26, 62, 14, 20, 62, 2, .4, 40], [27.3, 62, 5.5, 18.5, 62, 3.9, -1, 34], [29.6, 87, 3.4, 23, 89, 4.2, -2, 33], [ESMAGA, 87.6, 3, 20, 89, 4.4, -2, 34], [33.6, 90, 3.6, 24, 89.6, 5.6, -2, 37],
    [36.2, 113, 4.6, 27, 116.6, 5.5, -2, 34], [38, 115.4, 4.2, 25, 117.4, 5.5, -2, 34], [DUR, 117, 4.6, 26.4, 117.6, 5.5, -2, 34],
  ];
  const incl = K.map((k, i) => k.map((v, j) => { if (!i || i === K.length - 1) return 0; const a = K[i - 1], b = K[i + 1], d1 = (v - a[j]) / (k[0] - a[0]), d2 = (b[j] - v) / (b[0] - k[0]); return d1 * d2 <= 0 ? 0 : 2 * d1 * d2 / (d1 + d2); })); // sem ultrapassar o alvo
  function camera(t, vivo, jit) {
    let i = K.findIndex(k => k[0] > t); i = i < 0 ? K.length - 2 : i - 1; const a = K[i], b = K[i + 1], h = b[0] - a[0], u = clamp((t - a[0]) / h), u2 = u * u, u3 = u2 * u;
    const v = a.map((_, j) => (2 * u3 - 3 * u2 + 1) * a[j] + (u3 - 2 * u2 + u) * h * incl[i][j] + (3 * u2 - 2 * u3) * b[j] + (u3 - u2) * h * incl[i + 1][j]);
    let tremor = 0; for (const [q, f] of [[CARIMBO, .55], [ESMAGA, .4], [38, .12]]) if (t > q) tremor += f * Math.exp(-(t - q) * 7) * Math.sin((t - q) * 75);
    cam.position.set(v[1] + Math.sin(vivo * .7) * .12, v[2] + tremor + Math.sin(vivo * .9) * .08, v[3]); cam.lookAt(v[4], v[5] + tremor * .5, v[6]);
    const asp = cam.aspect, alvo = Math.tan(v[7] * Math.PI / 360); cam.fov = 2 * Math.atan(asp < 1.7 ? alvo * 1.7 / asp * 1.03 : alvo) * 180 / Math.PI; cam.updateProjectionMatrix();
    if (jit) { cam.projectionMatrix.elements[8] += jit[0] * 2 / R.domElement.width; cam.projectionMatrix.elements[9] += jit[1] * 2 / R.domElement.height; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); }
    return v;
  }

  // ---------- quadro: função pura do tempo t. "vivo" só respira durante a espera pelo clique.
  const corA = new T.Color(C.papel), corB = new T.Color(C.lima), cor = new T.Color();
  function quadro(t, vivo = t, amostra) {
    t = clamp(t, 0, DUR); const v = camera(t, vivo, amostra?.jit);
    for (const [w, a, b] of titulos) { w.g.visible = t > a && t < b + 1; w.itens.forEach((g, i) => { const k = mola(t - a - i * .035, 2.3, .52) * (1 - passo(t, b + i * .02, b + .25 + i * .02)); g.visible = k > .01; g.scale.set(1, Math.max(.01, k), 1); }); }
    moverPilhas(t); moverConfete(t); moverVoo(t);
    const s = t - CARIMBO, on = s > 0 ? saida(s / 1.6) : 0; onda.visible = s > 0; onda.scale.setScalar(Math.max(.001, 4.3 + on * 135)); cor.copy(corA).lerp(corB, passo(s, .25, 1.3)); cena.background.copy(cor); cena.fog.color.copy(cor);
    if (s > 1.6) { chaoM.color.set(C.lima); onda.visible = false; } else chaoM.color.set(C.papel);

    // folha 0142
    const p = percurso(PULOS, t, [0, TOPO - 4.4, 0]), deita = passo(t, 21.4, 22) * (1 - passo(t, 26.35, 26.8)), H = heroi;
    H.raiz.visible = t > 3; H.raiz.position.set(p.x, p.y + deita * .12, p.z + deita * .55);
    const anda = p.ar && Math.abs(p.vx) > 1 ? 1 : 0, final = t > 36;
    H.raiz.rotation.set(-deita * Math.PI / 2, (p.ar ? .5 * clamp(p.vx) * Math.sin(p.k * Math.PI) : 0) + (t > 3.5 && t < 4.7 ? Math.sin((t - 3.5) * 5.2) * .45 : 0) + passo(t, 29.4, 29.8) * (1 - passo(t, 33.9, 34.2)) * .75 + (final ? .12 : 0), anda * -.1 * p.ar);
    const esm = s > 0 && s < 1.35 ? 1 : 0, medo = passo(t, 22, 22.6) * (t < CARIMBO ? 1 : 0), ps = (t * .37) % 1;
    const olhar = t > 3.5 && t < 4.7 ? [Math.sin((t - 3.5) * 5.2), -.4] : t > LEITURA[0] && t < LEITURA[1] ? [0, mix(1, -1, (t - 8.5) / 2)] : t > 10.8 && t < 13 ? [t < 11.4 ? -1 : 1, t < 11.9 ? .6 : -.4] : t > 15 && t < 17 ? [1, .3] : t > 17.5 && t < 18.9 ? [.8, .8] : medo ? [Math.sin(vivo * 2.2) * .5, .8] : t > 29.4 && t < 34 ? [.8, 1] : [clamp(p.vx) * .8, 0];
    H.posar({ curva: -.35 * p.ar + (p.desde < 1 ? .3 * Math.exp(-p.desde * 7) * Math.sin(p.desde * 22) : 0) + (deita ? 0 : Math.sin(vivo * 2.4) * .05), esmaga: deita > .5 ? 1 : corpoDe(p), olhar, susto: 1 + .32 * medo + .15 * p.ar, pisca: esm ? .12 : ps > .96 && !medo ? .1 : 1, perna: p.ar * 1.1, ar: p.ar,
      braco: [p.ar * 1.9 + medo * .7 + (t > 26.8 && t < 27.6 ? .6 : 0), p.ar * 1.9 + medo * .7 + passo(t, 38, 38.4) * (2.35 + Math.sin(vivo * 9) * .35)] });
    const lido = Math.round(clamp((t - 9.05) / 1.25) * 5 * 20) / 20;
    H.rosto({ lido, marcas: MARCAS.length && t > 13.05 ? 3 : 0, carimbo: s > 0 ? 1 : 0, boca: s > 0 || final ? 'riso' : medo > .3 || (t > 8.5 && t < 10.5) || (t > 3 && t < 4) || (p.ar && t < 6) ? 'o' : t > 12 && t < 15 || t > 18 && t < 21 ? 'riso' : 'reta' });

    // folha 0097
    const o = percurso(PULOS_58, t, [40, 0, 0]); outra.raiz.visible = t > 8 && t < 24; outra.raiz.position.set(o.x, o.y, o.z); outra.raiz.rotation.y = .35 * passo(t, 17, 17.5);
    outra.posar({ curva: Math.sin(vivo * 2 + 2) * .05 - .2 * o.ar + .35 * passo(t, 16, 16.2) * (1 - passo(t, 16.4, 16.6)), esmaga: corpoDe(o), olhar: t < 16.5 ? [.7, .8] : [.6, 0], susto: 1, pisca: (t * .31) % 1 > .96 ? .1 : 1, perna: o.ar, ar: o.ar, braco: [o.ar * 1.6, o.ar * 1.6] });
    outra.rosto({ lido: 5, marcas: 3, boca: t > 16 && t < 17.6 ? 'triste' : 'reta' });

    // cenário 2
    const kL = clamp((t - LEITURA[0]) / (LEITURA[1] - LEITURA[0])); luz.position.y = mix(6.1, .7, passo(kL, 0, 1)); feixe.visible = kL > 0 && kL < 1; feixeM.opacity = .35 + .15 * Math.sin(t * 40); astro.rotation.z = t * .6 + passo(t, 8.5, 11) * 9;
    marcas.forEach((m, i) => { const k = mola(t - MARCAS[i], 2.4, .45), f = passo(t, 12.75, 13.05); m.g.visible = k > 0 && f < 1; m.g.position.set(mix(22, 22 + m.x, k * (1 - f)), mix(2.6, m.y, k * (1 - f)) + Math.sin(vivo * 2 + i) * .08, .9); m.g.scale.setScalar(Math.max(.001, k * (1 - f))); m.g.rotation.z = (1 - k) * .8 + Math.sin(vivo * 1.7 + i) * .03; });

    // cenário 3
    let n = 0; for (const [q, val] of PONTEIRO) if (t > q) n = mix(q === 15.5 ? 0 : 58, val, mola(t - q, 1.9, .34)); ponteiro.rotation.z = Math.PI / 2 - Math.PI * n / 100;
    cancela.rotation.x = -1.35 * mola(t - CANCELA, 1.8, .5) * (1 - passo(t, 21, 21.6)) + (t > 16 && t < 16.6 ? Math.sin((t - 16) * 50) * .05 * (1 - (t - 16) / .6) : 0);

    // cenário 4
    const paira = 3.5 + Math.sin(vivo * 2) * .16; carimbo.position.y = t < ESPERA ? mix(17, paira, passo(t, 20.8, 23)) : t < CARIMBO ? (t < 24.72 ? mix(paira, 5.6, passo(t, 24, 24.72)) : mix(5.6, .62, ((t - 24.72) / .28) ** 2.4)) : .62 + 15 * passo(t, 25.5, 27);
    carimbo.rotation.z = t < 24.8 ? Math.sin(vivo * 1.6) * .05 * (1 - passo(t, 24, 24.7)) : 0; const cs = s > 0 ? 1 - .2 * Math.exp(-s * 10) * Math.cos(s * 30) : 1; carimbo.scale.set(1 / Math.sqrt(cs), cs, 1 / Math.sqrt(cs)); base.position.y = .15 - (s > 0 ? .12 * Math.exp(-s * 8) * Math.cos(s * 28) : 0);

    // cenário 5
    const e = t - ESMAGA, am = e > -.035 ? 1 : 0; tres.itens.forEach((g, i) => { g.scale.set(1 + am * .14, am ? .07 : 1 + .02 * Math.sin(t * 6 + i), 1 + am * .5); });
    trinta.g.visible = t > 30.4; trinta.itens.forEach((g, i) => { const c = clamp((t - 30.45 - 0) / .55), q = e > 0 ? 1 - .22 * Math.exp(-e * 7) * Math.cos(e * 24 + i * .5) : 1.1; g.position.y = e > 0 ? .42 : .42 + 22 * (1 - c * c); g.scale.set(1 / Math.sqrt(q), q, 1); });
    cert.itens.forEach((g, i) => { g.scale.y = Math.max(.001, mola(t - 32 - i * .03, 2.5, .5)); g.visible = t > 32 + i * .03; });

    // cenário 6
    const cai = (w, ini, alt) => w.itens.forEach((g, i) => { const c = t - ini - i * .07, k = clamp(c / .32), q = c > .32 ? 1 - .24 * Math.exp(-(c - .32) * 9) * Math.cos((c - .32) * 26) : 1.12; g.visible = c > 0; g.position.y = alt * (1 - k * k); g.scale.y = q; });
    cai(nome3, LETRAS - .2, 14); cai(nome2, LETRAS + .55, 12); cai(nome1, LETRAS + 1.2, 10);
    selo.scale.setScalar(Math.max(.001, mola(t - 38, 2.4, .45))); selo.rotation.z = -vivo * .5;

    const jl = amostra?.sol ?? [0, 0]; sol.target.position.set(v[4], 0, 0); sol.position.set(v[4] - 12 + jl[0] * 2.6, 21, 21 + jl[1] * 2.6);
    R.render(cena, cam);
  }
  function tamanho(w, h, dpr = 1) { R.setPixelRatio(dpr); R.setSize(w, h, false); cam.aspect = w / h; }
  return { quadro, tamanho, R };
}
