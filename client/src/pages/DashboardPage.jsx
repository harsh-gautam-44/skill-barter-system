import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import GamificationWidget from '../components/gamification/GamificationWidget'

const DashboardPage = () => {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [showOnboarding, setShowOnboarding] = useState(false)
  const [onboardingStep, setOnboardingStep] = useState(1)
  const [onboardingChecked, setOnboardingChecked] = useState(false)

  useEffect(() => {
    // Only check once when user is loaded and we haven't checked yet
    if (user && user._id && !onboardingChecked) {
      const onboardingKey = `onboardingComplete_${user._id}`
      const hasSeenOnboarding = localStorage.getItem(onboardingKey)
      
      if (!hasSeenOnboarding) {
        setShowOnboarding(true)
      }
      setOnboardingChecked(true)
    }
  }, [user, onboardingChecked])

  const completeOnboarding = () => {
    if (user) {
      const onboardingKey = `onboardingComplete_${user._id}`
      localStorage.setItem(onboardingKey, 'true')
      setShowOnboarding(false)
    }
  }

  const handleStepAction = (path) => {
    if (onboardingStep === 3) {
      completeOnboarding()
    } else {
      setOnboardingStep(onboardingStep + 1)
    }
    navigate(path)
  }

  const skipOnboarding = () => {
    completeOnboarding()
  }

  return (
    <div style={styles.container}>
      {/* Hero Banner */}
      <div style={styles.hero}>
        <h1 style={styles.heroTitle}>Welcome back, {user?.name}! 👋</h1>
        <p style={styles.heroSubtitle}>Ready to exchange some knowledge today?</p>
      </div>

      {/* Stats Grid */}
      <div style={styles.statsGrid}>
        <div style={styles.statCard1}>
          <div style={styles.statIcon}>💰</div>
          <div style={styles.statNumber}>{user?.credits || 0}</div>
          <div style={styles.statLabel}>Credits</div>
        </div>
        <div style={styles.statCard2}>
          <div style={styles.statIcon}>🎯</div>
          <div style={styles.statNumber}>Level {user?.level || 1}</div>
          <div style={styles.statLabel}>Current Level</div>
        </div>
        <div style={styles.statCard3}>
          <div style={styles.statIcon}>⚡</div>
          <div style={styles.statNumber}>{user?.xp || 0}</div>
          <div style={styles.statLabel}>Total XP</div>
        </div>
        <div style={styles.statCard4}>
          <div style={styles.statIcon}>⭐</div>
          <div style={styles.statNumber}>{user?.averageRating?.toFixed(1) || 'N/A'}</div>
          <div style={styles.statLabel}>Rating</div>
        </div>
      </div>

      {/* XP Progress */}
      <div style={styles.progressCard}>
        <div style={styles.progressHeader}>
          <h3 style={styles.progressTitle}>XP Progress</h3>
          <span style={styles.progressText}>
            {user?.xp || 0} / {((user?.level || 1) * 100)} XP
          </span>
        </div>
        <div style={styles.progressBar}>
          <div style={{
            ...styles.progressFill,
            width: `${Math.min(((user?.xp || 0) % 100), 100)}%`
          }} />
        </div>
        <p style={styles.progressSubtext}>
          {100 - ((user?.xp || 0) % 100)} XP until next level
        </p>
      </div>

      {/* Quick Actions */}
      <div style={styles.actionsSection}>
        <h3 style={styles.actionsTitle}>Quick Actions</h3>
        <div style={styles.actionsGrid}>
          <button
            onClick={() => navigate('/matches')}
            style={styles.actionButton1}
          >
            <span style={styles.actionIcon}>🤝</span>
            <span style={styles.actionText}>Find Matches</span>
          </button>
          <button
            onClick={() => navigate('/sessions')}
            style={styles.actionButton2}
          >
            <span style={styles.actionIcon}>📅</span>
            <span style={styles.actionText}>Book Session</span>
          </button>
          <button
            onClick={() => navigate('/verification')}
            style={styles.actionButton3}
          >
            <span style={styles.actionIcon}>✅</span>
            <span style={styles.actionText}>Verify Skills</span>
          </button>
        </div>
      </div>

      {/* Badges Section */}
      {user?.badges && user.badges.length > 0 && (
        <div style={styles.badgesCard}>
          <h3 style={styles.badgesTitle}>Your Badges</h3>
          <div style={styles.badgesGrid}>
            {user.badges.map((badge, idx) => (
              <div key={idx} style={styles.badgeItem}>
                <span style={styles.badgeEmoji}>🏆</span>
                <span style={styles.badgeName}>{badge}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Onboarding Modal */}
      {showOnboarding && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalContent}>
            <div style={styles.modalHeader}>
              <h2 style={styles.modalTitle}>Welcome to Skill Barter! 🎉</h2>
              <button onClick={skipOnboarding} style={styles.skipButton}>
                Skip
              </button>
            </div>

            {/* Progress Indicators */}
            <div style={styles.progressDots}>
              {[1, 2, 3].map(step => (
                <div
                  key={step}
                  style={{
                    ...styles.dot,
                    ...(step === onboardingStep ? styles.dotActive : {}),
                    ...(step < onboardingStep ? styles.dotComplete : {})
                  }}
                />
              ))}
            </div>

            {/* Step 1: Add Skills */}
            {onboardingStep === 1 && (
              <div style={styles.stepContent}>
                <div style={styles.stepIcon}>📚</div>
                <h3 style={styles.stepTitle}>Step 1: Add Your Skills</h3>
                <p style={styles.stepDescription}>
                  Tell us what you can teach and what you want to learn. This helps us find the perfect matches for you.
                </p>
                <button
                  onClick={() => handleStepAction('/profile')}
                  style={styles.actionButton}
                >
                  Go to Profile
                </button>
              </div>
            )}

            {/* Step 2: Verify Skills */}
            {onboardingStep === 2 && (
              <div style={styles.stepContent}>
                <div style={styles.stepIcon}>✅</div>
                <h3 style={styles.stepTitle}>Step 2: Verify Your Skills</h3>
                <p style={styles.stepDescription}>
                  Link your GitHub or LeetCode account to verify your skills and build trust with the community.
                </p>
                <button
                  onClick={() => handleStepAction('/verification')}
                  style={styles.actionButton}
                >
                  Verify Skills
                </button>
              </div>
            )}

            {/* Step 3: Find Matches */}
            {onboardingStep === 3 && (
              <div style={styles.stepContent}>
                <div style={styles.stepIcon}>🤝</div>
                <h3 style={styles.stepTitle}>Step 3: Find Your First Match</h3>
                <p style={styles.stepDescription}>
                  Browse users with complementary skills and start exchanging knowledge!
                </p>
                <button
                  onClick={() => handleStepAction('/matches')}
                  style={styles.actionButton}
                >
                  Find Matches
                </button>
              </div>
            )}

            {/* Navigation */}
            <div style={styles.modalFooter}>
              {onboardingStep > 1 && (
                <button
                  onClick={() => setOnboardingStep(onboardingStep - 1)}
                  style={styles.backButton}
                >
                  Back
                </button>
              )}
              {onboardingStep < 3 && (
                <button
                  onClick={() => setOnboardingStep(onboardingStep + 1)}
                  style={styles.nextButton}
                >
                  Next
                </button>
              )}
            </div>
          </div>
        </div>
      )}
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
  hero: {
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    borderRadius: '16px',
    padding: '3rem 2rem',
    marginBottom: '2rem',
    textAlign: 'center',
    boxShadow: '0 10px 40px rgba(102,126,234,0.2)',
  },
  heroTitle: {
    color: 'white',
    fontSize: '2.5rem',
    fontWeight: '700',
    margin: '0 0 0.5rem 0',
  },
  heroSubtitle: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: '1.1rem',
    margin: 0,
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
    gap: '1.5rem',
    marginBottom: '2rem',
  },
  statCard1: {
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    borderRadius: '16px',
    padding: '2rem',
    textAlign: 'center',
    color: 'white',
    boxShadow: '0 10px 40px rgba(102,126,234,0.15)',
    transition: 'transform 0.2s',
  },
  statCard2: {
    background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
    borderRadius: '16px',
    padding: '2rem',
    textAlign: 'center',
    color: 'white',
    boxShadow: '0 10px 40px rgba(240,147,251,0.15)',
    transition: 'transform 0.2s',
  },
  statCard3: {
    background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
    borderRadius: '16px',
    padding: '2rem',
    textAlign: 'center',
    color: 'white',
    boxShadow: '0 10px 40px rgba(79,172,254,0.15)',
    transition: 'transform 0.2s',
  },
  statCard4: {
    background: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
    borderRadius: '16px',
    padding: '2rem',
    textAlign: 'center',
    color: 'white',
    boxShadow: '0 10px 40px rgba(250,112,154,0.15)',
    transition: 'transform 0.2s',
  },
  statIcon: {
    fontSize: '2.5rem',
    marginBottom: '0.5rem',
  },
  statNumber: {
    fontSize: '2rem',
    fontWeight: '700',
    marginBottom: '0.25rem',
  },
  statLabel: {
    fontSize: '0.9rem',
    opacity: 0.9,
    fontWeight: '500',
  },
  progressCard: {
    background: 'white',
    borderRadius: '16px',
    boxShadow: '0 10px 40px rgba(102,126,234,0.15)',
    padding: '2rem',
    marginBottom: '2rem',
  },
  progressHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1rem',
  },
  progressTitle: {
    fontSize: '1.5rem',
    fontWeight: '700',
    color: '#2d3748',
    margin: 0,
  },
  progressText: {
    fontSize: '1rem',
    fontWeight: '600',
    color: '#4a5568',
  },
  progressBar: {
    height: '16px',
    backgroundColor: '#e2e8f0',
    borderRadius: '20px',
    overflow: 'hidden',
    marginBottom: '0.5rem',
  },
  progressFill: {
    height: '100%',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    borderRadius: '20px',
    transition: 'width 0.3s ease',
  },
  progressSubtext: {
    color: '#4a5568',
    fontSize: '0.9rem',
    margin: 0,
  },
  actionsSection: {
    marginBottom: '2rem',
  },
  actionsTitle: {
    fontSize: '1.5rem',
    fontWeight: '700',
    color: '#2d3748',
    marginBottom: '1rem',
  },
  actionsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '1rem',
  },
  actionButton1: {
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    border: 'none',
    borderRadius: '12px',
    padding: '1.5rem',
    cursor: 'pointer',
    fontWeight: '600',
    fontSize: '1rem',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '0.5rem',
    transition: 'opacity 0.2s, transform 0.2s',
    boxShadow: '0 10px 40px rgba(102,126,234,0.15)',
  },
  actionButton2: {
    background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
    color: 'white',
    border: 'none',
    borderRadius: '12px',
    padding: '1.5rem',
    cursor: 'pointer',
    fontWeight: '600',
    fontSize: '1rem',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '0.5rem',
    transition: 'opacity 0.2s, transform 0.2s',
    boxShadow: '0 10px 40px rgba(79,172,254,0.15)',
  },
  actionButton3: {
    background: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
    color: 'white',
    border: 'none',
    borderRadius: '12px',
    padding: '1.5rem',
    cursor: 'pointer',
    fontWeight: '600',
    fontSize: '1rem',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '0.5rem',
    transition: 'opacity 0.2s, transform 0.2s',
    boxShadow: '0 10px 40px rgba(67,233,123,0.15)',
  },
  actionIcon: {
    fontSize: '2rem',
  },
  actionText: {
    fontSize: '1rem',
  },
  badgesCard: {
    background: 'white',
    borderRadius: '16px',
    boxShadow: '0 10px 40px rgba(102,126,234,0.15)',
    padding: '2rem',
  },
  badgesTitle: {
    fontSize: '1.5rem',
    fontWeight: '700',
    color: '#2d3748',
    marginBottom: '1rem',
  },
  badgesGrid: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '1rem',
  },
  badgeItem: {
    background: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
    borderRadius: '20px',
    padding: '0.75rem 1.25rem',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    color: 'white',
    fontWeight: '600',
  },
  badgeEmoji: {
    fontSize: '1.25rem',
  },
  badgeName: {
    fontSize: '0.9rem',
  },
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: '16px',
    padding: '2rem',
    maxWidth: '500px',
    width: '90%',
    boxShadow: '0 10px 40px rgba(102,126,234,0.2)',
    position: 'relative',
  },
  modalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1.5rem',
  },
  modalTitle: {
    fontSize: '1.5rem',
    color: '#2d3748',
    margin: 0,
    fontWeight: '700',
  },
  skipButton: {
    background: 'none',
    border: 'none',
    color: '#4a5568',
    fontSize: '0.9rem',
    cursor: 'pointer',
    padding: '0.25rem 0.5rem',
    fontWeight: '500',
  },
  progressDots: {
    display: 'flex',
    justifyContent: 'center',
    gap: '1rem',
    marginBottom: '2rem',
  },
  dot: {
    width: '12px',
    height: '12px',
    borderRadius: '50%',
    backgroundColor: '#e0e0e0',
    transition: 'all 0.3s ease',
  },
  dotActive: {
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    transform: 'scale(1.3)',
  },
  dotComplete: {
    background: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
  },
  stepContent: {
    textAlign: 'center',
    padding: '1.5rem 0',
  },
  stepIcon: {
    fontSize: '3rem',
    marginBottom: '1rem',
  },
  stepTitle: {
    fontSize: '1.3rem',
    color: '#2d3748',
    marginBottom: '1rem',
    fontWeight: '700',
  },
  stepDescription: {
    color: '#4a5568',
    fontSize: '1rem',
    lineHeight: '1.6',
    marginBottom: '2rem',
  },
  actionButton: {
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    border: 'none',
    padding: '0.75rem 2rem',
    borderRadius: '12px',
    fontSize: '1rem',
    cursor: 'pointer',
    fontWeight: '600',
    transition: 'opacity 0.2s',
  },
  modalFooter: {
    display: 'flex',
    justifyContent: 'space-between',
    marginTop: '2rem',
    paddingTop: '1.5rem',
    borderTop: '1px solid #e2e8f0',
  },
  backButton: {
    backgroundColor: 'transparent',
    color: '#4a5568',
    border: '1px solid #cbd5e0',
    padding: '0.5rem 1.5rem',
    borderRadius: '8px',
    fontSize: '0.9rem',
    cursor: 'pointer',
    fontWeight: '500',
  },
  nextButton: {
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    border: 'none',
    padding: '0.5rem 1.5rem',
    borderRadius: '8px',
    fontSize: '0.9rem',
    cursor: 'pointer',
    fontWeight: '600',
  },
}

export default DashboardPage
