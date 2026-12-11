/**
 * Wrap async route handlers so thrown errors reach the error middleware.
 * Author: Frank Gyebi
 */
export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};
