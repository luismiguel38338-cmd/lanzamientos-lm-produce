const { exigirAdmin } = require('../_lib');

const REPO = 'luismiguel38338-cmd/lanzamientos-lm-produce';
const PATH = 'config.json';
const RAMA = process.env.CONFIG_BRANCH || 'main';

function ghHeaders() {
  return {
    'Authorization': 'Bearer ' + process.env.GITHUB_TOKEN,
    'Accept': 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'LM-Produce-Admin'
  };
}

module.exports = async function (req, res) {
  if (req.method === 'GET') {
    try {
      const r = await fetch('https://raw.githubusercontent.com/' + REPO + '/' + RAMA + '/' + PATH + '?t=' + Date.now());
      if (!r.ok) return res.status(502).json({ error: 'No se pudo leer la configuración' });
      return res.status(200).json(await r.json());
    } catch (e) {
      return res.status(502).json({ error: 'No se pudo leer la configuración' });
    }
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método no permitido' });

  const u = await exigirAdmin(req, res);
  if (!u) return;
  if (!process.env.GITHUB_TOKEN) return res.status(500).json({ error: 'Falta el token del servidor' });

  let cfg = req.body;
  if (typeof cfg === 'string') {
    try { cfg = JSON.parse(cfg); } catch (e) { return res.status(400).json({ error: 'JSON inválido' }); }
  }
  if (!cfg || typeof cfg !== 'object' || Array.isArray(cfg)) {
    return res.status(400).json({ error: 'Configuración inválida' });
  }

  const limpio = {};
  if (typeof cfg.anuncio === 'string') limpio.anuncio = cfg.anuncio.slice(0, 300);
  if (cfg.anuncioProgramado && typeof cfg.anuncioProgramado === 'object') limpio.anuncioProgramado = cfg.anuncioProgramado;
  if (cfg.destacado && typeof cfg.destacado === 'object') limpio.destacado = cfg.destacado;
  if (Array.isArray(cfg.lanzamientos)) limpio.lanzamientos = cfg.lanzamientos.slice(0, 50);
  if (cfg.actualizaciones && typeof cfg.actualizaciones === 'object') limpio.actualizaciones = cfg.actualizaciones;
  if (Array.isArray(cfg.aplicaciones)) limpio.aplicaciones = cfg.aplicaciones.slice(0, 50);
  if (cfg.configuracion && typeof cfg.configuracion === 'object') limpio.configuracion = cfg.configuracion;
  limpio.actualizado = new Date().toISOString();

  try {
    const api = 'https://api.github.com/repos/' + REPO + '/contents/' + PATH;
    const actual = await fetch(api + '?ref=' + encodeURIComponent(RAMA), { headers: ghHeaders() });
    if (!actual.ok) return res.status(502).json({ error: 'GitHub no respondió al leer' });
    const datos = await actual.json();
    const contenido = Buffer.from(JSON.stringify(limpio, null, 2), 'utf8').toString('base64');
    const put = await fetch(api, {
      method: 'PUT',
      headers: Object.assign(ghHeaders(), { 'Content-Type': 'application/json' }),
      body: JSON.stringify({ message: 'Panel maestro: guardar configuración', content: contenido, sha: datos.sha, branch: RAMA })
    });
    if (!put.ok) return res.status(502).json({ error: 'GitHub rechazó el guardado' });
    return res.status(200).json({ ok: true, actualizado: limpio.actualizado });
  } catch (e) {
    return res.status(502).json({ error: 'Fallo al guardar' });
  }
};
