import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { useAuth } from '../context/AuthContext'
import { apiFetch } from '../services/api'
import {
  extractSkillNames,
  getSkillKey,
  isSkillVerified,
} from '../utils/skills'

const PublicProfilePage = () => {
  const { userId } = useParams()
  const navigate = useNavigate()
  const { user: currentUser } = useAuth()
  const { items: matches } = useSelector((state) => state.matches)
  
  const [profile, setProfile] = useState(null)
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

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
        setLoading(true)
        
        // Fetch user profile
        const profileResponse = await apiFetch(`/users/${userId}`)
        setProfile(profileResponse.data)
        
        // Fetch reviews
        const reviewsResponse = await apiFetch(`/reviews/user/${userId}`)
        setReviews(reviewsResponse.data)
        
        setError('')
      } catch (err) {
        setError(err.message || 'Failed to load profile')
      } finally {
        setLoading(false)
      }
    }

    if (userId) {
      loadProfile()
    }
  }, [userId])

  const hasExistingMatch = () => {
    if (!currentUser || !userId) return false
    
    return matches.some(match => {
      const otherUserId = match.requester._id === currentUser._id 
        ? match.receiver._id 
        : match.requester._id
      return otherUserId === userId
    })
  }

  const handleSendMatchRequest = () => {
    navigate('/matches?tab=discover')
  }

  const renderStars = (rating) => {
    return [1, 2, 3, 4, 5].map(star => (
      <span
        key={star}
        style={{ color: star <= Math.round(rating) ? '#f39c12' : '#ddd', fontSize: '1.2rem' }}
      >
        ★
      </span>
    ))
  }

  if (loading) {
    return (
      <div style={styles.container}>
        <div style={styles.loading}>Loading profile...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div style={styles.container}>
        <div style={styles.error}>{error}</div>
      </div>
    )
  }

  if (!profile) {
    return (
      <div style={styles.container}>
        <div style={styles.error}>Profile not found</div>
      </div>
    )
  }

  const isOwnProfile = currentUser && currentUser._id === userId
  const alreadyMatched = hasExistingMatch()

  return (
    <div style={styles.container}>
      {/* Profile Header */}
      <div style={styles.header}>
        <div style={styles.avatarSection}>
          {profile.profilePicture ? (
            <img
              src={getAvatarUrl(profile.profilePicture, profile.name)}
              alt={profile.name}
              style={styles.avatar}
              onError={(e) => handleAvatarError(e, profile.name)}
            />
          ) : (
            <div style={styles.avatarPlaceholder}>
              {profile.name.charAt(0)}
            </div>
          )}
        </div>
        
        <div style={styles.headerInfo}>
          <h1 style={styles.name}>{profile.name}</h1>
          <div style={styles.metaInfo}>
            <span style={styles.experienceLevel}>
              {profile.experienceLevel || 'beginner'}
            </span>
            <span style={styles.rating}>
              {renderStars(profile.averageRating || 0)}
              <span style={styles.ratingText}>
                {(profile.averageRating || 0).toFixed(1)} ({profile.totalReviews || 0} reviews)
              </span>
            </span>
          </div>
          
          {!isOwnProfile && (
            <div style={styles.actionSection}>
              {alreadyMatched ? (
                <div style={styles.matchedBadge}>Already Matched ✓</div>
              ) : (
                <button onClick={handleSendMatchRequest} style={styles.matchButton}>
                  Send Match Request
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bio */}
      {profile.bio && (
        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>About</h2>
          <p style={styles.bio}>{profile.bio}</p>
        </section>
      )}

      {/* Skills Offered */}
      {profile.skillsOffered && profile.skillsOffered.length > 0 && (
        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>Skills Offered</h2>
          <div style={styles.skillTags}>
            {profile.skillsOffered.map((skill, idx) => {
              const skillName = extractSkillNames([skill])[0]
              const verified = isSkillVerified(skill)
              if (!skillName) return null

              return (
                <span
                  key={getSkillKey(skill, idx)}
                  style={{
                    ...styles.skillTag,
                    ...(verified && styles.skillTagVerified),
                  }}
                >
                  {skillName}
                  {verified && <span style={styles.verifiedBadge}>✓ Verified</span>}
                </span>
              )
            })}
          </div>
        </section>
      )}

      {/* Skills Wanted */}
      {profile.skillsWanted && profile.skillsWanted.length > 0 && (
        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>Skills Wanted</h2>
          <div style={styles.skillTags}>
            {profile.skillsWanted.map((skill, idx) => {
              const skillName = extractSkillNames([skill])[0]
              if (!skillName) return null

              return (
                <span key={getSkillKey(skill, idx)} style={styles.skillTagWanted}>
                  {skillName}
                </span>
              )
            })}
          </div>
        </section>
      )}

      {/* GitHub Stats */}
      {profile.githubVerified && profile.githubData && (
        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>GitHub Stats</h2>
          <div style={styles.statsGrid}>
            {profile.githubData.publicRepos && (
              <div style={styles.statItem}>
                <div style={styles.statValue}>{profile.githubData.publicRepos}</div>
                <div style={styles.statLabel}>Repositories</div>
              </div>
            )}
            {profile.githubData.followers && (
              <div style={styles.statItem}>
                <div style={styles.statValue}>{profile.githubData.followers}</div>
                <div style={styles.statLabel}>Followers</div>
              </div>
            )}
          </div>
          {profile.githubData.languages && profile.githubData.languages.length > 0 && (
            <div style={styles.languagesSection}>
              <div style={styles.languagesLabel}>Languages:</div>
              <div style={styles.languageTags}>
                {profile.githubData.languages.map((lang, idx) => (
                  <span key={idx} style={styles.languageTag}>{lang}</span>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* LeetCode Stats */}
      {profile.leetcodeVerified && profile.leetcodeData && (
        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>LeetCode Stats</h2>
          <div style={styles.statsGrid}>
            {profile.leetcodeData.problemsSolved && (
              <div style={styles.statItem}>
                <div style={styles.statValue}>{profile.leetcodeData.problemsSolved}</div>
                <div style={styles.statLabel}>Problems Solved</div>
              </div>
            )}
            {profile.leetcodeData.ranking && (
              <div style={styles.statItem}>
                <div style={styles.statValue}>{profile.leetcodeData.ranking}</div>
                <div style={styles.statLabel}>Ranking</div>
              </div>
            )}
          </div>
          {(profile.leetcodeData.easyCount || profile.leetcodeData.mediumCount || profile.leetcodeData.hardCount) && (
            <div style={styles.difficultyGrid}>
              <div style={styles.difficultyItem}>
                <span style={styles.difficultyLabel}>Easy:</span> {profile.leetcodeData.easyCount || 0}
              </div>
              <div style={styles.difficultyItem}>
                <span style={styles.difficultyLabel}>Medium:</span> {profile.leetcodeData.mediumCount || 0}
              </div>
              <div style={styles.difficultyItem}>
                <span style={styles.difficultyLabel}>Hard:</span> {profile.leetcodeData.hardCount || 0}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Reviews */}
      {reviews.length > 0 && (
        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>Reviews ({reviews.length})</h2>
          <div style={styles.reviewsList}>
            {reviews.map(review => (
              <div key={review._id} style={styles.reviewCard}>
                <div style={styles.reviewHeader}>
                  <div style={styles.reviewerInfo}>
                    <div style={styles.reviewerAvatar}>
                      {review.reviewer.profilePicture ? (
                        <img
                          src={`http://localhost:5000/uploads/avatars/${review.reviewer.profilePicture}`}
                          alt={review.reviewer.name}
                          style={styles.reviewerAvatarImg}
                        />
                      ) : (
                        <div style={styles.reviewerAvatarPlaceholder}>
                          {review.reviewer.name.charAt(0)}
                        </div>
                      )}
                    </div>
                    <div>
                      <div style={styles.reviewerName}>{review.reviewer.name}</div>
                      <div style={styles.reviewDate}>
                        {new Date(review.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                  <div style={styles.reviewRating}>
                    {renderStars(review.rating)}
                  </div>
                </div>
                {review.comment && (
                  <p style={styles.reviewComment}>{review.comment}</p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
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
    maxWidth: '900px',
    margin: '0 auto',
    background: '#f8f9ff',
  },
  loading: {
    textAlign: 'center',
    padding: '3rem',
    color: '#5f6685',
  },
  error: {
    backgroundColor: 'white',
    color: '#d53f62',
    padding: '1rem',
    borderRadius: '16px',
    boxShadow: '0 10px 40px rgba(102,126,234,0.15)',
  },
  header: {
    display: 'flex',
    gap: '2rem',
    marginBottom: '2rem',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    padding: '32px',
    borderRadius: '16px',
    boxShadow: '0 10px 40px rgba(102,126,234,0.15)',
    color: 'white',
  },
  avatarSection: {
    flexShrink: 0,
  },
  avatar: {
    width: '120px',
    height: '120px',
    borderRadius: '50%',
    objectFit: 'cover',
    border: '4px solid rgba(255,255,255,0.65)',
  },
  avatarPlaceholder: {
    width: '120px',
    height: '120px',
    borderRadius: '50%',
    backgroundColor: 'rgba(255,255,255,0.22)',
    color: 'white',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '3rem',
    fontWeight: 'bold',
  },
  headerInfo: {
    flex: 1,
  },
  name: {
    margin: '0 0 0.5rem 0',
    color: 'white',
    fontSize: '2.25rem',
    fontWeight: 800,
  },
  metaInfo: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
    marginBottom: '1rem',
  },
  experienceLevel: {
    textTransform: 'capitalize',
    color: 'rgba(255,255,255,0.86)',
    fontSize: '1rem',
  },
  rating: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  ratingText: {
    color: 'rgba(255,255,255,0.86)',
    fontSize: '0.9rem',
  },
  actionSection: {
    marginTop: '1rem',
  },
  matchButton: {
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    border: 'none',
    padding: '0.75rem 1.5rem',
    borderRadius: '12px',
    cursor: 'pointer',
    fontSize: '1rem',
    fontWeight: 600,
    boxShadow: '0 10px 24px rgba(36,48,79,0.2)',
  },
  matchedBadge: {
    display: 'inline-block',
    background: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
    color: 'white',
    padding: '0.75rem 1.5rem',
    borderRadius: '12px',
    fontSize: '1rem',
    fontWeight: 600,
  },
  section: {
    backgroundColor: 'white',
    padding: '24px',
    borderRadius: '16px',
    boxShadow: '0 10px 40px rgba(102,126,234,0.15)',
    marginBottom: '1.5rem',
  },
  sectionTitle: {
    margin: '0 0 1rem 0',
    color: '#24304f',
    fontSize: '1.3rem',
  },
  bio: {
    color: '#5f6685',
    lineHeight: '1.6',
    margin: 0,
  },
  skillTags: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.5rem',
  },
  skillTag: {
    background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
    color: 'white',
    padding: '0.5rem 1rem',
    borderRadius: '999px',
    fontSize: '0.9rem',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  skillTagVerified: {
    background: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
    fontWeight: 'bold',
  },
  verifiedBadge: {
    fontSize: '0.75rem',
    padding: '0.1rem 0.4rem',
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderRadius: '999px',
  },
  skillTagWanted: {
    background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
    color: 'white',
    padding: '0.5rem 1rem',
    borderRadius: '999px',
    fontSize: '0.9rem',
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
    gap: '1rem',
    marginBottom: '1rem',
  },
  statItem: {
    textAlign: 'center',
    padding: '1rem',
    background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
    borderRadius: '16px',
    color: 'white',
    boxShadow: '0 8px 24px rgba(79,172,254,0.22)',
  },
  statValue: {
    fontSize: '2rem',
    fontWeight: 'bold',
    color: 'white',
    marginBottom: '0.25rem',
  },
  statLabel: {
    fontSize: '0.9rem',
    color: 'rgba(255,255,255,0.86)',
  },
  languagesSection: {
    marginTop: '1rem',
  },
  languagesLabel: {
    fontSize: '0.9rem',
    fontWeight: 'bold',
    color: '#5f6685',
    marginBottom: '0.5rem',
  },
  languageTags: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.5rem',
  },
  languageTag: {
    background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
    color: 'white',
    padding: '0.25rem 0.75rem',
    borderRadius: '999px',
    fontSize: '0.85rem',
  },
  difficultyGrid: {
    display: 'flex',
    gap: '1.5rem',
    marginTop: '1rem',
  },
  difficultyItem: {
    fontSize: '0.95rem',
    color: '#5f6685',
  },
  difficultyLabel: {
    fontWeight: 'bold',
  },
  reviewsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  reviewCard: {
    padding: '1rem',
    backgroundColor: 'white',
    borderRadius: '16px',
    boxShadow: '0 10px 40px rgba(102,126,234,0.15)',
  },
  reviewHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '0.75rem',
  },
  reviewerInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
  },
  reviewerAvatar: {
    flexShrink: 0,
  },
  reviewerAvatarImg: {
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    objectFit: 'cover',
  },
  reviewerAvatarPlaceholder: {
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '1rem',
    fontWeight: 'bold',
  },
  reviewerName: {
    fontWeight: '500',
    color: '#24304f',
  },
  reviewDate: {
    fontSize: '0.85rem',
    color: '#7a819d',
  },
  reviewRating: {
    fontSize: '1rem',
  },
  reviewComment: {
    margin: 0,
    color: '#5f6685',
    lineHeight: '1.6',
  },
}

export default PublicProfilePage
