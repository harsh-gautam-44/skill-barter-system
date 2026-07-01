const path = require('path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const User = require('../models/User.model');
const Match = require('../models/Match.model');
const Session = require('../models/Session.model');
const Message = require('../models/Message.model');
const Review = require('../models/Review.model');
const Transaction = require('../models/Transaction.model');
const Dispute = require('../models/Dispute.model');

const DEMO_PASSWORD = 'Demo@1234';
const SHOULD_CONFIRM = process.argv.includes('--confirm');

const MODEL_CLEAR_TARGETS = [
  { label: 'users', model: User, reason: 'primary user accounts' },
  { label: 'matches', model: Match, reason: 'requester/receiver reference users' },
  { label: 'sessions', model: Session, reason: 'teacher/learner and note creator reference users' },
  { label: 'messages', model: Message, reason: 'sender/readBy reference users and match chats' },
  { label: 'reviews', model: Review, reason: 'reviewer/reviewee reference users and sessions' },
  { label: 'transactions', model: Transaction, reason: 'user and session credit history references' },
  { label: 'disputes', model: Dispute, reason: 'raisedBy references users and session disputes' },
];

const OPTIONAL_COLLECTION_NAMES = [
  'notifications',
  'chats',
  'verificationrecords',
  'verificationRecords',
  'verifications',
];

const techSkills = [
  'React',
  'Node.js',
  'Python',
  'TypeScript',
  'Data Science',
  'Machine Learning',
  'DevOps',
  'AWS',
  'Docker',
  'Kubernetes',
  'UI/UX Design',
  'Product Management',
  'System Design',
  'SQL',
  'MongoDB',
  'Cybersecurity',
  'GraphQL',
  'Next.js',
  'Flutter',
  'Technical Writing',
];

const demoProfiles = [
  {
    name: 'Aisha Raman',
    title: 'Senior full-stack developer',
    email: 'aisha.raman@example.com',
    bio: 'Senior full-stack developer with 6 years of experience building fintech dashboards and payment workflows. She enjoys mentoring engineers on React architecture, clean API design, and pragmatic testing habits.',
    experienceLevel: 'advanced',
    offered: ['React', 'Node.js', 'System Design', 'TypeScript'],
    wanted: ['Machine Learning', 'Product Management'],
    githubUsername: 'aisharaman',
    leetcodeUsername: 'aisha_codes',
    avatar: 32,
  },
  {
    name: 'Marcus Bennett',
    title: 'Cloud infrastructure engineer',
    email: 'marcus.bennett@example.com',
    bio: 'Cloud infrastructure engineer focused on secure AWS platforms, CI/CD pipelines, and container orchestration. Marcus likes helping product teams make deployments calmer, faster, and easier to observe.',
    experienceLevel: 'advanced',
    offered: ['AWS', 'DevOps', 'Docker', 'Kubernetes'],
    wanted: ['UI/UX Design', 'Technical Writing'],
    githubUsername: 'mbennettcloud',
    avatar: 12,
  },
  {
    name: 'Priya Nair',
    title: 'Data scientist',
    email: 'priya.nair@example.com',
    bio: 'Data scientist with a background in marketplace analytics and recommendation systems. Priya teaches Python, exploratory analysis, and model evaluation with an emphasis on clear business storytelling.',
    experienceLevel: 'advanced',
    offered: ['Python', 'Data Science', 'Machine Learning', 'SQL'],
    wanted: ['React', 'Product Management'],
    githubUsername: 'priyanair-ds',
    leetcodeUsername: 'priyanair',
    avatar: 47,
  },
  {
    name: 'Daniel Kim',
    title: 'Frontend engineer',
    email: 'daniel.kim@example.com',
    bio: 'Frontend engineer specializing in accessible design systems and high-performance React applications. Daniel is passionate about helping developers turn rough product ideas into polished user experiences.',
    experienceLevel: 'intermediate',
    offered: ['React', 'TypeScript', 'Next.js', 'UI/UX Design'],
    wanted: ['Node.js', 'System Design'],
    githubUsername: 'danielkimui',
    avatar: 4,
  },
  {
    name: 'Sofia Alvarez',
    title: 'Product designer',
    email: 'sofia.alvarez@example.com',
    bio: 'Product designer with 7 years of experience in SaaS onboarding, research synthesis, and design systems. Sofia mentors engineers and founders on user interviews, prototyping, and usable interface patterns.',
    experienceLevel: 'advanced',
    offered: ['UI/UX Design', 'Product Management', 'Technical Writing'],
    wanted: ['React', 'Data Science'],
    avatar: 23,
  },
  {
    name: 'Ethan Brooks',
    title: 'Backend engineer',
    email: 'ethan.brooks@example.com',
    bio: 'Backend engineer experienced in Node.js services, database design, and API reliability for logistics platforms. Ethan enjoys teaching developers how to reason about system boundaries and production debugging.',
    experienceLevel: 'advanced',
    offered: ['Node.js', 'MongoDB', 'GraphQL', 'System Design'],
    wanted: ['DevOps', 'Cybersecurity'],
    githubUsername: 'ethanbrooks-api',
    avatar: 15,
  },
  {
    name: 'Mei Chen',
    title: 'Machine learning engineer',
    email: 'mei.chen@example.com',
    bio: 'Machine learning engineer working on document intelligence and applied NLP products. Mei helps learners move from notebooks to reliable model services with practical Python and data workflow guidance.',
    experienceLevel: 'advanced',
    offered: ['Machine Learning', 'Python', 'Data Science'],
    wanted: ['Kubernetes', 'System Design'],
    githubUsername: 'meichen-ml',
    leetcodeUsername: 'mei_ml',
    avatar: 48,
  },
  {
    name: 'Arjun Mehta',
    title: 'Mobile app developer',
    email: 'arjun.mehta@example.com',
    bio: 'Mobile app developer who builds Flutter and React Native experiences for education and healthcare teams. Arjun is a patient mentor for developers learning state management, app architecture, and release workflows.',
    experienceLevel: 'intermediate',
    offered: ['Flutter', 'React', 'UI/UX Design'],
    wanted: ['Node.js', 'AWS'],
    githubUsername: 'arjunmobile',
    avatar: 18,
  },
  {
    name: 'Olivia Carter',
    title: 'Security analyst',
    email: 'olivia.carter@example.com',
    bio: 'Security analyst focused on application security, threat modeling, and secure development practices. Olivia teaches teams how to spot common vulnerabilities and build safer review habits into everyday engineering.',
    experienceLevel: 'advanced',
    offered: ['Cybersecurity', 'Technical Writing', 'DevOps'],
    wanted: ['Python', 'Kubernetes'],
    githubUsername: 'oliviasec',
    avatar: 35,
  },
  {
    name: 'Noah Williams',
    title: 'Analytics engineer',
    email: 'noah.williams@example.com',
    bio: 'Analytics engineer with experience building trustworthy metrics layers and data pipelines for subscription businesses. Noah enjoys helping learners understand SQL, data modeling, and stakeholder-friendly dashboards.',
    experienceLevel: 'intermediate',
    offered: ['SQL', 'Data Science', 'Python'],
    wanted: ['Machine Learning', 'Product Management'],
    avatar: 9,
  },
  {
    name: 'Fatima Hassan',
    title: 'Technical program manager',
    email: 'fatima.hassan@example.com',
    bio: 'Technical program manager who has led cross-functional platform migrations and developer tooling rollouts. Fatima mentors engineers on product thinking, roadmap communication, and execution rituals that scale.',
    experienceLevel: 'advanced',
    offered: ['Product Management', 'Technical Writing', 'System Design'],
    wanted: ['AWS', 'React'],
    avatar: 29,
  },
  {
    name: 'Lucas Pereira',
    title: 'Platform engineer',
    email: 'lucas.pereira@example.com',
    bio: 'Platform engineer specializing in Kubernetes, observability, and internal developer experience. Lucas likes teaching practical DevOps patterns that reduce deployment risk without slowing teams down.',
    experienceLevel: 'advanced',
    offered: ['Kubernetes', 'Docker', 'DevOps', 'AWS'],
    wanted: ['Cybersecurity', 'GraphQL'],
    githubUsername: 'lucasplatform',
    avatar: 21,
  },
  {
    name: 'Grace Miller',
    title: 'Software engineering mentor',
    email: 'grace.miller@example.com',
    bio: 'Software engineering mentor with a decade of experience across startups and enterprise teams. Grace focuses on code review habits, technical interviewing, and building confidence with JavaScript fundamentals.',
    experienceLevel: 'advanced',
    offered: ['JavaScript', 'React', 'Technical Writing'],
    wanted: ['Data Science', 'UI/UX Design'],
    githubUsername: 'gracemillerdev',
    avatar: 41,
  },
  {
    name: 'Hiro Tanaka',
    title: 'Systems architect',
    email: 'hiro.tanaka@example.com',
    bio: 'Systems architect with deep experience in distributed systems, event-driven services, and API strategy. Hiro helps developers practice tradeoff analysis and communicate architectural decisions clearly.',
    experienceLevel: 'advanced',
    offered: ['System Design', 'Node.js', 'AWS', 'GraphQL'],
    wanted: ['Machine Learning', 'Product Management'],
    githubUsername: 'hirotanaka',
    leetcodeUsername: 'hiro_systems',
    avatar: 7,
  },
  {
    name: 'Nadia Petrova',
    title: 'Database specialist',
    email: 'nadia.petrova@example.com',
    bio: 'Database specialist focused on PostgreSQL, MongoDB, and query performance for growing SaaS products. Nadia mentors teams on schema design, indexing, and translating product questions into resilient data models.',
    experienceLevel: 'advanced',
    offered: ['SQL', 'MongoDB', 'System Design'],
    wanted: ['DevOps', 'React'],
    avatar: 26,
  },
  {
    name: 'Samuel Okafor',
    title: 'AI product engineer',
    email: 'samuel.okafor@example.com',
    bio: 'AI product engineer building LLM-assisted workflows for support and operations teams. Samuel teaches practical prototyping, evaluation loops, and how to connect AI features to real user needs.',
    experienceLevel: 'intermediate',
    offered: ['Python', 'Machine Learning', 'Product Management'],
    wanted: ['Cybersecurity', 'Kubernetes'],
    githubUsername: 'samuelai',
    avatar: 14,
  },
  {
    name: 'Elena Rossi',
    title: 'Design-minded frontend developer',
    email: 'elena.rossi@example.com',
    bio: 'Design-minded frontend developer with strong experience in component libraries, accessibility, and polished interaction details. Elena helps teams bridge the gap between Figma, code, and maintainable UI systems.',
    experienceLevel: 'intermediate',
    offered: ['React', 'UI/UX Design', 'Next.js'],
    wanted: ['Node.js', 'GraphQL'],
    githubUsername: 'elenarossi-ui',
    avatar: 31,
  },
  {
    name: 'Ben Thompson',
    title: 'Developer advocate',
    email: 'ben.thompson@example.com',
    bio: 'Developer advocate who creates tutorials, sample apps, and workshops for cloud and API products. Ben is great at helping technical learners explain ideas clearly and build portfolio-ready projects.',
    experienceLevel: 'intermediate',
    offered: ['Technical Writing', 'Node.js', 'AWS'],
    wanted: ['Data Science', 'UI/UX Design'],
    avatar: 38,
  },
];

function daysAgo(days) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date;
}

