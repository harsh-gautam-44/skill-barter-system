const asyncHandler = require('express-async-handler');
const User = require('../models/User.model');

// DSA keyword matching for LeetCode
const DSA_KEYWORDS = [
  'data structures',
  'algorithms',
  'data structures & algorithms',
  'dsa',
  'problem solving',
  'leetcode',
  'competitive programming',
  'coding interviews',
];

// Helper: Check if skill is DSA-related
function isDSASkill(skillName) {
  const normalized = skillName.toLowerCase();
  return DSA_KEYWORDS.some(keyword => 
    normalized.includes(keyword) || keyword.includes(normalized)
  );
}

// Helper: Find matching GitHub language for a skill
function findMatchingLanguage(skillName, languageStats) {
  const normalized = skillName.toLowerCase();
  
  // Language aliases
  const aliases = {
    'js': 'javascript',
    'javascript': 'javascript',
    'ts': 'typescript',
    'typescript': 'typescript',
    'py': 'python',
    'python': 'python',
    'golang': 'go',
    'go': 'go',
    'c++': 'c++',
    'cpp': 'c++',
    'c#': 'c#',
    'csharp': 'c#',
  };
  
  // Check if skill is an alias
  const aliasMatch = aliases[normalized];
  if (aliasMatch) {
    const match = Object.keys(languageStats).find(lang => 
      lang.toLowerCase() === aliasMatch
    );
    if (match) return languageStats[match];
  }
  
  // Direct case-insensitive match
  let match = Object.keys(languageStats).find(lang => 
    lang.toLowerCase() === normalized
  );
  if (match) return languageStats[match];
  
  // Partial match (skill contains language or vice versa)
  match = Object.keys(languageStats).find(lang => 
    lang.toLowerCase().includes(normalized) || 
    normalized.includes(lang.toLowerCase())
  );
  if (match) return languageStats[match];
  
  // Special cases for common frontend frameworks
  if (normalized.includes('react') || normalized.includes('node') || normalized.includes('express') || normalized.includes('vue') || normalized.includes('angular')) {
    return languageStats['JavaScript'] || languageStats['TypeScript'];
  }
  
  return null;
}

// Verify GitHub profile
exports.verifyGithub = asyncHandler(async (req, res) => {
  const { username } = req.params;

  try {
    // Fetch user info from GitHub REST API
    const userResponse = await fetch(`https://api.github.com/users/${username}`, {
      headers: {
        'Accept': 'application/vnd.github.v3+json',
        ...(process.env.GITHUB_TOKEN && { 'Authorization': `token ${process.env.GITHUB_TOKEN}` }),
      },
    });

    if (!userResponse.ok) {
      if (userResponse.status === 404) {
        res.status(404);
        throw new Error('GitHub user not found');
      }
      if (userResponse.status === 403) {
        res.status(403);
        throw new Error('GitHub API rate limit exceeded');
      }
      throw new Error('GitHub API error');
    }

    const userData = await userResponse.json();

    // Fetch ALL user repos (up to 100 per page - increase from 10)
    const reposResponse = await fetch(`https://api.github.com/users/${username}/repos?per_page=100&sort=updated`, {
      headers: {
        'Accept': 'application/vnd.github.v3+json',
        ...(process.env.GITHUB_TOKEN && { 'Authorization': `token ${process.env.GITHUB_TOKEN}` }),
      },
    });

    if (!reposResponse.ok) {
      throw new Error('Failed to fetch GitHub repos');
    }

    const repos = await reposResponse.json();

    // Count repos per language
    const languageStats = {};
    repos.forEach(repo => {
      if (repo.language) {
        if (!languageStats[repo.language]) {
          languageStats[repo.language] = {
            language: repo.language,
            repoCount: 0,
          };
        }
        languageStats[repo.language].repoCount++;
      }
    });

    // Get user from database
    const user = await User.findById(req.user.id);
    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    // Normalize skills to object format if needed (backward compatibility)
    user.normalizeSkills();

    // DEBUG: Log raw data for troubleshooting
    console.log('=== GITHUB VERIFICATION DEBUG ===');
    console.log('GitHub Languages:', Object.keys(languageStats));
    console.log('User Skills Offered:', user.skillsOffered.map(s => `"${s.name}"`));
    console.log('=================================');

    // Match skills against GitHub language stats
    user.skillsOffered.forEach(skill => {
      const matchedLang = findMatchingLanguage(skill.name, languageStats);
      
      console.log(`Checking skill "${skill.name}" -> matched: ${matchedLang ? matchedLang.language : 'NO MATCH'}`);
      
      // Verification threshold: at least 2 repos with this language
      if (matchedLang && matchedLang.repoCount >= 2) {
        skill.verified = true;
        skill.verifiedBy = 'github';
        skill.verificationData = {
          repoCount: matchedLang.repoCount,
        };
        console.log(`✓ VERIFIED: "${skill.name}" with ${matchedLang.repoCount} repos`);
      } else {
        console.log(`✗ NOT VERIFIED: "${skill.name}" (matched: ${matchedLang ? 'yes but < 2 repos' : 'no'})`);
      }
    });

    // Get top repos for display
    const topRepos = repos
      .sort((a, b) => b.stargazers_count - a.stargazers_count)
      .slice(0, 5)
      .map(r => ({
        name: r.name,
        description: r.description,
        language: r.language,
        stars: r.stargazers_count,
      }));

    // Update account-level data (backward compatibility)
    user.githubUsername = username;
    user.githubVerified = true;
    user.githubData = {
      publicRepos: userData.public_repos,
      followers: userData.followers,
      languages: Object.keys(languageStats),
      repoLanguageStats: Object.values(languageStats),
    };

    await user.save();

    // Return verified skills summary
    const verifiedSkills = user.skillsOffered.filter(s => s.verified && s.verifiedBy === 'github');

    console.log('DEBUG: Verified skills being returned:', JSON.stringify(verifiedSkills.map(s => ({
      name: s.name,
      repoCount: s.verificationData.repoCount,
    })), null, 2));

    res.status(200).json({
      success: true,
      data: {
        username,
        name: userData.name,
        bio: userData.bio,
        publicRepos: userData.public_repos,
        followers: userData.followers,
        languages: Object.keys(languageStats),
        topRepos,
        verified: true,
        verifiedSkills: verifiedSkills.map(s => ({
          name: s.name,
          repoCount: s.verificationData.repoCount,
        })),
        totalSkills: user.skillsOffered.length,
        verifiedCount: verifiedSkills.length,
      },
    });
  } catch (error) {
    res.status(res.statusCode !== 200 ? res.statusCode : 500);
    throw error;
  }
});

