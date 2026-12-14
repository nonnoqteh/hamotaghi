/**
 * Creates a lightweight in-memory sliding-window rate limiter middleware.
 */
export function createRateLimiter({
  max = 20,
  windowMs = 15 * 60 * 1000,
} = {}) {
  const hits = new Map();

  return function rateLimiter(req, res, next) {
    const key = req.ip || req.socket?.remoteAddress || 'unknown';
    const now = Date.now();
    const recent = (hits.get(key) || []).filter((ts) => now - ts < windowMs);

    if (recent.length >= max) {
      return res.status(429).json({
        ok: false,
        error: {
          code: 'RATE_LIMITED',
          message: 'تعداد تلاش‌های شما بیش از حد مجاز است. لطفاً کمی بعد دوباره تلاش کنید.',
        },
      });
    }

    recent.push(now);
    hits.set(key, recent);
    return next();
  };
}