function makeSkill(name, index, forceVerified = false) {
  const verified = forceVerified || index % 3 !== 2;
  const verifiedBy = verified ? (['github', 'leetcode'][index % 2]) : null;

  return {
    _id: new mongoose.Types.ObjectId(),
    name,
    verified,
    verifiedBy,
    verificationData: verifiedBy === 'github'
      ? { repoCount: 2 + (index % 8) }
      : verifiedBy === 'leetcode'
        ? { problemsSolved: 85 + (index * 17), mediumHardCount: 18 + (index * 3) }
        : {},
  };
}

function makeAvailability(index) {
  const patterns = [
    [{ day: 'Monday', slots: ['18:00-20:00'] }, { day: 'Wednesday', slots: ['19:00-21:00'] }],
    [{ day: 'Tuesday', slots: ['07:00-09:00'] }, { day: 'Saturday', slots: ['10:00-13:00'] }],
    [{ day: 'Thursday', slots: ['17:00-19:00'] }, { day: 'Sunday', slots: ['09:00-11:00'] }],
    [{ day: 'Monday', slots: ['12:00-14:00'] }, { day: 'Friday', slots: ['16:00-18:00'] }],
  ];

  return patterns[index % patterns.length];
}

function makeAvatarUrl(name) {
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=667eea&color=fff&size=128`;
}

function buildDemoUsers(passwordHash) {
  return demoProfiles.map((profile, index) => {
    const createdAt = daysAgo(14 + (index * 5));
    const updatedAt = daysAgo(2 + (index % 11));
    const verifiedOffered = profile.offered.map((skill, skillIndex) => makeSkill(skill, index + skillIndex, skillIndex === 0));
    const wanted = profile.wanted.map((skill, skillIndex) => ({
      _id: new mongoose.Types.ObjectId(),
      name: skill,
      verified: false,
      verifiedBy: null,
      verificationData: {},
    }));
    const xp = 420 + (index * 185);
    const level = Math.max(1, Math.floor(xp / 500) + 1);
    const averageRating = Number((4.2 + ((index % 8) * 0.09)).toFixed(1));
    const totalReviews = 3 + (index % 9);
    const githubLanguages = profile.offered.filter(skill => techSkills.includes(skill)).slice(0, 4);

    return {
      name: profile.name,
      email: profile.email,
      passwordHash,
      role: 'user',
      bio: profile.bio,
      profilePicture: makeAvatarUrl(profile.name),
      skillsOffered: verifiedOffered,
      skillsWanted: wanted,
      experienceLevel: profile.experienceLevel,
      availability: makeAvailability(index),
      portfolioLinks: [
        {
          title: `${profile.name.split(' ')[0]}'s Portfolio`,
          url: `https://example.com/${profile.email.split('@')[0].replace('.', '-')}`,
        },
      ],
      credits: 6 + (index % 7),
      xp,
      level,
      streak: index % 6,
      lastSessionDate: daysAgo(index + 3),
      badges: index % 2 === 0 ? ['Helpful Mentor', 'Verified Skill'] : ['Fast Responder'],
      githubUsername: profile.githubUsername,
      githubVerified: Boolean(profile.githubUsername),
      githubData: profile.githubUsername
        ? {
            publicRepos: 18 + (index * 3),
            followers: 40 + (index * 7),
            languages: githubLanguages,
            repoLanguageStats: githubLanguages.map((language, languageIndex) => ({
              language,
              repoCount: 2 + languageIndex + (index % 3),
            })),
          }
        : undefined,
      leetcodeUsername: profile.leetcodeUsername,
      leetcodeVerified: Boolean(profile.leetcodeUsername),
      leetcodeData: profile.leetcodeUsername
        ? {
            problemsSolved: 130 + (index * 19),
            ranking: 25000 + (index * 1370),
            easyCount: 55 + index,
            mediumCount: 62 + (index * 2),
            hardCount: 13 + (index % 7),
          }
        : undefined,
      averageRating,
      totalReviews,
      isVerified: true,
      createdAt,
      updatedAt,
    };
  });
}

