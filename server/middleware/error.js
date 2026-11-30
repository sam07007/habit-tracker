export function notFound(req, res, next) {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  let status = error.statusCode || 500;
  let message = error.message || 'Internal server error';
  if (error.name === 'ValidationError') {
    status = 400;
    message = Object.values(error.errors).map(item => item.message).join(', ');
  }
  if (error.code === 11000) {
    status = 409;
    message = 'A record with that value already exists';
  }
  if (error.name === 'CastError') {
    status = 400;
    message = 'Invalid identifier';
  }
  if (status >= 500) console.error(error);
  res.status(status).json({ success: false, data: null, message });
}
