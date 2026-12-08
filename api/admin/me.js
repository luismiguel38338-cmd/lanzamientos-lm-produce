const { usuarioDesde, correosAdmin } = require('../_lib');

module.exports = async function (req, res) {
  const u = await usuarioDesde(req);
  if (!u) return res.status(401).json({ admin: false });
  const es = correosAdmin().includes((u.email || '').toLowerCase());
  return res.status(200).json({ admin: es, email: u.email || null });
};