// Verify LeetCode profile
exports.verifyLeetcode = asyncHandler(async (req, res) => {
  const { username } = req.params;

  try {
    // LeetCode GraphQL query
    const query = `
      query getUserProfile($username: String!) {
        matchedUser(username: $username) {
          username
          profile {
            ranking
          }
          submitStats {
            acSubmissionNum {
              difficulty
              count
            }
          }
        }
      }
    `;

    const response = await fetch('https://leetcode.com/graphql', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query,
        variables: { username },
      }),
    });

    if (!response.ok) {
      res.status(500);
      throw new Error('LeetCode API error');
    }

    const data = await response.json();

    if (!data.data || !data.data.matchedUser) {
      res.status(404);
      throw new Error('LeetCode user not found');
    }

    const leetcodeUser = data.data.matchedUser;
    const submissions = leetcodeUser.submitStats.acSubmissionNum;

    // Parse submission counts by difficulty
    const easyCount = submissions.find(s => s.difficulty === 'Easy')?.count || 0;
    const mediumCount = submissions.find(s => s.difficulty === 'Medium')?.count || 0;
    const hardCount = submissions.find(s => s.difficulty === 'Hard')?.count || 0;
    const problemsSolved = easyCount + mediumCount + hardCount;
    const mediumHardCount = mediumCount + hardCount;

    // Get user from database
    const user = await User.findById(req.user.id);
    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    // Normalize skills to object format if needed (backward compatibility)
    user.normalizeSkills();

    // Match DSA-related skills
    user.skillsOffered.forEach(skill => {
      if (isDSASkill(skill.name)) {
        // Verification threshold: 50+ total problems, 10+ medium/hard
        if (problemsSolved >= 50 && mediumHardCount >= 10) {
          skill.verified = true;
          skill.verifiedBy = 'leetcode';
          skill.verificationData = {
            problemsSolved,
            mediumHardCount,
          };
        }
      }
    });

    // Update account-level data (backward compatibility)
    user.leetcodeUsername = username;
    user.leetcodeVerified = true;
    user.leetcodeData = {
      problemsSolved,
      ranking: leetcodeUser.profile.ranking,
      easyCount,
      mediumCount,
      hardCount,
    };

    await user.save();

    // Return verified skills summary
    const verifiedSkills = user.skillsOffered.filter(s => s.verified && s.verifiedBy === 'leetcode');

    res.status(200).json({
      success: true,
      data: {
        username,
        ranking: leetcodeUser.profile.ranking,
        problemsSolved,
        easyCount,
        mediumCount,
        hardCount,
        acceptanceRate: problemsSolved > 0 ? ((problemsSolved / (problemsSolved + 100)) * 100).toFixed(1) : 0,
        verified: true,
        verifiedSkills: verifiedSkills.map(s => ({
          name: s.name,
          problemsSolved: s.verificationData.problemsSolved,
          mediumHardCount: s.verificationData.mediumHardCount,
        })),
        totalSkills: user.skillsOffered.length,
        verifiedCount: verifiedSkills.length,
      },
    });
  } catch (error) {
    res.status(res.statusCode !== 200 ? res.statusCode : 500);
    throw error;
  }
});