function makePreviewUser(user) {
  return {
    name: user.name,
    email: user.email,
    password: DEMO_PASSWORD,
    bio: user.bio,
    profilePicture: user.profilePicture,
    skillsOffered: user.skillsOffered,
    skillsWanted: user.skillsWanted,
    experienceLevel: user.experienceLevel,
    availability: user.availability,
    credits: user.credits,
    xp: user.xp,
    level: user.level,
    averageRating: user.averageRating,
    totalReviews: user.totalReviews,
    createdAt: user.createdAt,
  };
}

async function connect() {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is missing. Check server/.env.');
  }

  await mongoose.connect(process.env.MONGO_URI);
}

async function getCollectionsToClear() {
  const existingCollections = await mongoose.connection.db.listCollections().toArray();
  const existingNames = new Set(existingCollections.map(collection => collection.name));
  const optionalCollections = OPTIONAL_COLLECTION_NAMES
    .filter(name => existingNames.has(name))
    .map(name => ({ label: name, reason: 'existing auxiliary collection that may reference users' }));

  return {
    modelTargets: MODEL_CLEAR_TARGETS,
    optionalCollections,
  };
}

async function clearCollections(collectionPlan) {
  for (const target of collectionPlan.modelTargets) {
    const result = await target.model.deleteMany({});
    console.log(`Cleared ${target.label}: ${result.deletedCount} document(s) deleted`);
  }

  for (const target of collectionPlan.optionalCollections) {
    const result = await mongoose.connection.db.collection(target.label).deleteMany({});
    console.log(`Cleared ${target.label}: ${result.deletedCount} document(s) deleted`);
  }
}

