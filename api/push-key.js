const { clavesVapid } = require('./_push');

module.exports = function (req, res) {
  return res.status(200).json({ key: clavesVapid().publica });
};
