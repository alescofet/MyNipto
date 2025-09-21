const mcache = require('memory-cache');

/**
 * Caching middleware for API responses
 * @param {number} duration - Cache duration in seconds
 * @returns {function} Express middleware function
 */
const cache = (duration) => {
  return (req, res, next) => {
    // Only cache GET requests
    if (req.method !== 'GET') {
      return next();
    }

    // Create a custom cache key based on the full URL and user ID if authenticated
    const userId = req.user ? req.user.id : 'anonymous';
    const key = `__express__${req.originalUrl || req.url}_${userId}`;
    const cachedBody = mcache.get(key);

    if (cachedBody) {
      // Return cached response
      res.send(JSON.parse(cachedBody));
      return;
    } else {
      // Store the original send function
      const originalSend = res.send;
      
      // Override the send function to cache the response
      res.send = function(body) {
        // Only cache successful responses
        if (res.statusCode < 300 && res.statusCode >= 200) {
          mcache.put(key, typeof body === 'string' ? body : JSON.stringify(body), duration * 1000);
        }
        // Call the original send function
        originalSend.call(this, body);
      };
      
      next();
    }
  };
};

/**
 * Clear cache for a specific route pattern
 * @param {string} routePattern - Route pattern to clear cache for
 */
const clearCache = (routePattern) => {
  const cacheKeys = mcache.keys();
  const keysToDelete = cacheKeys.filter(key => key.includes(routePattern));
  
  keysToDelete.forEach(key => {
    mcache.del(key);
  });
};

module.exports = { cache, clearCache };