async function main() {
  await connect();

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const users = buildDemoUsers(passwordHash);
  const collectionPlan = await getCollectionsToClear();

  console.log('\nCollections that will be cleared:');
  for (const target of collectionPlan.modelTargets) {
    console.log(`- ${target.label}: ${target.reason}`);
  }
  for (const target of collectionPlan.optionalCollections) {
    console.log(`- ${target.label}: ${target.reason}`);
  }
  if (collectionPlan.optionalCollections.length === 0) {
    console.log('- No optional notification/chat/verification collections currently detected.');
  }

  console.log('\nSample generated users:');
  console.dir(users.slice(0, 3).map(makePreviewUser), { depth: null, colors: true });

  if (!SHOULD_CONFIRM) {
    console.log('\nPreview only. Nothing was deleted or inserted.');
    console.log('Run `node server/scripts/reseedUsers.js --confirm` only after you explicitly approve this plan.');
    return;
  }

  console.log('\nConfirmation flag detected. Clearing collections and seeding demo users...');
  await clearCollections(collectionPlan);
  const createdUsers = await User.create(users);

  console.log('\nSeed complete.');
  console.log(`Total users created: ${createdUsers.length}`);
  console.log('Sample login credentials:');
  createdUsers.slice(0, 3).forEach(user => {
    console.log(`- ${user.email} / ${DEMO_PASSWORD}`);
  });
}

main()
  .catch(error => {
    console.error('Reseed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
