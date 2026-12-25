// Verificação de ponta a ponta. Uso e limites: SKILL.md nesta pasta.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { access, mkdtemp, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RAIZ = fileURLToPath(new URL('../../../', import.meta.url));
const OUVIDORIA = resolve(process.env.OUVIDORIA_DIR || join(RAIZ, '../Ouvidoria-Intelligence'));
await access(join(OUVIDORIA, 'api/agente.js')).catch(() => {
  console.error(`Não achei o servidor dos agentes em ${OUVIDORIA}. Clone o Ouvidoria-Intelligence ao lado ou defina OUVIDORIA_DIR.`);
  process.exit(1);
});
process.env.GEMINI_API_KEY = 'teste';
delete process.env.GEMINI_MODEL;

// Gemini simulado: escolhe as ferramentas; quem executa e confere é o código real.
let geminiFora = false;
const PLANO = Object.entries({ Ana: ['D-01', 'D-07'], Bruno: ['D-02', 'D-08', 'D-12'], Carla: ['D-03', 'D-05', 'D-11'], Diego: ['D-04', 'D-06', 'D-09', 'D-10'] })
  .flatMap(([pessoa, ids]) => ids.map(demanda_id => ({ demanda_id, pessoa })));
const secao = tipo => ({ tipo, titulo: 'Título ' + tipo, texto: 'Texto de exemplo.' });
const ROTEIRO = {
  // O primeiro plano é incompleto de propósito: a conferência tem que recusar.
  entregar_plano: [() => ['listar_demandas', {}], () => ['entregar_plano', { atribuicoes: PLANO.slice(0, 3), resumo: 'Incompleto.' }], () => ['entregar_plano', { atribuicoes: PLANO, resumo: 'Prazos curtos primeiro.' }]],
  entregar_briefing: [() => ['calcular_prazos', {}], prazos => ['entregar_briefing', { resumo: 'Vencidos primeiro.', prioridades: prazos.filter(p => ['vencido', 'urgente'].includes(p.situacao)).map(p => ({ id: p.id, acao: 'Agir hoje', responsavel: p.responsavel })) }]],
  entregar_resposta: [() => ['info_base', {}], base => ['top_produtos', { inicio: base.inicio, fim: base.fim, n: 1 }], top => ['entregar_resposta', { resposta: `${top[0].produto} lidera.`, numeros: [{ valor: String(top[0].receita), origem: 'top_produtos' }] }]],
  entregar_proposta: [() => ['listar_secoes', {}], () => ['entregar_proposta', { nome_do_site: 'Loja Teste', conceito: 'Simples e direto.', secoes: ['hero', 'servicos', 'faq', 'mapa_contato'].map(secao), paleta: { fundo: '#ffffff', texto: '#111111', destaque: '#0d6b64', texto_no_destaque: '#ffffff' }, fonte_titulo: 'Fraunces', fonte_texto: 'Inter', botao_principal: 'Agendar' }]],
};
globalThis.fetch = async (url, opt) => {
  if (!String(url).startsWith('https://generativelanguage.googleapis.com/')) throw new Error('Chamada externa inesperada: ' + url);
  if (geminiFora) return Response.json({}, { status: 429 });
  const { contents, tools } = JSON.parse(opt.body);
  const passos = ROTEIRO[tools[0].functionDeclarations.at(-1).name];
  const anterior = contents.at(-1).parts[0].functionResponse?.response?.resultado;
  const [name, args] = passos[(contents.length - 1) / 2](anterior);
  return Response.json({ usageMetadata: { totalTokenCount: 100 }, candidates: [{ content: { role: 'model', parts: [{ functionCall: { name, args } }] } }] });
};

const { default: agente } = await import(pathToFileURL(join(OUVIDORIA, 'api/agente.js')));
const PAGINAS = { '/': 'index.html', '/agentes': 'agentes/index.html', '/agentes/': 'agentes/index.html', '/filme': 'filme/index.html', '/filme/': 'filme/index.html' };
const servidor = createServer(async (req, res) => {
  const { pathname, searchParams } = new URL(req.url, 'http://localhost');
  if (pathname === '/api/agente') {
    const partes = [];
    for await (const p of req) partes.push(p);
    req.query = Object.fromEntries(searchParams);
    req.body = partes.length ? JSON.parse(Buffer.concat(partes)) : undefined;
    return agente(req, res);
  }
  if (!PAGINAS[pathname]) { res.statusCode = 404; return res.end(); }
  res.setHeader('content-type', 'text/html; charset=utf-8');
  res.end(await readFile(join(RAIZ, PAGINAS[pathname])));
});
await new Promise(ok => servidor.listen(0, '127.0.0.1', ok));
const site = `http://127.0.0.1:${servidor.address().port}`;

