export const getSkillName = (skill) => {
  if (typeof skill === 'string') {
    return skill.trim()
  }

  if (skill && typeof skill === 'object' && typeof skill.name === 'string') {
    return skill.name.trim()
  }

  return ''
}

export const isSkillVerified = (skill) => {
  return Boolean(skill && typeof skill === 'object' && skill.verified === true)
}

export const extractSkillNames = (skills, options = {}) => {
  if (!Array.isArray(skills)) return []

  return skills
    .filter(skill => !options.verifiedOnly || isSkillVerified(skill))
    .map(getSkillName)
    .filter(Boolean)
}

export const getSkillKey = (skill, fallbackIndex) => {
  if (skill && typeof skill === 'object') {
    return skill._id || skill.name || `skill-${fallbackIndex}`
  }

  return getSkillName(skill) || `skill-${fallbackIndex}`
}

export const getSkillStatusLabel = (skill) => {
  return isSkillVerified(skill) ? 'Verified' : 'Pending verification'
}
