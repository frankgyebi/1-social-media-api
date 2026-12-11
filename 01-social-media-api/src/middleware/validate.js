/**
 * Zod validation middleware.
 * Author: Frank Gyebi
 */
import { ValidationError } from '../utils/errors.js';

export function validate({ body, query, params }) {
  return (req, _res, next) => {
    try {
      if (body) req.body = body.parse(req.body);
      if (query) req.query = query.parse(req.query);
      if (params) req.params = params.parse(req.params);
      next();
    } catch (err) {
      if (err?.name === 'ZodError') {
        const details = err.issues.map((i) => ({
          field: i.path.join('.'),
          message: i.message,
        }));
        return next(new ValidationError('Request validation failed', details));
      }
      next(err);
    }
  };
}
