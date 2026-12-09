/* Catálogo público de versiones: espejo de los Releases de GitHub de las
   apps de LM Produce. La tienda (LM Store) lee TODO desde este dominio en
   una sola petición, en vez de consultar api.github.com desde cada teléfono
   (GitHub limita por IP y la tienda terminaba mostrando «sin conexión»).
   Sin autenticación y SIN token: el GITHUB_TOKEN del servidor está limitado
   a otro repositorio y rompería estas lecturas. Vercel cachea la respuesta
   en el borde (s-maxage), así que GitHub apenas recibe tráfico. */
const DUENO = 'luismiguel38338-cmd';
const REPOS = ['retumbero-rd', 'cablelink-rd', 'App', 'Car-audio-', 'lm-store', 'lm-control-familiar'];
const TIMEOUT_MS = 8000;

async function leerRelease(repo) {
  const ctrl = new AbortController();
  const t = setTimeout(function () { ctrl.abort(); }, TIMEOUT_MS);
  try {
    const r = await fetch('https://api.github.com/repos/' + DUENO + '/' + repo + '/releases/latest', {
      signal: ctrl.signal,
      headers: {
        'User-Agent': 'LM-Produce-Catalogo/1.0 (+https://lanzamientos-lm-produce.vercel.app)',
        'Accept': 'application/vnd.github+json'
      }
    });
    if (!r.ok) return null;
    const d = await r.json();
    if (!d || !d.tag_name) return null;
    const assets = Array.isArray(d.assets) ? d.assets : [];
    const apk = assets.filter(function (a) {
      return a && a.name && /\.apk$/i.test(a.name);
    })[0] || null;
    return {
      version: d.tag_name,
      nombre: d.name || null,
      notas: d.body || '',
      fecha: d.published_at || null,
      apk: apk ? {
        nombre: apk.name,
        url: apk.browser_download_url || null,
        tamano: typeof apk.size === 'number' ? apk.size : null,
        descargas: typeof apk.download_count === 'number' ? apk.download_count : 0
      } : null
    };
  } catch (e) {
    return null;
  } finally {
    clearTimeout(t);
  }
}

module.exports = async function (req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Método no permitido' });
  const resultados = await Promise.all(REPOS.map(leerRelease));
  const apps = {};
  REPOS.forEach(function (repo, i) { apps[repo] = resultados[i]; });
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=1200');
  res.setHeader('Access-Control-Allow-Origin', '*');
  return res.status(200).json({ generado: new Date().toISOString(), apps: apps });
};
