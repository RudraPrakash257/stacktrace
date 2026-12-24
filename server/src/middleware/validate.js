const { ValidationError } = require("../utils/errors");

/**
 * Middleware factory that validates a specific part of the request against a
 * Zod schema.
 *
 * Usage:
 *   validate(schema)            — validates req.body (default)
 *   validate(schema, 'query')   — validates req.query
 *   validate(schema, 'params')  — validates req.params
 *
 * For composite schemas (with .body / .params / .query shape keys) the source
 * argument is ignored and all three parts are validated together.
 */
const validate = (schema, source = "body") =>
  (req, res, next) => {
    // Composite schema: has explicit body/params/query shape keys
    const isComposite =
      schema._def?.typeName === "ZodObject" &&
      (schema.shape?.body || schema.shape?.params || schema.shape?.query);

    let result;

    if (isComposite) {
      result = schema.safeParse({
        body: req.body,
        params: req.params,
        query: req.query,
      });
      if (result.success) {
        req.body = result.data.body ?? req.body;
        req.params = result.data.params ?? req.params;
        if (result.data.query) setQuery(req, result.data.query);
      }
    } else {
      const target = source === "query" ? req.query
        : source === "params" ? req.params
        : req.body;

      result = schema.safeParse(target);

      if (result.success) {
        if (source === "query") setQuery(req, result.data);
        else if (source === "params") Object.assign(req.params, result.data);
        else req.body = result.data;
      }
    }

    if (!result.success) {
      const errors = result.error.errors.map((e) => ({
        path: e.path.join("."),
        message: e.message,
      }));
      throw new ValidationError("Validation failed", errors);
    }

    next();
  };

// Express 5 makes req.query read-only; a plain assignment is silently ignored
function setQuery(req, value) {
  Object.defineProperty(req, "query", { value, configurable: true, enumerable: true, writable: true });
}

module.exports = validate;
