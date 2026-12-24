/**
 * Wraps async route handlers to forward errors to Express's next().
 * Eliminates the try/catch boilerplate in every controller.
 *
 * Usage:
 *   router.post("/register", asyncHandler(authController.register));
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
