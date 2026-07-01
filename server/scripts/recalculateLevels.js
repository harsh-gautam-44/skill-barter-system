/**
 * Recalculate Levels Script
 * 
 * Fixes user levels that don't match their XP values.
 * Uses the SAME level formula as the rest of the app:
 *   level = Math.floor(xp / 100) + 1
 * 
 * This formula is used in:
 * - server/controllers/session.controller.js (completeSession)
 * - server/controllers/gamification.controller.js (awardXp)
 * 
 * Run with: node server/scripts/recalculateLevels.js
 */

const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

// Load environment variables
dotenv.config({ path: path.join(__dirname, '../.env') });

// Import User model
const User = require('../models/User.model');

/**
 * Calculate correct level based on XP
 * USES EXISTING APP FORMULA - DO NOT MODIFY
 */
function calculateLevel(xp) {
  return Math.floor(xp / 100) + 1;
}

async function recalculateLevels() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✓ Connected to MongoDB\n');

    console.log('Fetching all users...');
    const users = await User.find({});
    console.log(`Found ${users.length} users\n`);

    let updatedCount = 0;
    const updates = [];

    for (const user of users) {
      const currentLevel = user.level;
      const correctLevel = calculateLevel(user.xp);

      if (currentLevel !== correctLevel) {
        updates.push({
          name: user.name,
          xp: user.xp,
          oldLevel: currentLevel,
          newLevel: correctLevel,
        });

        user.level = correctLevel;
        await user.save();
        updatedCount++;
      }
    }

    console.log('=== RECALCULATION COMPLETE ===\n');
    console.log(`Total users: ${users.length}`);
    console.log(`Users updated: ${updatedCount}`);
    console.log(`Users already correct: ${users.length - updatedCount}\n`);

    if (updates.length > 0) {
      console.log('UPDATED USERS:');
      console.log('─'.repeat(70));
      updates.forEach(u => {
        console.log(`${u.name.padEnd(20)} | ${String(u.xp).padEnd(6)} XP | Level ${u.oldLevel} → ${u.newLevel}`);
      });
      console.log('─'.repeat(70));
    } else {
      console.log('No users needed level correction.');
    }

    console.log('\n✓ Script completed successfully');

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error.stack);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    console.log('\n✓ Database connection closed');
  }
}

// Run the script
recalculateLevels();
