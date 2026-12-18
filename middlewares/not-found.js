export function notFound(req, res) {
  if (req.originalUrl.startsWith('/api/')) {
    return res.status(404).json({
      error: 'NotFound',
      message: `No route for ${req.method} ${req.originalUrl}`,
    });
  }
  res.status(404).render('error', {
    status: 404,
    title: '404 — Page Not Found',
    message: `Page not found: ${req.originalUrl}`,
    errors: null,
  });
}
