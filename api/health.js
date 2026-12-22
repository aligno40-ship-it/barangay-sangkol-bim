export default function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ status: 'error', error: 'Method not allowed. Use GET.' });
  }

  return res.status(200).json({
    status: 'ok',
    system: 'Barangay Sangkol Information Management System (BIMS)',
    timestamp: new Date().toISOString(),
  });
}
