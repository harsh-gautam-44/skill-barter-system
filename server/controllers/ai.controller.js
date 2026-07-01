const asyncHandler = require('express-async-handler');
const User = require('../models/User.model');
const { extractSkillNames } = require('../utils/skills');

// Cosine similarity function
function cosineSimilarity(vecA, vecB) {
  if (vecA.length !== vecB.length) {
    throw new Error('Vectors must have the same length');
  }

  const dotProduct = vecA.reduce((sum, a, i) => sum + a * vecB[i], 0);
  const magnitudeA = Math.sqrt(vecA.reduce((sum, a) => sum + a * a, 0));
  const magnitudeB = Math.sqrt(vecB.reduce((sum, b) => sum + b * b, 0));

  if (magnitudeA === 0 || magnitudeB === 0) {
    return 0;
  }

  return dotProduct / (magnitudeA * magnitudeB);
}

// Find users with similar skills using OpenAI embeddings
exports.findSimilarSkills = asyncHandler(async (req, res) => {
  const { skill, limit = 10 } = req.body;

  if (!skill || !skill.trim()) {
    res.status(400);
    throw new Error('Skill parameter required');
  }

  if (!process.env.OPENAI_API_KEY) {
    res.status(500);
    throw new Error('OpenAI API key not configured');
  }

  try {
    // Get embedding for search query using OpenAI
    const embeddingResponse = await fetch('https://api.openai.com/v1/embeddings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'text-embedding-3-small',
        input: skill,
      }),
    });

    if (!embeddingResponse.ok) {
      const error = await embeddingResponse.json();
      res.status(500);
      throw new Error(`OpenAI API error: ${error.error?.message || 'Unknown error'}`);
    }

    const embeddingData = await embeddingResponse.json();
    const queryEmbedding = embeddingData.data[0].embedding;

    // Get all users with skills offered
    const users = await User.find({
      skillsOffered: { $exists: true, $ne: [] },
      _id: { $ne: req.user.id }, // Exclude current user
    }).select('name profilePicture skillsOffered averageRating');

    // Calculate similarity for each user's skills
    const userSimilarities = [];

    for (const user of users) {
      for (const skillName of extractSkillNames(user.skillsOffered, { verifiedOnly: true })) {
        // Get embedding for user's skill
        const skillEmbeddingResponse = await fetch('https://api.openai.com/v1/embeddings', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
          },
          body: JSON.stringify({
            model: 'text-embedding-3-small',
            input: skillName,
          }),
        });

        if (skillEmbeddingResponse.ok) {
          const skillEmbeddingData = await skillEmbeddingResponse.json();
          const skillEmbedding = skillEmbeddingData.data[0].embedding;

          // Calculate cosine similarity
          const similarity = cosineSimilarity(queryEmbedding, skillEmbedding);

          // Only include if similarity is above threshold (0.7)
          if (similarity >= 0.7) {
            userSimilarities.push({
              user: {
                _id: user._id,
                name: user.name,
                profilePicture: user.profilePicture,
                skillsOffered: user.skillsOffered,
                averageRating: user.averageRating,
              },
              similarityScore: similarity,
              matchedSkill: skillName,
            });
          }
        }
      }
    }

    // Sort by similarity score descending and limit results
    userSimilarities.sort((a, b) => b.similarityScore - a.similarityScore);
    const topMatches = userSimilarities.slice(0, parseInt(limit));

    res.status(200).json({
      success: true,
      data: topMatches,
    });
  } catch (error) {
    res.status(res.statusCode !== 200 ? res.statusCode : 500);
    throw error;
  }
});
