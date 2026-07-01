import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { fetchMatches, fetchPotentialMatches, sendMatchRequest, acceptMatch, rejectMatch, setMatchUnread, clearMatchUnread } from '../features/matches/matchesSlice'
import { useAuth } from '../context/AuthContext'
import { useSocket } from '../context/SocketContext'
import {
  extractSkillNames,
  getSkillKey,
  getSkillStatusLabel,
  isSkillVerified,
} from '../utils/skills'

const MatchesPage = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { user } = useAuth()
  const socket = useSocket()
  const { items: matches = [], potentialMatches = [], status, potentialStatus, error } = useSelector((state) => state.matches)
  const [filter, setFilter] = useState('all')
  const [activeTab, setActiveTab] = useState('matches')
  const [sendingRequest, setSendingRequest] = useState(null)
  const [requestError, setRequestError] = useState('')
  const [skillSearchQuery, setSkillSearchQuery] = useState('')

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
    dispatch(fetchMatches())
  }, [dispatch])

  useEffect(() => {
    if (activeTab === 'discover') {
      dispatch(fetchPotentialMatches())
    }
  }, [activeTab, dispatch])

  // Socket listeners for unread messages
  useEffect(() => {
    if (!socket || !user) return

    // Listen for new messages in ANY match
    socket.on('new_message', ({ message }) => {
      // Only mark as unread if the message sender is NOT the current user
      if (message.sender._id !== user._id) {
        dispatch(setMatchUnread(message.match))
      }
    })

    // Listen for read status updates
    socket.on('match_read_updated', ({ matchId, userId }) => {
      if (userId === user._id) {
        // Current user read the chat, clear unread badge
        dispatch(clearMatchUnread(matchId))
      }
    })

    return () => {
      socket.off('new_message')
      socket.off('match_read_updated')
    }
  }, [socket, user, dispatch])

  const handleAccept = (matchId) => {
    dispatch(acceptMatch(matchId))
  }

  const handleReject = (matchId) => {
    dispatch(rejectMatch(matchId))
  }

  const handleSendRequest = async (potentialMatch) => {
    if (!potentialMatch?.user?._id) {
      setRequestError('Invalid match data')
      return
    }

    setSendingRequest(potentialMatch.user._id)
    setRequestError('')
    
    // Determine what verified teaching skills to offer
    const mySkills = extractSkillNames(user?.skillsOffered, { verifiedOnly: true })
    const theirWants = extractSkillNames(potentialMatch.user?.skillsWanted)
    const theirSkills = extractSkillNames(potentialMatch.user?.skillsOffered, { verifiedOnly: true })
    const myWants = extractSkillNames(user?.skillsWanted)
    
    // Find a skill I offer that they want
    const myOffer = mySkills.find(s => 
      theirWants.some(w => w.toLowerCase() === s.toLowerCase())
    ) || mySkills[0]
    
    // Find a skill they offer that I want
    const theirOffer = theirSkills.find(s => 
      myWants.some(w => w.toLowerCase() === s.toLowerCase())
    ) || theirSkills[0]

    if (!myOffer || !theirOffer) {
      setRequestError('Both members need verified teaching skills before a request can be sent.')
      setSendingRequest(null)
      return
    }
    
    try {
      await dispatch(sendMatchRequest({
        receiverId: potentialMatch.user._id,
        requesterOffers: myOffer,
        receiverOffers: theirOffer,
      })).unwrap()
      
      // Refresh the potential matches list to remove the user we just sent a request to
      await dispatch(fetchPotentialMatches()).unwrap()
      
      // Show success message
      setRequestError('')
      
      // Optionally switch to matches tab to see the new request
      // setActiveTab('matches')
    } catch (err) {
      console.error('Failed to send request:', err)
      setRequestError(err.message || 'Failed to send match request. Please try again.')
    } finally {
      setSendingRequest(null)
    }
  }

  const filteredMatches = (matches || []).filter(match => {
    if (filter === 'all') return true
    return match?.status === filter
  })

  const filteredPotentialMatches = (potentialMatches || []).filter(pm => {
    if (!skillSearchQuery.trim()) return true
    
    const query = skillSearchQuery.toLowerCase()
    const userName = (pm.user?.name || '').toLowerCase()
    const offeredSkills = extractSkillNames(pm.user?.skillsOffered || [])
    const wantedSkills = extractSkillNames(pm.user?.skillsWanted || [])
    
    return userName.includes(query) ||
           offeredSkills.some(skill => skill.toLowerCase().includes(query)) ||
           wantedSkills.some(skill => skill.toLowerCase().includes(query))
  })

  const getOtherUser = (match) => {
    if (!match || !user) return null
    return match.requester?._id === user._id ? match.receiver : match.requester
  }

  const isReceiver = (match) => {
    if (!match || !user) return false
    return match.receiver?._id === user._id
  }

  if (!user) {
    return (
      <div style={styles.container}>
        <h1 style={styles.title}>Matches</h1>
        <p>Loading user data...</p>
      </div>
    )
  }

  if (status === 'loading') {
    return (
      <div style={styles.container}>
        <h1 style={styles.title}>Matches</h1>
        <p>Loading matches...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div style={styles.container}>
        <h1 style={styles.title}>Matches</h1>
        <div style={styles.error}>{error}</div>
      </div>
    )
  }

  return (
    <div style={styles.container}>
      <h1 style={styles.title}>Matches</h1>

      {/* Tab Navigation */}
      <div style={styles.tabs}>
        <button
          onClick={() => setActiveTab('matches')}
          style={activeTab === 'matches' ? styles.tabActive : styles.tabButton}
        >
          My Matches
        </button>
        <button
          onClick={() => setActiveTab('discover')}
          style={activeTab === 'discover' ? styles.tabActive : styles.tabButton}
        >
          Discover
        </button>
      </div>

      {/* Matches Tab */}
      {activeTab === 'matches' && (
        <>
          {/* Filter Tabs */}
          <div style={styles.filters}>
            <button
              onClick={() => setFilter('all')}
              style={filter === 'all' ? styles.filterActive : styles.filterButton}
            >
              All ({(matches || []).length})
            </button>
            <button
              onClick={() => setFilter('pending')}
              style={filter === 'pending' ? styles.filterActive : styles.filterButton}
            >
              Pending ({(matches || []).filter(m => m?.status === 'pending').length})
            </button>
            <button
              onClick={() => setFilter('accepted')}
              style={filter === 'accepted' ? styles.filterActive : styles.filterButton}
            >
              Accepted ({(matches || []).filter(m => m?.status === 'accepted').length})
            </button>
            <button
              onClick={() => setFilter('rejected')}
              style={filter === 'rejected' ? styles.filterActive : styles.filterButton}
            >
              Rejected ({(matches || []).filter(m => m?.status === 'rejected').length})
            </button>
          </div>

          {status === 'loading' ? (
            <p>Loading matches...</p>
          ) : error ? (
            <div style={styles.error}>{error}</div>
          ) : filteredMatches.length === 0 ? (
            <div style={styles.empty}>
              <p>No matches found</p>
            </div>
          ) : (
            <div style={styles.matchesList}>
              {filteredMatches.map(match => {
                const otherUser = getOtherUser(match)
                const receiver = isReceiver(match)

                if (!otherUser) return null

                return (
                  <div
                    key={match._id}
                    style={styles.matchCard}
                    onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-2px)' }}
                    onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)' }}
                  >
                    {/* User Info */}
                    <div style={styles.userInfo}>
                      <div 
                        style={{...styles.avatar, cursor: 'pointer'}}
                        onClick={() => navigate(`/profile/${otherUser._id}`)}
                      >
                        {otherUser.profilePicture ? (
                          <img
                            src={getAvatarUrl(otherUser.profilePicture, otherUser.name)}
                            alt={otherUser.name}
                            style={styles.avatarImg}
                            onError={(e) => handleAvatarError(e, otherUser.name)}
                          />
                        ) : (
                          <div style={styles.avatarPlaceholder}>
                            {otherUser.name.charAt(0)}
                          </div>
                        )}
                      </div>
                      <div style={styles.userDetails}>
                        <h3 
                          style={{...styles.userName, cursor: 'pointer'}}
                          onClick={() => navigate(`/profile/${otherUser._id}`)}
                        >
                          {otherUser.name}
                        </h3>
                        <p style={styles.userLevel}>{otherUser.experienceLevel}</p>
                        <p style={styles.userRating}>⭐ {otherUser.averageRating.toFixed(1)}</p>
                      </div>
                    </div>

                    {/* Skills Exchange */}
                    <div style={styles.skillsExchange}>
                      <div style={styles.skillBox}>
                        <span style={styles.skillLabel}>
                          {receiver ? 'They teach:' : 'You teach:'}
                        </span>
                        <span style={styles.skillValue}>
                          {receiver ? match.requesterOffers : match.receiverOffers}
                        </span>
                      </div>
                      <div style={styles.arrow}>⇄</div>
                      <div style={styles.skillBox}>
                        <span style={styles.skillLabel}>
                          {receiver ? 'You teach:' : 'They teach:'}
                        </span>
                        <span style={styles.skillValue}>
                          {receiver ? match.receiverOffers : match.requesterOffers}
                        </span>
                      </div>
                    </div>

                    {/* Match Score */}
                    <div style={styles.scoreSection}>
                      <span style={styles.scoreLabel}>Match Score:</span>
                      <div style={styles.scoreBar}>
                        <div
                          style={{
                            ...styles.scoreBarFill,
                            width: `${(match.matchScore * 100).toFixed(0)}%`,
                            background: styles.gradients.primary,
                          }}
                        />
                      </div>
                      <span style={styles.scoreValue}>{(match.matchScore * 100).toFixed(0)}%</span>
                    </div>

                    {/* AI Similarity Score (if available) */}
                    {match.aiSimilarityScore && (
                      <div style={styles.aiScoreSection}>
                        <span style={styles.aiScoreLabel}>🤖 AI Match:</span>
                        <div style={styles.scoreBar}>
                          <div
                            style={{
                              ...styles.scoreBarFill,
                              width: `${(match.aiSimilarityScore * 100).toFixed(0)}%`,
                              background: styles.gradients.cyan,
                            }}
                          />
                        </div>
                        <span style={styles.aiScoreValue}>{(match.aiSimilarityScore * 100).toFixed(0)}%</span>
                      </div>
                    )}

                    {/* Status Badge */}
                    <div style={styles.statusSection}>
                      <span style={{
                        ...styles.statusBadge,
                        background: styles.statusGradients[match.status] || styles.gradients.primary,
                      }}>
                        {match.status.toUpperCase()}
                      </span>
                    </div>

                    {/* Actions */}
                    <div style={styles.actions}>
                      {match.status === 'pending' && receiver && (
                        <>
                          <button
                            onClick={() => handleAccept(match._id)}
                            style={styles.acceptButton}
                          >
                            Accept
                          </button>
                          <button
                            onClick={() => handleReject(match._id)}
                            style={styles.rejectButton}
                          >
                            Reject
                          </button>
                        </>
                      )}
                      {match.status === 'accepted' && (
                        <div style={styles.chatButtonContainer}>
                          <button
                            onClick={() => navigate(`/chat/${match._id}`)}
                            style={styles.chatButton}
                          >
                            Open Chat
                          </button>
                          {match.hasUnread && (
                            <span style={styles.newBadge}>NEW</span>
                          )}
                        </div>
                      )}
                      {match.status === 'pending' && !receiver && (
                        <span style={styles.waitingText}>Waiting for response...</span>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </>
      )}

      {/* Discover Tab */}
      {activeTab === 'discover' && (
        <>
          {/* Skill Search Filter */}
          <div style={styles.searchContainer}>
            <input
              type="text"
              placeholder="Search by name or skill..."
              value={skillSearchQuery}
              onChange={(e) => setSkillSearchQuery(e.target.value)}
              style={styles.searchInput}
            />
            {skillSearchQuery && (
              <button
                onClick={() => setSkillSearchQuery('')}
                style={styles.clearButton}
                title="Clear search"
              >
                ✕
              </button>
            )}
          </div>

          {requestError && (
            <div style={styles.error}>
              {requestError}
              <button 
                onClick={() => setRequestError('')}
                style={styles.errorCloseButton}
              >
                ✕
              </button>
            </div>
          )}
          
          {potentialStatus === 'loading' ? (
            <p>Finding potential matches...</p>
          ) : error ? (
            <div style={styles.error}>{error}</div>
          ) : filteredPotentialMatches.length === 0 ? (
            <div style={styles.empty}>
              <p>
                {skillSearchQuery 
                  ? `No matches found for "${skillSearchQuery}". Try searching by a different name or skill.`
                  : 'No potential matches found. Try updating your skills in your profile!'}
              </p>
            </div>
          ) : (
            <div style={styles.matchesList}>
              {filteredPotentialMatches.map(pm => {
                if (!pm?.user) return null
                
                return (
                  <div
                    key={pm.user._id}
                    style={styles.matchCard}
                    onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-2px)' }}
                    onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)' }}
                  >
                  {/* User Info */}
                  <div style={styles.userInfo}>
                    <div 
                      style={{...styles.avatar, cursor: 'pointer'}}
                      onClick={() => navigate(`/profile/${pm.user._id}`)}
                    >
                      {pm.user.profilePicture ? (
                        <img
                          src={getAvatarUrl(pm.user.profilePicture, pm.user.name)}
                          alt={pm.user.name}
                          style={styles.avatarImg}
                          onError={(e) => handleAvatarError(e, pm.user.name)}
                        />
                      ) : (
                        <div style={styles.avatarPlaceholder}>
                          {pm.user.name?.charAt(0) || '?'}
                        </div>
                      )}
                    </div>
                    <div style={styles.userDetails}>
                      <h3 
                        style={{...styles.userName, cursor: 'pointer'}}
                        onClick={() => navigate(`/profile/${pm.user._id}`)}
                      >
                        {pm.user.name || 'Unknown'}
                      </h3>
                      <p style={styles.userLevel}>{pm.user.experienceLevel || 'beginner'}</p>
                      <p style={styles.userRating}>⭐ {(pm.user.averageRating || 0).toFixed(1)}</p>
                    </div>
                  </div>

                  {/* Bio */}
                  {pm.user.bio && (
                    <div style={styles.bio}>
                      <p>{pm.user.bio}</p>
                    </div>
                  )}

                  {/* Skills */}
                  <div style={styles.skillsSection}>
                    {pm.user.skillsOffered && pm.user.skillsOffered.length > 0 && (
                      <div style={styles.skillsGroup}>
                        <span style={styles.skillsGroupLabel}>Offers:</span>
                        <div style={styles.skillTags}>
                          {pm.user.skillsOffered.map((skill, idx) => {
                            const skillName = extractSkillNames([skill])[0]
                            const isVerified = isSkillVerified(skill)
                            const statusLabel = getSkillStatusLabel(skill)
                            if (!skillName) return null

                            return (
                              <span 
                                key={getSkillKey(skill, idx)}
                                style={{
                                  ...styles.skillTag,
                                  ...(isVerified && { background: styles.gradients.green, fontWeight: 'bold' })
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
                        </div>
                      </div>
                    )}
                    {pm.user.skillsWanted && pm.user.skillsWanted.length > 0 && (
                      <div style={styles.skillsGroup}>
                        <span style={styles.skillsGroupLabel}>Wants:</span>
                        <div style={styles.skillTags}>
                          {pm.user.skillsWanted.map((skill, idx) => {
                            const skillName = extractSkillNames([skill])[0]
                            if (!skillName) return null

                            return (
                              <span key={getSkillKey(skill, idx)} style={styles.skillTagWanted}>{skillName}</span>
                            )
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Match Score */}
                  <div style={styles.scoreSection}>
                    <span style={styles.scoreLabel}>Match Score:</span>
                    <div style={styles.scoreBar}>
                      <div
                        style={{
                          ...styles.scoreBarFill,
                          width: `${((pm.matchScore || 0) * 100).toFixed(0)}%`,
                          background: styles.gradients.primary,
                        }}
                      />
                    </div>
                    <span style={styles.scoreValue}>{((pm.matchScore || 0) * 100).toFixed(0)}%</span>
                  </div>

                  {/* Actions */}
                  <div style={styles.actions}>
                    <button
                      onClick={() => handleSendRequest(pm)}
                      disabled={sendingRequest === pm.user._id}
                      style={{
                        ...styles.sendRequestButton,
                        ...(sendingRequest === pm.user._id ? styles.sendRequestButtonDisabled : {})
                      }}
                    >
                      {sendingRequest === pm.user._id ? 'Sending...' : 'Send Request'}
                    </button>
                  </div>
                </div>
              )
            })}
            </div>
          )}
        </>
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
  statusGradients: {
    accepted: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
    pending: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
    rejected: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
  },
  container: {
    minHeight: '100vh',
    padding: '2rem',
    maxWidth: '1200px',
    margin: '0 auto',
    background: '#f8f9ff',
  },
  title: {
    marginBottom: '2rem',
    color: '#24304f',
    fontSize: '2.25rem',
    fontWeight: 800,
  },
  tabs: {
    display: 'flex',
    gap: '0.75rem',
    marginBottom: '2rem',
    backgroundColor: 'white',
    padding: '0.5rem',
    borderRadius: '16px',
    boxShadow: '0 10px 40px rgba(102,126,234,0.15)',
  },
  tabButton: {
    padding: '0.75rem 1.5rem',
    backgroundColor: 'transparent',
    border: 'none',
    borderRadius: '12px',
    cursor: 'pointer',
    fontSize: '1rem',
    color: '#5f6685',
    fontWeight: 600,
  },
  tabActive: {
    padding: '0.75rem 1.5rem',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    border: 'none',
    borderRadius: '12px',
    cursor: 'pointer',
    fontSize: '1rem',
    color: 'white',
    fontWeight: 700,
    boxShadow: '0 10px 24px rgba(102,126,234,0.25)',
  },
  error: {
    backgroundColor: 'white',
    color: '#d53f62',
    padding: '1rem',
    borderRadius: '16px',
    marginBottom: '1rem',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    boxShadow: '0 10px 40px rgba(102,126,234,0.15)',
    borderLeft: '5px solid #f5576c',
  },
  searchContainer: {
    position: 'relative',
    marginBottom: '1.5rem',
  },
  searchInput: {
    width: '100%',
    padding: '1rem 2.75rem 1rem 1.25rem',
    fontSize: '1rem',
    border: '1px solid rgba(102,126,234,0.16)',
    borderRadius: '16px',
    outline: 'none',
    transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
    boxShadow: '0 10px 40px rgba(102,126,234,0.15)',
    color: '#24304f',
  },
  clearButton: {
    position: 'absolute',
    right: '0.75rem',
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
  errorCloseButton: {
    background: 'none',
    border: 'none',
    color: '#c33',
    fontSize: '1.2rem',
    cursor: 'pointer',
    padding: '0',
    lineHeight: '1',
    fontWeight: 'bold',
  },
  filters: {
    display: 'flex',
    gap: '0.75rem',
    marginBottom: '2rem',
    flexWrap: 'wrap',
  },
  filterButton: {
    padding: '0.75rem 1.5rem',
    backgroundColor: 'white',
    border: '1px solid rgba(102,126,234,0.14)',
    borderRadius: '12px',
    cursor: 'pointer',
    color: '#5f6685',
    fontWeight: 600,
    boxShadow: '0 8px 24px rgba(102,126,234,0.1)',
  },
  filterActive: {
    padding: '0.75rem 1.5rem',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    border: 'none',
    borderRadius: '12px',
    cursor: 'pointer',
    fontWeight: 700,
    boxShadow: '0 10px 24px rgba(102,126,234,0.25)',
  },
  empty: {
    textAlign: 'center',
    padding: '3rem',
    color: '#5f6685',
    backgroundColor: 'white',
    borderRadius: '16px',
    boxShadow: '0 10px 40px rgba(102,126,234,0.15)',
  },
  matchesList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.5rem',
  },
  matchCard: {
    backgroundColor: 'white',
    padding: '24px',
    borderRadius: '16px',
    boxShadow: '0 10px 40px rgba(102,126,234,0.15)',
    transition: 'transform 0.2s ease, box-shadow 0.2s ease',
  },
  userInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    marginBottom: '1rem',
  },
  avatar: {
    flexShrink: 0,
  },
  avatarImg: {
    width: '60px',
    height: '60px',
    borderRadius: '50%',
    objectFit: 'cover',
  },
  avatarPlaceholder: {
    width: '60px',
    height: '60px',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '1.5rem',
    fontWeight: 'bold',
  },
  userDetails: {
    flex: 1,
  },
  userName: {
    margin: 0,
    marginBottom: '0.25rem',
    color: '#24304f',
  },
  userLevel: {
    margin: 0,
    color: '#6b728c',
    fontSize: '0.9rem',
    textTransform: 'capitalize',
  },
  userRating: {
    margin: 0,
    color: '#6b728c',
    fontSize: '0.9rem',
  },
  skillsExchange: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    marginBottom: '1rem',
    padding: '1rem',
    backgroundColor: '#f8f9ff',
    borderRadius: '16px',
  },
  skillBox: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '0.25rem',
  },
  skillLabel: {
    fontSize: '0.85rem',
    color: '#6b728c',
  },
  skillValue: {
    fontSize: '1rem',
    fontWeight: '500',
    color: '#24304f',
  },
  arrow: {
    fontSize: '1.5rem',
    color: '#667eea',
    fontWeight: 800,
  },
  scoreSection: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    marginBottom: '1rem',
  },
  scoreLabel: {
    fontSize: '0.9rem',
    color: '#6b728c',
    minWidth: '100px',
  },
  scoreBar: {
    flex: 1,
    height: '20px',
    backgroundColor: '#edf0ff',
    borderRadius: '10px',
    overflow: 'hidden',
  },
  scoreBarFill: {
    height: '100%',
    transition: 'width 0.3s ease',
    borderRadius: '10px',
  },
  scoreValue: {
    fontSize: '0.9rem',
    fontWeight: 'bold',
    minWidth: '50px',
    textAlign: 'right',
  },
  aiScoreSection: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    marginBottom: '1rem',
  },
  aiScoreLabel: {
    fontSize: '0.9rem',
    color: '#9b59b6',
    fontWeight: '500',
    minWidth: '100px',
  },
  aiScoreValue: {
    fontSize: '0.9rem',
    fontWeight: 'bold',
    color: '#9b59b6',
    minWidth: '50px',
    textAlign: 'right',
  },
  statusSection: {
    marginBottom: '1rem',
  },
  statusBadge: {
    display: 'inline-block',
    padding: '0.45rem 0.9rem',
    borderRadius: '999px',
    color: 'white',
    fontSize: '0.85rem',
    fontWeight: 800,
    letterSpacing: '0',
  },
  actions: {
    display: 'flex',
    gap: '1rem',
    alignItems: 'center',
  },
  acceptButton: {
    padding: '0.75rem 1.5rem',
    background: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
    color: 'white',
    border: 'none',
    borderRadius: '12px',
    cursor: 'pointer',
    fontWeight: 600,
  },
  rejectButton: {
    padding: '0.75rem 1.5rem',
    background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
    color: 'white',
    border: 'none',
    borderRadius: '12px',
    cursor: 'pointer',
    fontWeight: 600,
  },
  chatButton: {
    padding: '0.75rem 1.5rem',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    border: 'none',
    borderRadius: '12px',
    cursor: 'pointer',
    fontWeight: 600,
  },
  waitingText: {
    color: '#666',
    fontStyle: 'italic',
  },
  chatButtonContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
  },
  newBadge: {
    background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
    color: 'white',
    padding: '0.35rem 0.65rem',
    borderRadius: '999px',
    fontSize: '0.75rem',
    fontWeight: 'bold',
    animation: 'pulse 2s infinite',
    textTransform: 'uppercase',
  },
  bio: {
    padding: '1rem',
    backgroundColor: '#f8f9ff',
    borderRadius: '16px',
    marginBottom: '1rem',
    fontSize: '0.95rem',
    color: '#5f6685',
  },
  skillsSection: {
    marginBottom: '1rem',
  },
  skillsGroup: {
    marginBottom: '0.75rem',
  },
  skillsGroupLabel: {
    fontSize: '0.85rem',
    fontWeight: 'bold',
    color: '#5f6685',
    marginBottom: '0.5rem',
    display: 'block',
  },
  skillTags: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.5rem',
  },
  skillTag: {
    background: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
    color: 'white',
    padding: '0.25rem 0.75rem',
    borderRadius: '999px',
    fontSize: '0.85rem',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
  },
  skillTagWanted: {
    background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
    color: 'white',
    padding: '0.25rem 0.75rem',
    borderRadius: '999px',
    fontSize: '0.85rem',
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
    backgroundColor: '#f4fff8',
    color: '#1e8449',
  },
  skillStatusPending: {
    backgroundColor: '#fff7e6',
    color: '#b9770e',
  },
  sendRequestButton: {
    padding: '0.75rem 1.5rem',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    border: 'none',
    borderRadius: '12px',
    cursor: 'pointer',
    fontWeight: 600,
    transition: 'opacity 0.2s ease, transform 0.2s ease',
  },
  sendRequestButtonDisabled: {
    opacity: 0.6,
    cursor: 'not-allowed',
  },
}

export default MatchesPage
