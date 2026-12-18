export function validate(schema) {
  return (req, res, next) => {
    const errors = {};
    const data = req.body ?? {};

    for (const [field, rules] of Object.entries(schema)) {
      const raw = data[field];
      const value = typeof raw === 'string' ? raw.trim() : raw;
      const isEmpty = value === undefined || value === null || value === '';

      if (rules.required && isEmpty) {
        errors[field] = `${field} is required`;
        continue;
      }
      if (isEmpty) continue;

      if (rules.type === 'string') {
        const str = String(value);
        if (rules.min !== undefined && str.length < rules.min) {
          errors[field] = `${field} must be at least ${rules.min} characters`;
          continue;
        }
        if (rules.max !== undefined && str.length > rules.max) {
          errors[field] = `${field} must be at most ${rules.max} characters`;
          continue;
        }
      }

      if (rules.type === 'number' || rules.type === 'integer') {
        const num = Number(value);
        if (Number.isNaN(num) || !Number.isFinite(num)) {
          errors[field] = `${field} must be a valid number`;
          continue;
        }
        if (rules.type === 'integer' && !Number.isInteger(num)) {
          errors[field] = `${field} must be an integer`;
          continue;
        }
        if (rules.min !== undefined && num < rules.min) {
          errors[field] = `${field} must be >= ${rules.min}`;
          continue;
        }
        if (rules.max !== undefined && num > rules.max) {
          errors[field] = `${field} must be <= ${rules.max}`;
          continue;
        }
      }

      if (rules.type === 'date') {
        const time = Date.parse(String(value));
        if (Number.isNaN(time)) {
          errors[field] = `${field} must be a valid date`;
          continue;
        }
      }

      if (rules.type === 'enum' && Array.isArray(rules.values)) {
        if (!rules.values.includes(String(value))) {
          errors[field] = `${field} must be one of: ${rules.values.join(', ')}`;
        }
      }
    }

    if (Object.keys(errors).length > 0) {
      const err = new Error('Validation failed');
      err.status = 400;
      err.code = 'ValidationError';
      err.details = errors;
      return next(err);
    }

    next();
  };
}
