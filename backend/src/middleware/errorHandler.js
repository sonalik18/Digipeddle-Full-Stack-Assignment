module.exports = (err, req, res, next) => {
  console.error(err);
  if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'A record with this email, mobile, reference or idempotency key already exists.' });
  const status = err.status || 500;
  res.status(status).json({ message: status === 500 ? 'Internal server error.' : err.message });
};
