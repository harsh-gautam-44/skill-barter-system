import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'

const GamificationWidget = () => {
  const { user } = useAuth()
  const [xpProgress, setXpProgress] = useState(0)

  useEffect(() => {
    if (user) {
      const currentLevelXp = (user.level - 1) * 100
      const xpInCurrentLevel = user.xp - currentLevelXp
      const progress = (xpInCurrentLevel / 100) * 100
      setXpProgress(progress)
    }
  }, [user])

  if (!user) return null

  return (
    <div style={styles.widget}>
      {/* Level Badge */}
      <div style={styles.levelBadge}>
        <span style={styles.levelNumber}>{user.level}</span>
      </div>

      {/* XP Info */}
      <div style={styles.xpInfo}>
        <div style={styles.xpText}>
          <span style={styles.xpLabel}>XP:</span>
          <span style={styles.xpValue}>{user.xp}</span>
        </div>
        
        {/* XP Progress Bar */}
        <div style={styles.progressBar}>
          <div
            style={{
              ...styles.progressFill,
              width: `${xpProgress}%`,
            }}
          />
        </div>
        
        <div style={styles.nextLevel}>
          Next: {user.level * 100} XP
        </div>
      </div>

      {/* Badges */}
      {user.badges && user.badges.length > 0 && (
        <div style={styles.badges}>
          <span style={styles.badgeIcon}>🏆</span>
          <span style={styles.badgeCount}>{user.badges.length}</span>
        </div>
      )}

      {/* Streak */}
      {user.streak > 0 && (
        <div style={styles.streak}>
          <span style={styles.streakIcon}>🔥</span>
          <span style={styles.streakCount}>{user.streak}</span>
        </div>
      )}
    </div>
  )
}

const styles = {
  widget: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    padding: '0.5rem 1rem',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: '8px',
  },
  levelBadge: {
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    backgroundColor: '#f39c12',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    border: '2px solid #fff',
  },
  levelNumber: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: '1.2rem',
  },
  xpInfo: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.25rem',
    minWidth: '120px',
  },
  xpText: {
    display: 'flex',
    gap: '0.5rem',
    alignItems: 'center',
  },
  xpLabel: {
    color: '#aaa',
    fontSize: '0.85rem',
  },
  xpValue: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: '0.9rem',
  },
  progressBar: {
    width: '100%',
    height: '6px',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: '3px',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#2ecc71',
    transition: 'width 0.3s ease',
  },
  nextLevel: {
    color: '#aaa',
    fontSize: '0.75rem',
  },
  badges: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.25rem',
  },
  badgeIcon: {
    fontSize: '1.2rem',
  },
  badgeCount: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: '0.9rem',
  },
  streak: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.25rem',
  },
  streakIcon: {
    fontSize: '1.2rem',
  },
  streakCount: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: '0.9rem',
  },
}

export default GamificationWidget