if (process.argv.includes('--servir')) console.log(`Portfólio com Gemini simulado em ${site} e ${site}/agentes (Ctrl+C encerra)`);
else {
  const { chromium } = createRequire(import.meta.url)('playwright');
  const fotos = await mkdtemp(join(tmpdir(), 'verify-portfolio-'));
  const navegador = await chromium.launch();
  try {
    const page = await navegador.newPage({ viewport: { width: 1280, height: 800 } });
    page.setDefaultTimeout(8000);
    const erros = [];
    page.on('pageerror', e => erros.push(e.message));
    await page.route(u => u.origin !== site, r => r.abort()); // fontes externas
    const passo = async (nome, fn) => { await fn(); console.log('ok  ' + nome); };
    const semRolagemLateral = async nome => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), nome + ' rola para o lado');

    await passo('página inicial abre com todas as seções', async () => {
      await page.goto(site);
      for (const id of ['projetos', 'agentes', 'automacao', 'ferramentas', 'sobre']) await page.locator('#' + id).waitFor();
      await page.screenshot({ path: join(fotos, 'inicio.png') });
    });
    await passo('abas de agentes e capítulos trocam o painel', async () => {
      for (const [aba, painel] of [['#ag-tab-2', '#ag-panel-2'], ['#bk-tab-1', '#bk-panel-1']]) {
        await page.locator(aba).click();
        await page.locator(painel).waitFor();
      }
    });
    await passo('links internos levam a algo que existe', async () => {
      const hrefs = await page.locator('a[href^="#"], a[href^="/"]').evaluateAll(as => [...new Set(as.map(a => a.getAttribute('href')))]);
      for (const h of hrefs) {
        const u = new URL(h, site);
        if (u.pathname !== '/') assert.ok(PAGINAS[u.pathname], 'página inexistente: ' + h);
        else if (u.hash.length > 1) assert.ok(await page.locator(`[id="${u.hash.slice(1)}"]`).count(), 'âncora inexistente: ' + h);
      }
    });
    for (const [id, esperado] of [['demandas', 'Prazos curtos primeiro.'], ['prazos', 'Vencidos primeiro.'], ['vendas', 'lidera.'], ['layout', 'Loja Teste']]) {
      await passo(`agente ${id} entrega e espera aprovação`, async () => {
        await page.goto(`${site}/agentes#${id}`);
        await page.locator(`#tab-${id}[aria-selected="true"]`).waitFor();
        await page.locator('#run').click();
        await page.locator('#ap').waitFor();
        assert.ok((await page.locator('#panel').innerText()).includes(esperado));
        if (id === 'demandas') await page.locator('.steps .no', { hasText: 'recusado pela conferência' }).waitFor();
        await page.locator('#ap').click();
        await page.locator('.ok-msg', { hasText: 'Aprovado por você' }).waitFor();
        await page.screenshot({ path: join(fotos, `agente-${id}.png`), fullPage: true });
      });
    }
    await passo('cota esgotada mostra aviso, sem entrega para aprovar', async () => {
      geminiFora = true;
      await page.locator('#run').click();
      await page.locator('.err', { hasText: 'Cota do Gemini' }).waitFor();
      assert.equal(await page.locator('#ap').count(), 0);
      geminiFora = false;
    });
    await passo('celular (390 px) sem rolagem lateral', async () => {
      await page.setViewportSize({ width: 390, height: 844 });
      for (const [rota, foto] of [['/', 'celular.png'], ['/agentes', 'celular-agentes.png']]) {
        await page.goto(site + rota);
        await page.screenshot({ path: join(fotos, foto) });
        await semRolagemLateral(rota);
      }
    });
    assert.deepEqual(erros, [], 'erros de JavaScript na página');
    console.log('\nTudo certo. Capturas em ' + fotos);
  } finally {
    await navegador.close();
    servidor.close();
  }
}
