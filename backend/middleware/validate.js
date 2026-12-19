const { createHttpError } = require('../utils/helpers');

/**
 * Validate req.body against a Zod schema and replace req.body with parsed data.
 */
function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const message = result.error.issues
        .map((issue) => issue.message)
        .join(', ');
      return next(createHttpError(400, message || 'Invalid request data'));
    }
    req.body = result.data;
    return next();
  };
}

module.exports = validate;
