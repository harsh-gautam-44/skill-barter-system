function getSkillName(skill) {
  if (typeof skill === 'string') {
    return skill.trim();
  }

  if (skill && typeof skill === 'object' && typeof skill.name === 'string') {
    return skill.name.trim();
  }

  return '';
}

function isSkillVerified(skill) {
  return Boolean(skill && typeof skill === 'object' && skill.verified === true);
}

function extractSkillNames(skills, options = {}) {
  if (!Array.isArray(skills)) return [];

  return skills
    .filter(skill => !options.verifiedOnly || isSkillVerified(skill))
    .map(skill => {
      const name = getSkillName(skill);
      return options.lowercase ? name.toLowerCase() : name;
    })
    .filter(Boolean);
}

function toSkillObject(skill) {
  const name = getSkillName(skill);
  if (!name) return null;

  if (skill && typeof skill === 'object') {
    skill.name = name;
    skill.verified = Boolean(skill.verified);
    skill.verifiedBy = skill.verifiedBy || null;
    skill.verificationData = skill.verificationData || {};
    return skill;
  }

  return {
    name,
    verified: false,
    verifiedBy: null,
    verificationData: {},
  };
}

function skillNameExpression(fieldPath) {
  return {
    $trim: {
      input: {
        $ifNull: [
          {
            $cond: {
              if: { $eq: [{ $type: fieldPath }, 'string'] },
              then: fieldPath,
              else: `${fieldPath}.name`,
            },
          },
          '',
        ],
      },
    },
  };
}

module.exports = {
  getSkillName,
  isSkillVerified,
  extractSkillNames,
  skillNameExpression,
  toSkillObject,
};
