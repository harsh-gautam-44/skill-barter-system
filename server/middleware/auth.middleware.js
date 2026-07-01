const jwt = require('jsonwebtoken');
const asyncHandler = require('express-async-handler');

exports.protect = asyncHandler(async (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) {
    res.status(401);
    throw new Error('Not authorised');
  }

  const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
  req.user = { id: decoded.id, role: decoded.role };
  next();
});

exports.adminOnly = (req, res, next) => {
  if (req.user.role !== 'admin') {
    res.status(403);
    throw new Error('Admin access required');
  }
  next();
};
