import { useState, useEffect } from 'react'
import { apiFetch } from '../../services/api'

const CreditsWidget = () => {
  const [credits, setCredits] = useState(0)
  const [loading, setLoading] = useState(true)
  const [showTooltip, setShowTooltip] = useState(false)

  useEffect(() => {
    const fetchBalance = async () => {
      try {
        const response = await apiFetch('/credits/balance')
        setCredits(response.data.credits)
      } catch (err) {
        console.error('Failed to fetch credits:', err)
      } finally {
        setLoading(false)
      }
    }

    fetchBalance()
  }, [])

  if (loading) {
    return (
      <div style={styles.widget}>
        <span style={styles.icon}>💰</span>
        <span style={styles.amount}>...</span>
      </div>
    )
  }

  const getColor = () => {
    if (credits > 5) return '#2ecc71'
    if (credits >= 1) return '#f39c12'
    return '#e74c3c'
  }

  return (
    <div style={styles.widget}>
      <span style={styles.icon}>💰</span>
      <span style={{ ...styles.amount, color: getColor() }}>{credits}</span>
      <span style={styles.label}>Credits</span>
      <div style={styles.infoContainer}>
        <span
          style={styles.infoIcon}
          onMouseEnter={() => setShowTooltip(true)}
          onMouseLeave={() => setShowTooltip(false)}
        >
          ℹ️
        </span>
        {showTooltip && (
          <div style={styles.tooltip}>
            You start with 5 credits. Spend credits to learn from others. Earn credits by teaching. Sessions cost 1 credit per hour.
          </div>
        )}
      </div>
    </div>
  )
}

const styles = {
  widget: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.5rem 1rem',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: '20px',
    position: 'relative',
  },
  icon: {
    fontSize: '1.2rem',
  },
  amount: {
    fontSize: '1.1rem',
    fontWeight: 'bold',
  },
  label: {
    fontSize: '0.9rem',
    color: '#ddd',
  },
  infoContainer: {
    position: 'relative',
    display: 'inline-flex',
    alignItems: 'center',
    marginLeft: '0.25rem',
  },
  infoIcon: {
    fontSize: '0.9rem',
    cursor: 'help',
    opacity: 0.7,
  },
  tooltip: {
  position: 'absolute',
  top: '100%',        // changed from bottom: '100%'
  left: '50%',
  transform: 'translateX(-50%)',
  marginTop: '0.5rem',   // changed from marginBottom
  backgroundColor: '#2c3e50',
  color: 'white',
  padding: '0.75rem 1rem',
  borderRadius: '8px',
  fontSize: '0.85rem',
  lineHeight: '1.5',
  width: '240px',
  textAlign: 'center',
  boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
  pointerEvents: 'none',
  zIndex: 1000,
  whiteSpace: 'normal',
},
}

export default CreditsWidget