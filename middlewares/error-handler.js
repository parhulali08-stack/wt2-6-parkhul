export function errorHandler(err, req, res, next) {
  const status = Number.isInteger(err?.status) ? err.status : 500;
  if (status >= 500) {
    console.error(err?.stack || err);
  }

  if (req.originalUrl.startsWith('/api/')) {
    return res.status(status).json({
      error: err?.code || (status === 404 ? 'NotFound' : 'ServerError'),
      message: status >= 500 ? 'Internal server error' : err.message,
      ...(err?.details ? { details: err.details } : {}),
    });
  }

  if (status === 400 && req.validationView) {
    return res.status(400).render(req.validationView.template, {
      ...req.validationView.data,
      errors: err.details || { _form: err.message },
      formData: req.body || {},
    });
  }

  res.status(status).render('error', {
    status,
    title: `${status} — Error`,
    message: status >= 500 ? 'Something went wrong on the server.' : err.message,
    errors: err?.details || null,
  });
}
