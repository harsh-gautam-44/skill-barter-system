const mongoose = require('mongoose');
const { toSkillObject } = require('../utils/skills');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
  },
  passwordHash: {
    type: String,
    required: true,
  },
  role: {
    type: String,
    enum: ['user', 'admin'],
    default: 'user',
  },
  bio: {
    type: String,
    maxlength: 500,
  },
  profilePicture: {
    type: String,
    default: '',
  },
  skillsOffered: [{
    name: {
      type: String,
      trim: true,
    },
    verified: {
      type: Boolean,
      default: false,
    },
    verifiedBy: {
      type: String,
      enum: ['github', 'leetcode', null],
      default: null,
    },
    verificationData: {
      // GitHub verification
      repoCount: Number,
      
      // LeetCode verification  
      problemsSolved: Number,
      mediumHardCount: Number,
    },
  }],
  skillsWanted: [{
    name: {
      type: String,
      trim: true,
    },
    verified: {
      type: Boolean,
      default: false,
    },
    verifiedBy: {
      type: String,
      enum: ['github', 'leetcode', null],
      default: null,
    },
    verificationData: {
      // GitHub verification
      repoCount: Number,
      
      // LeetCode verification  
      problemsSolved: Number,
      mediumHardCount: Number,
    },
  }],
  experienceLevel: {
    type: String,
    enum: ['beginner', 'intermediate', 'advanced'],
  },
  availability: [{
    day: String,
    slots: [String],
  }],
  portfolioLinks: [{
    title: String,
    url: String,
  }],
  credits: {
    type: Number,
    default: 5,
  },
  xp: {
    type: Number,
    default: 0,
  },
  level: {
    type: Number,
    default: 1,
  },
  streak: {
    type: Number,
    default: 0,
  },
  lastSessionDate: Date,
  badges: [{
    type: String,
  }],
  githubUsername: {
    type: String,
  },
  githubVerified: {
    type: Boolean,
    default: false,
  },
  githubData: {
    publicRepos: Number,
    followers: Number,
    languages: [String],
    repoLanguageStats: [{
      language: String,
      repoCount: Number,
    }],
  },
  leetcodeUsername: {
    type: String,
  },
  leetcodeVerified: {
    type: Boolean,
    default: false,
  },
  leetcodeData: {
    problemsSolved: Number,
    ranking: Number,
    easyCount: Number,
    mediumCount: Number,
    hardCount: Number,
  },
  averageRating: {
    type: Number,
    default: 0,
  },
  totalReviews: {
    type: Number,
    default: 0,
  },
  refreshToken: {
    type: String,
  },
  isVerified: {
    type: Boolean,
    default: false,
  },
}, { timestamps: true });

// Helper method to normalize skills from old string format to new object format
userSchema.methods.normalizeSkills = function() {
  this.skillsOffered = this.skillsOffered
    .map(skill => {
      const normalizedSkill = toSkillObject(skill);
      if (normalizedSkill) return normalizedSkill;

      console.warn('Invalid skill in skillsOffered:', skill);
      return null;
    })
    .filter(Boolean);
  
  this.skillsWanted = this.skillsWanted
    .map(skill => {
      const normalizedSkill = toSkillObject(skill);
      if (normalizedSkill) return normalizedSkill;

      console.warn('Invalid skill in skillsWanted:', skill);
      return null;
    })
    .filter(Boolean);
};

module.exports = mongoose.model('User', userSchema);
