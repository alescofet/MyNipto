const testMiddleware = (req, res, next) => {
  console.log('🧪 testMiddleware: EXECUTING');
  console.log('🧪 testMiddleware: req.params =', req.params);
  console.log('🧪 testMiddleware: calling next()');
  next();
};

module.exports = testMiddleware;