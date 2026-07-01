import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { submitReview } from '../../features/reviews/reviewsSlice'

const ReviewModal = ({ session, revieweeId, revieweeName, onClose, onSuccess }) => {
  const dispatch = useDispatch()
  const [rating, setRating] = useState(0)
  const [hoveredRating, setHoveredRating] = useState(0)
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async () => {
    if (rating === 0) {
      setError('Please select a star rating')
      return
    }

    setSubmitting(true)
    setError('')

    try {
      await dispatch(submitReview({
        sessionId: session._id,
        revieweeId,
        rating,
        comment,
      })).unwrap()

      if (onSuccess) onSuccess()
      onClose()
    } catch (err) {
      setError(err || 'Failed to submit review')
    } finally {
      setSubmitting(false)
    }
  }

  const displayRating = hoveredRating || rating

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        <div style={styles.header}>
          <h2 style={styles.title}>Leave a Review</h2>
          <button onClick={onClose} style={styles.closeButton} aria-label="Close modal">
            ✕
          </button>
        </div>

        <p style={styles.subtitle}>
          How was your session with <strong>{revieweeName}</strong>?
        </p>
        <p style={styles.skillLabel}>Skill: {session.skill}</p>

        {/* Star Rating */}
        <div style={styles.starsSection}>
          <p style={styles.starsLabel}>Rating *</p>
          <div style={styles.stars} role="group" aria-label="Star rating">
            {[1, 2, 3, 4, 5].map(star => (
              <button
                key={star}
                onClick={() => setRating(star)}
                onMouseEnter={() => setHoveredRating(star)}
                onMouseLeave={() => setHoveredRating(0)}
                style={{
                  ...styles.star,
                  color: star <= displayRating ? '#f39c12' : '#ddd',
                  transform: star <= displayRating ? 'scale(1.15)' : 'scale(1)',
                }}
                aria-label={`${star} star${star !== 1 ? 's' : ''}`}
              >
                ★
              </button>
            ))}
          </div>
          {rating > 0 && (
            <p style={styles.ratingText}>
              {rating === 1 && 'Poor'}
              {rating === 2 && 'Fair'}
              {rating === 3 && 'Good'}
              {rating === 4 && 'Very Good'}
              {rating === 5 && 'Excellent'}
            </p>
          )}
        </div>

        {/* Comment */}
        <div style={styles.commentSection}>
          <label htmlFor="review-comment" style={styles.commentLabel}>
            Comment (optional)
          </label>
          <textarea
            id="review-comment"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share your experience..."
            maxLength={500}
            rows={4}
            style={styles.textarea}
          />
          <p style={{
            ...styles.charCount,
            color: comment.length > 450 ? '#e74c3c' : '#999',
          }}>
            {comment.length}/500
          </p>
        </div>

        {error && <p style={styles.error}>{error}</p>}

        <div style={styles.actions}>
          <button
            onClick={handleSubmit}
            disabled={submitting || rating === 0}
            style={{
              ...styles.submitButton,
              opacity: submitting || rating === 0 ? 0.6 : 1,
              cursor: submitting || rating === 0 ? 'not-allowed' : 'pointer',
            }}
          >
            {submitting ? 'Submitting...' : 'Submit Review'}
          </button>
          <button onClick={onClose} style={styles.cancelButton}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}

const styles = {
  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.55)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  modal: {
    backgroundColor: '#fff',
    borderRadius: '10px',
    padding: '2rem',
    width: '90%',
    maxWidth: '480px',
    boxShadow: '0 8px 32px rgba(0,0,0,0.18)',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '0.75rem',
  },
  title: {
    margin: 0,
    fontSize: '1.4rem',
    color: '#222',
  },
  closeButton: {
    background: 'none',
    border: 'none',
    fontSize: '1.2rem',
    cursor: 'pointer',
    color: '#666',
    padding: '0.25rem 0.5rem',
    borderRadius: '4px',
  },
  subtitle: {
    margin: '0 0 0.25rem 0',
    color: '#444',
    fontSize: '1rem',
  },
  skillLabel: {
    margin: '0 0 1.5rem 0',
    color: '#888',
    fontSize: '0.9rem',
  },
  starsSection: {
    marginBottom: '1.5rem',
  },
  starsLabel: {
    margin: '0 0 0.5rem 0',
    fontWeight: '500',
    color: '#333',
    fontSize: '0.95rem',
  },
  stars: {
    display: 'flex',
    gap: '0.25rem',
  },
  star: {
    background: 'none',
    border: 'none',
    fontSize: '2.2rem',
    cursor: 'pointer',
    padding: '0',
    lineHeight: 1,
    transition: 'transform 0.1s ease, color 0.1s ease',
  },
  ratingText: {
    margin: '0.5rem 0 0 0',
    fontSize: '0.9rem',
    color: '#f39c12',
    fontWeight: '500',
  },
  commentSection: {
    marginBottom: '1.25rem',
  },
  commentLabel: {
    display: 'block',
    marginBottom: '0.5rem',
    fontWeight: '500',
    color: '#333',
    fontSize: '0.95rem',
  },
  textarea: {
    width: '100%',
    padding: '0.75rem',
    border: '1px solid #ddd',
    borderRadius: '6px',
    fontSize: '0.95rem',
    resize: 'vertical',
    boxSizing: 'border-box',
    fontFamily: 'inherit',
  },
  charCount: {
    margin: '0.25rem 0 0 0',
    fontSize: '0.8rem',
    textAlign: 'right',
  },
  error: {
    color: '#e74c3c',
    backgroundColor: '#fdf0f0',
    padding: '0.6rem 0.9rem',
    borderRadius: '4px',
    marginBottom: '1rem',
    fontSize: '0.9rem',
  },
  actions: {
    display: 'flex',
    gap: '0.75rem',
    justifyContent: 'flex-end',
  },
  submitButton: {
    padding: '0.75rem 1.75rem',
    backgroundColor: '#3498db',
    color: '#fff',
    border: 'none',
    borderRadius: '6px',
    fontWeight: '600',
    fontSize: '0.95rem',
  },
  cancelButton: {
    padding: '0.75rem 1.25rem',
    backgroundColor: '#f0f0f0',
    color: '#555',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontWeight: '500',
    fontSize: '0.95rem',
  },
}

export default ReviewModal
