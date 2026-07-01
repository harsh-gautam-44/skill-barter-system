const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth.middleware');
const { getFeed, getTrendingSkills } = require('../controllers/feed.controller');

// Get public skill feed
router.get('/', protect, getFeed);

// Get trending skills
router.get('/trending-skills', protect, getTrendingSkills);

module.exports = router;
