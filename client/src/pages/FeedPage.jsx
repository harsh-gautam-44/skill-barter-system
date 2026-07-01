import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { fetchFeed } from '../features/feed/feedSlice'
import { useAuth } from '../context/AuthContext'
import { apiFetch } from '../services/api'
import {
  extractSkillNames,
  getSkillKey,
  getSkillName,
  getSkillStatusLabel,
  isSkillVerified,
} from '../utils/skills'

const FeedPage = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { recentExchanges, newUsers, trendingSkills, status, error } = useSelector(
    (state) => state.feed
  )

  const [selectedSkillFilter, setSelectedSkillFilter] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [searchLoading, setSearchLoading] = useState(false)

  // Predefined in-demand skills
  const marketSkills = [
    'JavaScript', 'Python', 'React', 'Node.js', 'Machine Learning',
    'Data Science', 'DSA', 'System Design', 'DevOps', 'Docker',
    'AWS', 'TypeScript', 'Flutter', 'SQL', 'Rust'
  ]

  useEffect(() => {
    dispatch(fetchFeed())
  }, [dispatch])

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery)
    }, 300)
    
    return () => clearTimeout(timer)
  }, [searchQuery])

  // Fetch search results from backend
  useEffect(() => {
    const fetchSearchResults = async () => {
      if (!debouncedSearchQuery.trim()) {
        setSearchResults([])
        return
      }

      setSearchLoading(true)
      try {
        const response = await apiFetch(`/users/search?q=${encodeURIComponent(debouncedSearchQuery)}`)
        setSearchResults(response.data)
      } catch (err) {
        console.error('Search failed:', err)
        setSearchResults([])
      } finally {
        setSearchLoading(false)
      }
    }

    fetchSearchResults()
  }, [debouncedSearchQuery])

  const handleRefresh = () => {
    dispatch(fetchFeed())
    setSelectedSkillFilter(null) // Reset filter on refresh
  }

  const handleSkillFilterClick = (skill) => {
    setSelectedSkillFilter(selectedSkillFilter === skill ? null : skill)
  }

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

  // Filter new users by selected skill and search query
  const displayUsers = debouncedSearchQuery.trim() 
    ? searchResults  // Use backend search results
    : newUsers       // Use feed recommended users

  const filteredNewUsers = displayUsers.filter(user => {
    // Apply skill filter if selected
    if (selectedSkillFilter) {
      const hasSkill = extractSkillNames(user.skillsOffered).some(skillName =>
        skillName.toLowerCase() === selectedSkillFilter.toLowerCase()
      )
      if (!hasSkill) return false
    }
    
    return true
  })

  const formatDate = (dateString) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffMs = now - date
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
    const diffDays = Math.floor(diffHours / 24)

    if (diffHours < 1) return 'Just now'
    if (diffHours < 24) return `${diffHours}h ago`
    if (diffDays < 7) return `${diffDays}d ago`
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  const renderStars = (rating) => {
    return [1, 2, 3, 4, 5].map(star => (
      <span
        key={star}
        style={{ color: star <= Math.round(rating) ? '#f39c12' : '#ddd', fontSize: '0.9rem' }}
      >
        ★
      </span>
    ))
  }

  if (status === 'loading') {
    return (
      <div style={styles.container}>
        <div style={styles.loading}>Loading feed...</div>
      </div>
    )
  }

  if (status === 'failed') {
    return (
      <div style={styles.container}>
        <div style={styles.errorBox}>{error}</div>
      </div>
    )
  }

  return (
    <div style={styles.container}>
      {/* Page Header */}
      <div style={styles.pageHeader}>
        <h1 style={styles.pageTitle}>Skill Feed</h1>
        <button onClick={handleRefresh} style={styles.refreshButton}>
          ↻ Refresh
        </button>
      </div>

      <div style={styles.layout}>
        {/* Left Column — Recent Exchanges + Recommended Users */}
        <div style={styles.mainColumn}>

          {/* Recent Exchanges */}
          <section style={styles.section}>
            <h2 style={styles.sectionTitle}>Recent Exchanges</h2>
            {recentExchanges.length === 0 ? (
              <div style={styles.empty}>No completed exchanges yet</div>
            ) : (
              <div style={styles.cardList}>
                {recentExchanges.map(exchange => (
                  <div key={exchange._id} style={styles.exchangeCard}>
                    <div style={styles.exchangeUsers}>
                      {/* Teacher */}
                      <div style={styles.exchangeUser}>
                        <div 
                          style={{...styles.avatarSmall, cursor: 'pointer'}}
                          onClick={() => navigate(`/profile/${exchange.teacher._id}`)}
                        >
                          {exchange.teacher.profilePicture ? (
                            <img
                              src={getAvatarUrl(exchange.teacher.profilePicture, exchange.teacher.name)}
                              alt={`${exchange.teacher.name}'s profile`}
                              style={styles.avatarImg}
                              onError={(event) => handleAvatarError(event, exchange.teacher.name)}
                            />
                          ) : (
                            <div style={styles.avatarPlaceholder}>
                              {exchange.teacher.name.charAt(0)}
                            </div>
                          )}
                        </div>
                        <div>
                          <p 
                            style={{...styles.exchangeUserName, cursor: 'pointer'}}
                            onClick={() => navigate(`/profile/${exchange.teacher._id}`)}
                          >
                            {exchange.teacher.name}
                          </p>
                          <p style={styles.exchangeUserRole}>Teacher</p>
                        </div>
                      </div>

                      {/* Skill Badge */}
                      <div style={styles.exchangeSkillBadge}>
                        <span style={styles.exchangeArrow}>⇄</span>
                        <span style={styles.exchangeSkill}>{exchange.skill}</span>
                      </div>

                      {/* Learner */}
                      <div style={styles.exchangeUser}>
                        <div 
                          style={{...styles.avatarSmall, cursor: 'pointer'}}
                          onClick={() => navigate(`/profile/${exchange.learner._id}`)}
                        >
                          {exchange.learner.profilePicture ? (
                            <img
                              src={getAvatarUrl(exchange.learner.profilePicture, exchange.learner.name)}
                              alt={`${exchange.learner.name}'s profile`}
                              style={styles.avatarImg}
                              onError={(event) => handleAvatarError(event, exchange.learner.name)}
                            />
                          ) : (
                            <div style={styles.avatarPlaceholder}>
                              {exchange.learner.name.charAt(0)}
                            </div>
                          )}
                        </div>
                        <div>
                          <p 
                            style={{...styles.exchangeUserName, cursor: 'pointer'}}
                            onClick={() => navigate(`/profile/${exchange.learner._id}`)}
                          >
                            {exchange.learner.name}
                          </p>
                          <p style={styles.exchangeUserRole}>Learner</p>
                        </div>
                      </div>
                    </div>

                    <div style={styles.exchangeFooter}>
                      <span style={styles.exchangeTime}>{formatDate(exchange.completedAt)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Recommended Users */}
          <section style={styles.section}>
            <div style={styles.sectionHeader}>
              <h2 style={styles.sectionTitle}>Recommended Members</h2>
              {selectedSkillFilter && (
                <span style={styles.filterBadge}>
                  Filtered by: {selectedSkillFilter}
                  <button 
                    onClick={() => setSelectedSkillFilter(null)}
                    style={styles.clearFilterButton}
                  >
                    ✕
                  </button>
                </span>
              )}
            </div>
            
            {/* Search Input */}
            <div style={styles.searchContainer}>
              <input
                type="text"
                placeholder="Search by name or skill..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={styles.searchInput}
              />
              {searchLoading && (
                <span style={styles.searchLoading}>🔍</span>
              )}
              {searchQuery && !searchLoading && (
                <button
                  onClick={() => setSearchQuery('')}
                  style={styles.clearSearchButton}
                >
                  ✕
                </button>
              )}
            </div>
            
            {filteredNewUsers.length === 0 ? (
              <div style={styles.empty}>
                {searchLoading 
                  ? 'Searching...'
                  : debouncedSearchQuery 
                    ? `No members found for "${debouncedSearchQuery}"`
                    : selectedSkillFilter 
                      ? `No users found offering ${selectedSkillFilter}`
                      : 'No recommended members yet'
                }
              </div>
            ) : (
              <div style={styles.userGrid}>
                {filteredNewUsers.map(newUser => (
                  <div 
                    key={newUser._id} 
                    style={styles.userCard}
                    onClick={() => navigate(`/profile/${newUser._id}`)}
                  >
                    <div style={styles.userCardTop}>
                      <div style={styles.avatarMedium}>
                        {newUser.profilePicture ? (
                          <img
                            src={getAvatarUrl(newUser.profilePicture, newUser.name)}
                            alt={`${newUser.name}'s profile`}
                            style={styles.avatarImgMedium}
                            onError={(event) => handleAvatarError(event, newUser.name)}
                          />
                        ) : (
                          <div style={styles.avatarPlaceholderMedium}>
                            {newUser.name.charAt(0)}
                          </div>
                        )}
                      </div>
                      <div style={styles.userCardInfo}>
                        <h3 style={styles.userCardName}>{newUser.name}</h3>
                        <p style={styles.userCardLevel}>
                          {newUser.experienceLevel || 'beginner'}
                        </p>
                        <div style={styles.userCardRating}>
                          {renderStars(newUser.averageRating)}
                          <span style={styles.ratingNum}>
                            {newUser.averageRating > 0
                              ? ` ${newUser.averageRating.toFixed(1)}`
                              : ' New'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {newUser.skillsOffered && newUser.skillsOffered.length > 0 && (
                      <div style={styles.skillsRow}>
                        <span style={styles.skillsRowLabel}>Offers:</span>
                        <div style={styles.skillTags}>
                          {newUser.skillsOffered.slice(0, 3).map((skill, idx) => {
                            const skillName = getSkillName(skill)
                            const isVerified = isSkillVerified(skill)
                            const statusLabel = getSkillStatusLabel(skill)
                            if (!skillName) return null

                            return (
                              <span 
                                key={getSkillKey(skill, idx)}
                                style={{
                                  ...styles.skillTagGreen,
                                  ...(isVerified && { backgroundColor: '#27ae60', color: '#fff', fontWeight: 'bold' })
                                }}
                              >
                                {skillName}
                                <span
                                  style={{
                                    ...styles.skillStatusLabel,
                                    ...(isVerified ? styles.skillStatusVerified : styles.skillStatusPending),
                                  }}
                                >
                                  {statusLabel}
                                </span>
                              </span>
                            )
                          })}
                          {newUser.skillsOffered.length > 3 && (
                            <span style={styles.skillTagMore}>+{newUser.skillsOffered.length - 3}</span>
                          )}
                        </div>
                      </div>
                    )}

                    {newUser.skillsWanted && newUser.skillsWanted.length > 0 && (
                      <div style={styles.skillsRow}>
                        <span style={styles.skillsRowLabel}>Wants:</span>
                        <div style={styles.skillTags}>
                          {newUser.skillsWanted.slice(0, 3).map((skill, idx) => {
                            const skillName = getSkillName(skill)
                            if (!skillName) return null

                            return (
                              <span key={getSkillKey(skill, idx)} style={styles.skillTagBlue}>{skillName}</span>
                            )
                          })}
                          {newUser.skillsWanted.length > 3 && (
                            <span style={styles.skillTagMore}>+{newUser.skillsWanted.length - 3}</span>
                          )}
                        </div>
                      </div>
                    )}

                    <div style={styles.userCardFooter}>
                      <span style={styles.joinedDate}>
                        Joined {formatDate(newUser.createdAt)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Column — Trending Skills + Market Skills */}
        <aside style={styles.sidebar}>
          {/* Trending Skills in Market */}
          <section style={styles.sidebarSection}>
            <h2 style={styles.sectionTitle}>Trending Skills in Market</h2>
            <p style={styles.sidebarDescription}>
              Click a skill to filter new members
            </p>
            <div style={styles.marketSkillsGrid}>
              {marketSkills.map(skill => (
                <button
                  key={skill}
                  onClick={() => handleSkillFilterClick(skill)}
                  style={{
                    ...styles.marketSkillTag,
                    ...(selectedSkillFilter === skill ? styles.marketSkillTagActive : {})
                  }}
                >
                  {skill}
                </button>
              ))}
            </div>
          </section>

          {/* Trending Skills from Data */}
          <section style={styles.sidebarSection}>
            <h2 style={styles.sectionTitle}>Trending Skills</h2>
            {trendingSkills.length === 0 ? (
              <div style={styles.empty}>No data yet</div>
            ) : (
              <div style={styles.trendingList}>
                {trendingSkills.map((item, index) => {
                  const maxCount = trendingSkills[0]?.count || 1
                  const barWidth = Math.max(10, (item.count / maxCount) * 100)

                  return (
                    <div key={item.skill} style={styles.trendingItem}>
                      <div style={styles.trendingRank}>#{index + 1}</div>
                      <div style={styles.trendingInfo}>
                        <div style={styles.trendingSkillRow}>
                          <span style={styles.trendingSkillName}>{item.skill}</span>
                          <span style={styles.trendingCount}>{item.count}</span>
                        </div>
                        <div style={styles.trendingBar}>
                          <div
                            style={{
                              ...styles.trendingBarFill,
                              width: `${barWidth}%`,
                              backgroundColor: index < 3 ? '#3498db' : '#85c1e9',
                            }}
                          />
                        </div>
                        <div style={styles.trendingBreakdown}>
                          <span style={styles.trendingOffered}>
                            ↑ {item.offeredCount} offered
                          </span>
                          <span style={styles.trendingWanted}>
                            ↓ {item.wantedCount} wanted
                          </span>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  )
}

const styles = {
  container: {
    padding: '2rem',
    maxWidth: '1200px',
    margin: '0 auto',
    backgroundColor: '#f8f9ff',
    minHeight: '100vh',
  },
  pageHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '2rem',
  },
  pageTitle: {
    margin: 0,
    fontSize: '2rem',
    fontWeight: '700',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    backgroundClip: 'text',
  },
  refreshButton: {
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    border: 'none',
    borderRadius: '12px',
    padding: '0.75rem 1.5rem',
    cursor: 'pointer',
    fontSize: '0.95rem',
    fontWeight: '600',
    transition: 'opacity 0.2s',
  },
  loading: {
    padding: '4rem',
    textAlign: 'center',
    color: '#4a5568',
    fontSize: '1.1rem',
  },
  errorBox: {
    background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
    color: 'white',
    padding: '1rem',
    borderRadius: '12px',
    fontWeight: '500',
  },
  layout: {
    display: 'flex',
    gap: '2rem',
    alignItems: 'flex-start',
  },
  mainColumn: {
    flex: 1,
    minWidth: 0,
  },
  sidebar: {
    width: '300px',
    flexShrink: 0,
  },
  section: {
    marginBottom: '2.5rem',
  },
  sidebarSection: {
    backgroundColor: 'white',
    borderRadius: '16px',
    padding: '1.5rem',
    boxShadow: '0 10px 40px rgba(102,126,234,0.15)',
    position: 'sticky',
    top: '1rem',
    marginBottom: '1.5rem',
  },
  sectionTitle: {
    margin: '0 0 1.25rem 0',
    fontSize: '1.5rem',
    color: '#2d3748',
    fontWeight: '700',
  },
  sectionHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    marginBottom: '1.25rem',
    flexWrap: 'wrap',
  },
  filterBadge: {
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    padding: '0.5rem 1rem',
    borderRadius: '20px',
    fontSize: '0.85rem',
    fontWeight: '600',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  clearFilterButton: {
    backgroundColor: 'transparent',
    border: 'none',
    color: 'white',
    cursor: 'pointer',
    fontSize: '1rem',
    padding: '0',
    lineHeight: '1',
    fontWeight: 'bold',
  },
  sidebarDescription: {
    fontSize: '0.85rem',
    color: '#4a5568',
    margin: '0 0 1rem 0',
  },
  searchContainer: {
    position: 'relative',
    marginBottom: '1.5rem',
  },
  searchInput: {
    width: '100%',
    padding: '0.85rem 2.5rem 0.85rem 1rem',
    fontSize: '0.95rem',
    border: '2px solid #e2e8f0',
    borderRadius: '12px',
    outline: 'none',
    backgroundColor: 'white',
    boxShadow: '0 10px 40px rgba(102,126,234,0.15)',
    transition: 'border-color 0.2s ease',
  },
  clearSearchButton: {
    position: 'absolute',
    right: '1rem',
    top: '50%',
    transform: 'translateY(-50%)',
    background: 'none',
    border: 'none',
    color: '#999',
    fontSize: '1.2rem',
    cursor: 'pointer',
    padding: '0.25rem',
    lineHeight: '1',
    fontWeight: 'bold',
    transition: 'color 0.2s ease',
  },
  searchLoading: {
    position: 'absolute',
    right: '1rem',
    top: '50%',
    transform: 'translateY(-50%)',
    fontSize: '1.2rem',
    pointerEvents: 'none',
  },
  marketSkillsGrid: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.5rem',
  },
  marketSkillTag: {
    backgroundColor: '#f8f9ff',
    color: '#4a5568',
    padding: '0.5rem 0.9rem',
    borderRadius: '20px',
    fontSize: '0.85rem',
    fontWeight: '500',
    border: '2px solid #e2e8f0',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  },
  marketSkillTagActive: {
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    borderColor: 'transparent',
  },
  empty: {
    color: '#4a5568',
    padding: '2rem',
    textAlign: 'center',
    backgroundColor: 'white',
    borderRadius: '12px',
    border: '2px dashed #e2e8f0',
  },
  cardList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  exchangeCard: {
    backgroundColor: 'white',
    borderRadius: '16px',
    padding: '1.5rem',
    boxShadow: '0 10px 40px rgba(102,126,234,0.15)',
    borderLeft: '4px solid transparent',
    borderImage: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%) 1',
  },
  exchangeUsers: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    marginBottom: '0.75rem',
  },
  exchangeUser: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.6rem',
    flex: 1,
  },
  avatarSmall: {
    flexShrink: 0,
  },
  avatarImg: {
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    objectFit: 'cover',
  },
  avatarPlaceholder: {
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 'bold',
    fontSize: '1rem',
  },
  exchangeUserName: {
    margin: 0,
    fontWeight: '600',
    fontSize: '0.95rem',
    color: '#2d3748',
  },
  exchangeUserRole: {
    margin: 0,
    fontSize: '0.8rem',
    color: '#4a5568',
  },
  exchangeSkillBadge: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '0.2rem',
    flexShrink: 0,
  },
  exchangeArrow: {
    fontSize: '1.2rem',
    background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    backgroundClip: 'text',
  },
  exchangeSkill: {
    background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
    color: 'white',
    padding: '0.3rem 0.8rem',
    borderRadius: '12px',
    fontSize: '0.8rem',
    fontWeight: '600',
    whiteSpace: 'nowrap',
  },
  exchangeFooter: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTop: '1px solid #f0f0f0',
    paddingTop: '0.6rem',
  },
  exchangeTime: {
    fontSize: '0.82rem',
    color: '#4a5568',
  },
  userGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
    gap: '1rem',
  },
  userCard: {
    backgroundColor: 'white',
    borderRadius: '16px',
    padding: '1.5rem',
    boxShadow: '0 10px 40px rgba(102,126,234,0.15)',
    cursor: 'pointer',
    transition: 'transform 0.2s ease, boxShadow 0.2s ease',
  },
  userCardTop: {
    display: 'flex',
    gap: '0.75rem',
    marginBottom: '0.75rem',
  },
  avatarMedium: {
    flexShrink: 0,
  },
  avatarImgMedium: {
    width: '52px',
    height: '52px',
    borderRadius: '50%',
    objectFit: 'cover',
  },
  avatarPlaceholderMedium: {
    width: '52px',
    height: '52px',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 'bold',
    fontSize: '1.3rem',
  },
  userCardInfo: {
    flex: 1,
    minWidth: 0,
  },
  userCardName: {
    margin: '0 0 0.15rem 0',
    fontSize: '1rem',
    fontWeight: '600',
    color: '#2d3748',
  },
  userCardLevel: {
    margin: '0 0 0.25rem 0',
    fontSize: '0.82rem',
    color: '#4a5568',
    textTransform: 'capitalize',
  },
  userCardRating: {
    display: 'flex',
    alignItems: 'center',
  },
  ratingNum: {
    fontSize: '0.82rem',
    color: '#4a5568',
    marginLeft: '0.1rem',
  },
  skillsRow: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '0.5rem',
    marginBottom: '0.4rem',
  },
  skillsRowLabel: {
    fontSize: '0.78rem',
    color: '#4a5568',
    flexShrink: 0,
    paddingTop: '0.15rem',
    fontWeight: '600',
  },
  skillTags: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.3rem',
  },
  skillTagGreen: {
    background: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
    color: 'white',
    padding: '0.25rem 0.6rem',
    borderRadius: '12px',
    fontSize: '0.78rem',
    fontWeight: '600',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
  },
  skillTagBlue: {
    background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
    color: 'white',
    padding: '0.25rem 0.6rem',
    borderRadius: '12px',
    fontSize: '0.78rem',
    fontWeight: '600',
  },
  skillTagMore: {
    backgroundColor: '#f8f9ff',
    color: '#4a5568',
    padding: '0.25rem 0.6rem',
    borderRadius: '12px',
    fontSize: '0.78rem',
    fontWeight: '600',
  },
  skillStatusLabel: {
    padding: '0.05rem 0.35rem',
    borderRadius: '8px',
    fontSize: '0.65rem',
    fontWeight: '700',
    lineHeight: 1.2,
    whiteSpace: 'nowrap',
  },
  skillStatusVerified: {
    backgroundColor: 'rgba(255,255,255,0.3)',
    color: 'white',
  },
  skillStatusPending: {
    backgroundColor: 'rgba(255,255,255,0.3)',
    color: 'white',
  },
  userCardFooter: {
    marginTop: '0.75rem',
    paddingTop: '0.6rem',
    borderTop: '1px solid #f0f0f0',
  },
  joinedDate: {
    fontSize: '0.8rem',
    color: '#4a5568',
  },
  trendingList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  trendingItem: {
    display: 'flex',
    gap: '0.75rem',
    alignItems: 'flex-start',
  },
  trendingRank: {
    fontSize: '0.8rem',
    fontWeight: '700',
    color: '#cbd5e0',
    minWidth: '24px',
    paddingTop: '0.1rem',
  },
  trendingInfo: {
    flex: 1,
    minWidth: 0,
  },
  trendingSkillRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '0.3rem',
  },
  trendingSkillName: {
    fontWeight: '600',
    fontSize: '0.95rem',
    color: '#2d3748',
  },
  trendingCount: {
    fontSize: '0.82rem',
    fontWeight: '700',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    backgroundClip: 'text',
  },
  trendingBar: {
    height: '8px',
    backgroundColor: '#f8f9ff',
    borderRadius: '10px',
    overflow: 'hidden',
    marginBottom: '0.3rem',
  },
  trendingBarFill: {
    height: '100%',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    borderRadius: '10px',
    transition: 'width 0.3s ease',
  },
  trendingBreakdown: {
    display: 'flex',
    gap: '0.75rem',
  },
  trendingOffered: {
    fontSize: '0.75rem',
    color: '#4a5568',
    fontWeight: '500',
  },
  trendingWanted: {
    fontSize: '0.75rem',
    color: '#4a5568',
    fontWeight: '500',
  },
}

export default FeedPage
