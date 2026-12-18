export function createLoadItem(service) {
  return async (req, res, next) => {
    const item = await service.getById(req.params.id);
    if (!item) {
      const err = new Error('Trip not found');
      err.status = 404;
      err.code = 'NotFound';
      return next(err);
    }
    req.item = item;
    res.locals.item = item;
    next();
  };
}
