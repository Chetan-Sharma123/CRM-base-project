/**
 * Ensure the authenticated user has an allowed subscription tier.
 */
function checkSubscription(allowedTiers = ['free', 'pro']) {
  return (req, res, next) => {
    const tier = req.user?.subscriptions || 'free';
    if (allowedTiers.includes(tier)) {
      return next();
    }
    return res.status(403).json({
      success: false,
      message: 'Active subscription required for this resource.',
    });
  };
}

module.exports = checkSubscription;
