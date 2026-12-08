const { usuarioDesde, uidsAdmin } = require('../_lib');

module.exports = async function (req, res) {
  const u = await usuarioDesde(req);
  if (!u) return res.status(401).json({ admin: false });
  return res.status(200).json({ admin: uidsAdmin().includes(u.uid), email: u.email, uid: u.uid });
};
