import { useState, useEffect, useRef } from 'react'
import { useAuth } from '../context/AuthContext'
import { apiFetch, apiUpload } from '../services/api'
import { extractSkillNames } from '../utils/skills'

const ProfilePage = () => {
  const { user } = useAuth()
  
  // Autocomplete skill suggestions
  const allSkills = [
    'JavaScript', 'TypeScript', 'Python', 'React', 'Node.js', 'Vue', 'Angular',
    'Java', 'C++', 'C#', 'Go', 'Rust', 'SQL', 'MongoDB', 'PostgreSQL',
    'Docker', 'AWS', 'Machine Learning', 'Data Science', 'DSA', 'System Design',
    'DevOps', 'Flutter', 'Swift', 'Kotlin'
  ]
  
  // Predefined popular skills
  const popularSkills = [
    'JavaScript', 'Python', 'React', 'Node.js', 'Machine Learning',
    'Data Science', 'DSA', 'System Design', 'DevOps', 'Docker',
    'AWS', 'TypeScript', 'Flutter', 'SQL', 'Rust', 'Java',
    'C++', 'MongoDB', 'Express', 'Next.js'
  ]
  
  // Form fields
  const [bio, setBio] = useState('')
  const [skillsOffered, setSkillsOffered] = useState([])
  const [skillsWanted, setSkillsWanted] = useState([])
  const [experienceLevel, setExperienceLevel] = useState('beginner')
  const [availability, setAvailability] = useState([])
  const [portfolioLinks, setPortfolioLinks] = useState([])
  const [githubUsername, setGithubUsername] = useState('')
  const [leetcodeUsername, setLeetcodeUsername] = useState('')
  
  // Temporary input fields
  const [skillOfferedInput, setSkillOfferedInput] = useState('')
  const [skillWantedInput, setSkillWantedInput] = useState('')
  const [timeSlotInput, setTimeSlotInput] = useState('')
  
  // Autocomplete state
  const [showOfferedDropdown, setShowOfferedDropdown] = useState(false)
  const [showWantedDropdown, setShowWantedDropdown] = useState(false)
  const [hoveredOfferedIndex, setHoveredOfferedIndex] = useState(-1)
  const [hoveredWantedIndex, setHoveredWantedIndex] = useState(-1)
  const offeredDropdownRef = useRef(null)
  const wantedDropdownRef = useRef(null)
  
  // UI state
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  
  // Avatar upload
  const [avatarFile, setAvatarFile] = useState(null)
  const [avatarPreview, setAvatarPreview] = useState(null)
  const [uploadingAvatar, setUploadingAvatar] = useState(false)

  // Avatar URL helpers (same as FeedPage)
  const getInitialsAvatarUrl = (name = 'User') => {
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=667eea&color=fff&size=128`
  }

  const getAvatarUrl = (profilePicture, name) => {
    if (!profilePicture) return getInitialsAvatarUrl(name)

    if (/^https?:\/\//i.test(profilePicture)) {
      return profilePicture
    }

    return `http://localhost:5000/uploads/avatars/${profilePicture}`
  }

  const handleAvatarError = (event, name) => {
    const fallbackUrl = getInitialsAvatarUrl(name)

    if (event.currentTarget.src !== fallbackUrl) {
      event.currentTarget.src = fallbackUrl
    }
  }

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const response = await apiFetch('/auth/me')
        const userData = response.data
        
        setBio(userData.bio || '')
        
        const extractedSkillsOffered = extractSkillNames(userData.skillsOffered)
        const extractedSkillsWanted = extractSkillNames(userData.skillsWanted)
        
        setSkillsOffered(extractedSkillsOffered)
        setSkillsWanted(extractedSkillsWanted)
        setExperienceLevel(userData.experienceLevel || 'beginner')
        setAvailability(userData.availability || [])
        setPortfolioLinks(userData.portfolioLinks || [])
        setGithubUsername(userData.githubUsername || '')
        setLeetcodeUsername(userData.leetcodeUsername || '')
        
        if (userData.profilePicture) {
          setAvatarPreview(getAvatarUrl(userData.profilePicture, userData.name))
        }
      } catch (err) {
        setError('Failed to load profile')
      }
    }
    
    loadProfile()
  }, [])

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (offeredDropdownRef.current && !offeredDropdownRef.current.contains(event.target)) {
        setShowOfferedDropdown(false)
      }
      if (wantedDropdownRef.current && !wantedDropdownRef.current.contains(event.target)) {
        setShowWantedDropdown(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setSuccess('')
    
    try {
      await apiFetch('/users/profile', {
        method: 'PUT',
        body: JSON.stringify({
          bio,
          skillsOffered,
          skillsWanted,
          experienceLevel,
          availability,
          portfolioLinks,
          githubUsername,
          leetcodeUsername,
        }),
      })
      setSuccess('Profile updated successfully!')
      setTimeout(() => setSuccess(''), 3000)
    } catch (err) {
      setError(err.message || 'Failed to update profile')
    } finally {
      setLoading(false)
    }
  }

  const handleAvatarChange = (e) => {
    const file = e.target.files[0]
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setError('File too large (max 5MB)')
        return
      }
      setAvatarFile(file)
      const reader = new FileReader()
      reader.onloadend = () => {
        setAvatarPreview(reader.result)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleAvatarUpload = async () => {
    if (!avatarFile) return
    
    setUploadingAvatar(true)
    setError('')
    
    try {
      const formData = new FormData()
      formData.append('avatar', avatarFile)
      
      const response = await apiUpload('/users/avatar', formData)
      setSuccess('Avatar uploaded successfully!')
      setAvatarFile(null)
      setAvatarPreview(getAvatarUrl(response.data.profilePicture, user?.name))
      setTimeout(() => setSuccess(''), 3000)
    } catch (err) {
      setError(err.message || 'Failed to upload avatar')
    } finally {
      setUploadingAvatar(false)
    }
  }

  const addSkillOffered = (skill = null) => {
    const skillToAdd = skill || skillOfferedInput.trim()
    if (skillToAdd && !offeredSkillNames.includes(skillToAdd)) {
      setSkillsOffered([...skillsOffered, skillToAdd])
      if (!skill) setSkillOfferedInput('') // Only clear input if manually typed
    }
    setShowOfferedDropdown(false)
  }

  const removeSkillOffered = (index) => {
    setSkillsOffered(skillsOffered.filter((_, i) => i !== index))
  }

  const addSkillWanted = (skill = null) => {
    const skillToAdd = skill || skillWantedInput.trim()
    if (skillToAdd && !wantedSkillNames.includes(skillToAdd)) {
      setSkillsWanted([...skillsWanted, skillToAdd])
      if (!skill) setSkillWantedInput('') // Only clear input if manually typed
    }
    setShowWantedDropdown(false)
  }

  const removeSkillWanted = (index) => {
    setSkillsWanted(skillsWanted.filter((_, i) => i !== index))
  }

  const offeredSkillNames = extractSkillNames(skillsOffered)
  const wantedSkillNames = extractSkillNames(skillsWanted)

  // Filter skills for autocomplete
  const filteredOfferedSuggestions = skillOfferedInput.trim().length >= 1
    ? allSkills.filter(skill => 
        skill.toLowerCase().includes(skillOfferedInput.toLowerCase()) &&
        !offeredSkillNames.includes(skill)
      )
    : []

  const filteredWantedSuggestions = skillWantedInput.trim().length >= 1
    ? allSkills.filter(skill =>
        skill.toLowerCase().includes(skillWantedInput.toLowerCase()) &&
        !wantedSkillNames.includes(skill)
      )
    : []

  const handleOfferedInputChange = (e) => {
    setSkillOfferedInput(e.target.value)
    setShowOfferedDropdown(e.target.value.trim().length >= 1)
  }

  const handleWantedInputChange = (e) => {
    setSkillWantedInput(e.target.value)
    setShowWantedDropdown(e.target.value.trim().length >= 1)
  }

  const selectOfferedSuggestion = (skill) => {
    setSkillOfferedInput(skill)
    addSkillOffered(skill)
    setShowOfferedDropdown(false)
  }

  const selectWantedSuggestion = (skill) => {
    setSkillWantedInput(skill)
    addSkillWanted(skill)
    setShowWantedDropdown(false)
  }

  const addPortfolioLink = () => {
    setPortfolioLinks([...portfolioLinks, { title: '', url: '' }])
  }

  const updatePortfolioLink = (index, field, value) => {
    const updated = [...portfolioLinks]
    updated[index][field] = value
    setPortfolioLinks(updated)
  }

  const removePortfolioLink = (index) => {
    setPortfolioLinks(portfolioLinks.filter((_, i) => i !== index))
  }

  const addAvailability = () => {
    setAvailability([...availability, { day: '', slots: [] }])
  }

  const updateAvailabilityDay = (index, day) => {
    const updated = [...availability]
    updated[index].day = day
    setAvailability(updated)
  }

  const addTimeSlot = (dayIndex) => {
    if (timeSlotInput.trim()) {
      const updated = [...availability]
      if (!updated[dayIndex].slots.includes(timeSlotInput.trim())) {
        updated[dayIndex].slots.push(timeSlotInput.trim())
      }
      setAvailability(updated)
      setTimeSlotInput('')
    }
  }

  const removeTimeSlot = (dayIndex, slotIndex) => {
    const updated = [...availability]
    updated[dayIndex].slots = updated[dayIndex].slots.filter((_, i) => i !== slotIndex)
    setAvailability(updated)
  }

  const removeAvailability = (index) => {
    setAvailability(availability.filter((_, i) => i !== index))
  }

  // Profile completeness calculation
  const calculateCompleteness = () => {
    let score = 0
    const incomplete = []

    // Has profile picture (+20%)
    if (avatarPreview) {
      score += 20
    } else {
      incomplete.push({ text: 'Add a profile picture', action: 'avatar' })
    }

    // Has bio (+20%)
    if (bio.trim().length > 0) {
      score += 20
    } else {
      incomplete.push({ text: 'Add a bio', action: 'bio' })
    }

    // Has at least 1 skill offered (+20%)
    if (offeredSkillNames.length > 0) {
      score += 20
    } else {
      incomplete.push({ text: 'Add at least one skill you can teach', action: 'skillsOffered' })
    }

    // Has at least 1 verified skill (+20%)
    // Check if user has any verified skills (this would come from backend, but we'll check if they have GitHub/LeetCode usernames set)
    if (githubUsername.trim() || leetcodeUsername.trim()) {
      score += 20
    } else {
      incomplete.push({ text: 'Verify your skills on GitHub or LeetCode', action: 'verify' })
    }

    // Has availability set (+20%)
    if (availability.length > 0 && availability.some(a => a.day && a.slots.length > 0)) {
      score += 20
    } else {
      incomplete.push({ text: 'Add your availability', action: 'availability' })
    }

    return { score, incomplete }
  }

  const completeness = calculateCompleteness()

  const scrollToSection = (action) => {
    // Smooth scroll to the relevant section
    const element = document.querySelector(`[data-section="${action}"]`)
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }

  return (
    <div style={styles.container}>
      <h1 style={styles.title}>Edit Profile</h1>

      {error && <div style={styles.error}>{error}</div>}
      {success && <div style={styles.success}>{success}</div>}

      {/* Profile Completeness Indicator */}
      <div style={styles.completenessSection}>
        <div style={styles.completenessHeader}>
          <h3 style={styles.completenessTitle}>Profile Completeness</h3>
          <span style={styles.completenessScore}>{completeness.score}%</span>
        </div>
        <div style={styles.progressBarContainer}>
          <div 
            style={{
              ...styles.progressBar,
              width: `${completeness.score}%`,
              backgroundColor: 
                styles.gradients.primary
            }}
          />
        </div>
        {completeness.incomplete.length > 0 && (
          <div style={styles.incompleteSuggestions}>
            <p style={styles.suggestionsLabel}>Complete your profile:</p>
            <div style={styles.suggestionsList}>
              {completeness.incomplete.map((item, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => scrollToSection(item.action)}
                  style={styles.suggestionButton}
                >
                  {item.text}
                </button>
              ))}
            </div>
          </div>
        )}
        {completeness.score === 100 && (
          <p style={styles.completeMessage}>✓ Your profile is complete!</p>
        )}
      </div>

      {/* Avatar Section */}
      <div style={styles.avatarSection} data-section="avatar">
        <div style={styles.avatarContainer}>
          {avatarPreview ? (
            <img 
              src={avatarPreview} 
              alt="Avatar" 
              style={styles.avatar}
              onError={(e) => handleAvatarError(e, user?.name || 'User')}
            />
          ) : (
            <div style={styles.avatarPlaceholder}>
              {user?.name?.charAt(0) || 'U'}
            </div>
          )}
        </div>
        <div style={styles.avatarControls}>
          <input
            type="file"
            accept="image/*"
            onChange={handleAvatarChange}
            style={styles.fileInput}
            id="avatar-upload"
          />
          <label htmlFor="avatar-upload" style={styles.fileLabel}>
            Choose Image
          </label>
          {avatarFile && (
            <button
              onClick={handleAvatarUpload}
              disabled={uploadingAvatar}
              style={styles.uploadButton}
            >
              {uploadingAvatar ? 'Uploading...' : 'Upload Avatar'}
            </button>
          )}
        </div>
      </div>

      <form onSubmit={handleSubmit} style={styles.form}>
        {/* Bio */}
        <div style={styles.formGroup} data-section="bio">
          <label style={styles.label}>Bio ({bio.length}/500)</label>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            maxLength={500}
            rows={4}
            style={styles.textarea}
            placeholder="Tell others about yourself..."
          />
        </div>

        {/* Skills Offered */}
        <div style={styles.formGroup} data-section="skillsOffered">
          <label style={styles.label}>Skills I Can Teach</label>
          <div style={styles.autocompleteContainer} ref={offeredDropdownRef}>
            <div style={styles.skillsInput}>
              <input
                type="text"
                value={skillOfferedInput}
                onChange={handleOfferedInputChange}
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addSkillOffered())}
                style={styles.input}
                placeholder="e.g., React, Node.js"
              />
              <button type="button" onClick={() => addSkillOffered()} style={styles.addButton}>
                Add
              </button>
            </div>
            
            {/* Autocomplete Dropdown */}
            {showOfferedDropdown && filteredOfferedSuggestions.length > 0 && (
              <div style={styles.autocompleteDropdown}>
                {filteredOfferedSuggestions.map((skill, index) => (
                  <div
                    key={skill}
                    onClick={() => selectOfferedSuggestion(skill)}
                    onMouseEnter={() => setHoveredOfferedIndex(index)}
                    onMouseLeave={() => setHoveredOfferedIndex(-1)}
                    style={{
                      ...styles.autocompleteItem,
                      ...(hoveredOfferedIndex === index ? styles.autocompleteItemHover : {})
                    }}
                  >
                    {skill}
                  </div>
                ))}
              </div>
            )}
          </div>
          
          {/* Popular Skills Chips */}
          <div style={styles.popularSkillsSection}>
            <p style={styles.popularSkillsLabel}>Popular skills (click to add):</p>
            <div style={styles.popularSkillsChips}>
              {popularSkills.map(skill => {
                const isAdded = offeredSkillNames.includes(skill)
                return (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => !isAdded && addSkillOffered(skill)}
                    disabled={isAdded}
                    style={{
                      ...styles.popularSkillChip,
                      ...(isAdded ? styles.popularSkillChipDisabled : {})
                    }}
                  >
                    {skill}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Added Skills */}
          {offeredSkillNames.length > 0 && (
            <div>
              <p style={styles.addedSkillsLabel}>Your skills:</p>
              <div style={styles.chips}>
                {offeredSkillNames.map((skill, index) => (
                  <div key={index} style={styles.chipOffered}>
                    {skill}
                    <button
                      type="button"
                      onClick={() => removeSkillOffered(index)}
                      style={styles.chipRemove}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Skills Wanted */}
        <div style={styles.formGroup}>
          <label style={styles.label}>Skills I Want to Learn</label>
          <div style={styles.autocompleteContainer} ref={wantedDropdownRef}>
            <div style={styles.skillsInput}>
              <input
                type="text"
                value={skillWantedInput}
                onChange={handleWantedInputChange}
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addSkillWanted())}
                style={styles.input}
                placeholder="e.g., Python, Machine Learning"
              />
              <button type="button" onClick={() => addSkillWanted()} style={styles.addButton}>
                Add
              </button>
            </div>
            
            {/* Autocomplete Dropdown */}
            {showWantedDropdown && filteredWantedSuggestions.length > 0 && (
              <div style={styles.autocompleteDropdown}>
                {filteredWantedSuggestions.map((skill, index) => (
                  <div
                    key={skill}
                    onClick={() => selectWantedSuggestion(skill)}
                    onMouseEnter={() => setHoveredWantedIndex(index)}
                    onMouseLeave={() => setHoveredWantedIndex(-1)}
                    style={{
                      ...styles.autocompleteItem,
                      ...(hoveredWantedIndex === index ? styles.autocompleteItemHover : {})
                    }}
                  >
                    {skill}
                  </div>
                ))}
              </div>
            )}
          </div>
          
          {/* Popular Skills Chips */}
          <div style={styles.popularSkillsSection}>
            <p style={styles.popularSkillsLabel}>Popular skills (click to add):</p>
            <div style={styles.popularSkillsChips}>
              {popularSkills.map(skill => {
                const isAdded = wantedSkillNames.includes(skill)
                return (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => !isAdded && addSkillWanted(skill)}
                    disabled={isAdded}
                    style={{
                      ...styles.popularSkillChip,
                      ...(isAdded ? styles.popularSkillChipDisabled : {})
                    }}
                  >
                    {skill}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Added Skills */}
          {wantedSkillNames.length > 0 && (
            <div>
              <p style={styles.addedSkillsLabel}>Skills you want:</p>
              <div style={styles.chips}>
                {wantedSkillNames.map((skill, index) => (
                  <div key={index} style={styles.chipWanted}>
                    {skill}
                    <button
                      type="button"
                      onClick={() => removeSkillWanted(index)}
                      style={styles.chipRemove}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Experience Level */}
        <div style={styles.formGroup}>
          <label style={styles.label}>Experience Level</label>
          <select
            value={experienceLevel}
            onChange={(e) => setExperienceLevel(e.target.value)}
            style={styles.select}
          >
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </div>

        {/* Availability */}
        <div style={styles.formGroup} data-section="availability">
          <label style={styles.label}>Availability</label>
          {availability.map((avail, index) => (
            <div key={index} style={styles.availabilityItem}>
              <select
                value={avail.day}
                onChange={(e) => updateAvailabilityDay(index, e.target.value)}
                style={styles.selectSmall}
              >
                <option value="">Select Day</option>
                <option value="Monday">Monday</option>
                <option value="Tuesday">Tuesday</option>
                <option value="Wednesday">Wednesday</option>
                <option value="Thursday">Thursday</option>
                <option value="Friday">Friday</option>
                <option value="Saturday">Saturday</option>
                <option value="Sunday">Sunday</option>
              </select>
              <div style={styles.timeSlots}>
                {avail.slots.map((slot, slotIndex) => (
                  <span key={slotIndex} style={styles.timeSlot}>
                    {slot}
                    <button
                      type="button"
                      onClick={() => removeTimeSlot(index, slotIndex)}
                      style={styles.chipRemove}
                    >
                      ×
                    </button>
                  </span>
                ))}
                <input
                  type="text"
                  value={timeSlotInput}
                  onChange={(e) => setTimeSlotInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addTimeSlot(index))}
                  placeholder="9:00-12:00"
                  style={styles.inputSmall}
                />
              </div>
              <button
                type="button"
                onClick={() => removeAvailability(index)}
                style={styles.removeButton}
              >
                Remove
              </button>
            </div>
          ))}
          <button type="button" onClick={addAvailability} style={styles.addButton}>
            Add Day
          </button>
        </div>

        {/* Portfolio Links */}
        <div style={styles.formGroup}>
          <label style={styles.label}>Portfolio Links</label>
          {portfolioLinks.map((link, index) => (
            <div key={index} style={styles.linkItem}>
              <input
                type="text"
                value={link.title}
                onChange={(e) => updatePortfolioLink(index, 'title', e.target.value)}
                placeholder="Title (e.g., GitHub)"
                style={styles.inputSmall}
              />
              <input
                type="url"
                value={link.url}
                onChange={(e) => updatePortfolioLink(index, 'url', e.target.value)}
                placeholder="URL"
                style={styles.input}
              />
              <button
                type="button"
                onClick={() => removePortfolioLink(index)}
                style={styles.removeButton}
              >
                Remove
              </button>
            </div>
          ))}
          <button type="button" onClick={addPortfolioLink} style={styles.addButton}>
            Add Link
          </button>
        </div>

        {/* Social Usernames */}
        <div style={styles.formGroup} data-section="verify">
          <label style={styles.label}>GitHub Username</label>
          <input
            type="text"
            value={githubUsername}
            onChange={(e) => setGithubUsername(e.target.value)}
            style={styles.input}
            placeholder="your-github-username"
          />
        </div>

        <div style={styles.formGroup}>
          <label style={styles.label}>LeetCode Username</label>
          <input
            type="text"
            value={leetcodeUsername}
            onChange={(e) => setLeetcodeUsername(e.target.value)}
            style={styles.input}
            placeholder="your-leetcode-username"
          />
        </div>

        <button type="submit" disabled={loading} style={styles.submitButton}>
          {loading ? 'Saving...' : 'Save Profile'}
        </button>
      </form>
    </div>
  )
}

const styles = {
  gradients: {
    primary: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    green: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
    cyan: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
    orange: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
    pink: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
  },
  container: {
    minHeight: '100vh',
    padding: '2rem',
    maxWidth: '800px',
    margin: '0 auto',
    background: '#f8f9ff',
  },
  title: {
    marginBottom: '2rem',
    color: '#24304f',
    fontSize: '2.25rem',
    fontWeight: 800,
  },
  error: {
    backgroundColor: 'white',
    color: '#d53f62',
    padding: '0.75rem',
    borderRadius: '16px',
    marginBottom: '1rem',
    boxShadow: '0 10px 40px rgba(102,126,234,0.15)',
    borderLeft: '5px solid #f5576c',
  },
  success: {
    background: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
    color: 'white',
    padding: '0.75rem',
    borderRadius: '16px',
    marginBottom: '1rem',
    boxShadow: '0 10px 40px rgba(102,126,234,0.15)',
    fontWeight: 700,
  },
  completenessSection: {
    backgroundColor: 'white',
    padding: '24px',
    borderRadius: '16px',
    boxShadow: '0 10px 40px rgba(102,126,234,0.15)',
    marginBottom: '2rem',
  },
  completenessHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1rem',
  },
  completenessTitle: {
    margin: 0,
    fontSize: '1.1rem',
    color: '#24304f',
  },
  completenessScore: {
    fontSize: '1.5rem',
    fontWeight: 'bold',
    color: '#667eea',
  },
  progressBarContainer: {
    width: '100%',
    height: '12px',
    backgroundColor: '#edf0ff',
    borderRadius: '6px',
    overflow: 'hidden',
    marginBottom: '1rem',
  },
  progressBar: {
    height: '100%',
    transition: 'width 0.3s ease, background-color 0.3s ease',
    borderRadius: '6px',
  },
  incompleteSuggestions: {
    marginTop: '1rem',
  },
  suggestionsLabel: {
    margin: '0 0 0.75rem 0',
    fontSize: '0.9rem',
    color: '#5f6685',
    fontWeight: '500',
  },
  suggestionsList: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.5rem',
  },
  suggestionButton: {
    padding: '0.5rem 1rem',
    backgroundColor: 'white',
    color: '#667eea',
    border: '1px solid rgba(102,126,234,0.24)',
    borderRadius: '999px',
    fontSize: '0.85rem',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    fontWeight: '500',
  },
  completeMessage: {
    margin: '1rem 0 0 0',
    color: '#19b979',
    fontSize: '1rem',
    fontWeight: '600',
  },
  avatarSection: {
    display: 'flex',
    alignItems: 'center',
    gap: '2rem',
    marginBottom: '2rem',
    padding: '1.5rem',
    backgroundColor: 'white',
    borderRadius: '16px',
    boxShadow: '0 10px 40px rgba(102,126,234,0.15)',
  },
  avatarContainer: {
    flexShrink: 0,
  },
  avatar: {
    width: '120px',
    height: '120px',
    borderRadius: '50%',
    objectFit: 'cover',
  },
  avatarPlaceholder: {
    width: '120px',
    height: '120px',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'white',
    fontWeight: 700,
  },
  avatarControls: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  fileInput: {
    display: 'none',
  },
  fileLabel: {
    padding: '0.5rem 1rem',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    borderRadius: '12px',
    cursor: 'pointer',
    textAlign: 'center',
  },
  uploadButton: {
    padding: '0.5rem 1rem',
    background: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
    color: 'white',
    border: 'none',
    borderRadius: '12px',
    cursor: 'pointer',
  },
  form: {
    padding: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: '1.5rem',
  },
  formGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
    backgroundColor: 'white',
    padding: '24px',
    borderRadius: '16px',
    boxShadow: '0 10px 40px rgba(102,126,234,0.15)',
  },
  label: {
    fontWeight: 700,
    color: '#24304f',
  },
  input: {
    padding: '0.75rem',
    border: '1px solid rgba(102,126,234,0.18)',
    borderRadius: '12px',
    fontSize: '1rem',
    flex: 1,
    color: '#24304f',
    outline: 'none',
  },
  inputSmall: {
    padding: '0.5rem',
    border: '1px solid rgba(102,126,234,0.18)',
    borderRadius: '12px',
    fontSize: '0.9rem',
    outline: 'none',
  },
  textarea: {
    padding: '0.75rem',
    border: '1px solid rgba(102,126,234,0.18)',
    borderRadius: '12px',
    fontSize: '1rem',
    fontFamily: 'inherit',
    resize: 'vertical',
    color: '#24304f',
    outline: 'none',
  },
  select: {
    padding: '0.75rem',
    border: '1px solid rgba(102,126,234,0.18)',
    borderRadius: '12px',
    fontSize: '1rem',
    color: '#24304f',
    outline: 'none',
  },
  selectSmall: {
    padding: '0.5rem',
    border: '1px solid rgba(102,126,234,0.18)',
    borderRadius: '12px',
    fontSize: '0.9rem',
  },
  skillsInput: {
    display: 'flex',
    gap: '0.5rem',
  },
  autocompleteContainer: {
    position: 'relative',
  },
  autocompleteDropdown: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    backgroundColor: 'white',
    border: '1px solid rgba(102,126,234,0.14)',
    borderRadius: '16px',
    maxHeight: '200px',
    overflowY: 'auto',
    zIndex: 100,
    boxShadow: '0 10px 40px rgba(102,126,234,0.15)',
    marginTop: '0.5rem',
  },
  autocompleteItem: {
    padding: '0.75rem',
    cursor: 'pointer',
    borderBottom: '1px solid #edf0ff',
    transition: 'background-color 0.2s',
  },
  autocompleteItemHover: {
    backgroundColor: '#f8f9ff',
  },
  addButton: {
    padding: '0.5rem 1rem',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    border: 'none',
    borderRadius: '12px',
    cursor: 'pointer',
    fontWeight: 600,
  },
  chips: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.5rem',
    marginTop: '0.5rem',
  },
  chip: {
    padding: '0.5rem 0.75rem',
    borderRadius: '999px',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    fontWeight: 700,
    color: 'white',
  },
  chipOffered: {
    background: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
    color: 'white',
    padding: '0.5rem 0.75rem',
    borderRadius: '999px',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    fontWeight: 700,
  },
  chipWanted: {
    background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
    color: 'white',
    padding: '0.5rem 0.75rem',
    borderRadius: '999px',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    fontWeight: 700,
  },
  chipRemove: {
    background: 'none',
    border: 'none',
    color: 'white',
    fontSize: '1.2rem',
    cursor: 'pointer',
    padding: 0,
    lineHeight: 1,
  },
  popularSkillsSection: {
    marginTop: '1rem',
    padding: '1rem',
    backgroundColor: '#f8f9ff',
    borderRadius: '16px',
  },
  popularSkillsLabel: {
    margin: '0 0 0.75rem 0',
    fontSize: '0.9rem',
    color: '#5f6685',
    fontWeight: '500',
  },
  popularSkillsChips: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.5rem',
  },
  popularSkillChip: {
    backgroundColor: '#fff',
    color: '#667eea',
    padding: '0.5rem 0.9rem',
    borderRadius: '999px',
    border: '1px solid rgba(102,126,234,0.24)',
    fontSize: '0.85rem',
    fontWeight: '500',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  },
  popularSkillChipDisabled: {
    backgroundColor: '#e9ecef',
    color: '#adb5bd',
    borderColor: '#dee2e6',
    cursor: 'not-allowed',
    opacity: 0.6,
  },
  addedSkillsLabel: {
    margin: '1rem 0 0.5rem 0',
    fontSize: '0.9rem',
    color: '#5f6685',
    fontWeight: '500',
  },
  availabilityItem: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
    padding: '1rem',
    backgroundColor: '#f8f9ff',
    borderRadius: '16px',
    marginBottom: '0.5rem',
  },
  timeSlots: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.5rem',
    alignItems: 'center',
  },
  timeSlot: {
    backgroundColor: 'white',
    padding: '0.25rem 0.5rem',
    borderRadius: '999px',
    border: '1px solid rgba(102,126,234,0.16)',
    display: 'flex',
    alignItems: 'center',
    gap: '0.25rem',
  },
  linkItem: {
    display: 'flex',
    gap: '0.5rem',
    marginBottom: '0.5rem',
  },
  removeButton: {
    padding: '0.5rem 1rem',
    background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
    color: 'white',
    border: 'none',
    borderRadius: '12px',
    cursor: 'pointer',
  },
  submitButton: {
    width: '100%',
    padding: '1rem',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    border: 'none',
    borderRadius: '12px',
    fontSize: '1rem',
    cursor: 'pointer',
    marginTop: '1rem',
    fontWeight: 700,
    boxShadow: '0 10px 24px rgba(102,126,234,0.25)',
  },
}

export default ProfilePage
