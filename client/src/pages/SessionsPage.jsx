import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import {
  fetchSessions,
  bookSession,
  acceptSession,
  rejectSession,
  completeSession,
  cancelSession,
  addNotes,
  uploadNoteFiles,
  raiseDispute,
  updateMeetingLink,
} from '../features/sessions/sessionsSlice'
import { fetchMatches } from '../features/matches/matchesSlice'
import { useAuth } from '../context/AuthContext'
import { useSocket } from '../context/SocketContext'
import { apiFetch } from '../services/api'
import { extractSkillNames, getSkillKey, isSkillVerified } from '../utils/skills'
import ReviewModal from '../components/feed/ReviewModal'

const actionModalConfig = {
  reject: {
    title: 'Reject Session',
    label: 'Reason for rejection',
    placeholder: 'Add an optional reason...',
    submitLabel: 'Reject Session',
    successMessage: 'Session rejected',
    errorLabel: 'reject session',
    requireReason: false,
  },
  cancel: {
    title: 'Cancel Session',
    label: 'Reason for cancellation',
    placeholder: 'Explain why this session needs to be cancelled...',
    submitLabel: 'Cancel Session',
    successMessage: 'Session cancelled',
    errorLabel: 'cancel session',
    requireReason: true,
  },
  dispute: {
    title: 'Raise Dispute',
    label: 'Reason for dispute',
    placeholder: 'Describe the issue with this session...',
    submitLabel: 'Submit Dispute',
    successMessage: 'Dispute raised',
    errorLabel: 'raise dispute',
    requireReason: true,
  },
}

const SessionsPage = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const socket = useSocket()
  const { user } = useAuth()
  const { items: sessions, status, error } = useSelector((state) => state.sessions)
  const { items: matches } = useSelector((state) => state.matches)

  const [filter, setFilter] = useState('all')
  const [showBookModal, setShowBookModal] = useState(false)
  const [showNotesModal, setShowNotesModal] = useState(false)
  const [showReviewModal, setShowReviewModal] = useState(false)
  const [selectedSession, setSelectedSession] = useState(null)
  const [actionModal, setActionModal] = useState(null)
  const [actionReason, setActionReason] = useState('')
  const [actionError, setActionError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  // Book session form - improved UX
  const [selectedMatch, setSelectedMatch] = useState(null)
  const [userRole, setUserRole] = useState('learner') // 'teacher' or 'learner'
  const [teacherSkills, setTeacherSkills] = useState([])
  const [loadingSkills, setLoadingSkills] = useState(false)
  const [skill, setSkill] = useState('')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [duration, setDuration] = useState(60)
  const [timezone, setTimezone] = useState('Asia/Kolkata') // IST as default

  // Notes form
  const [notesContent, setNotesContent] = useState('')
  const [notesFiles, setNotesFiles] = useState([])

  // Meeting link modal
  const [meetingLinkModal, setMeetingLinkModal] = useState(null) // stores session ID
  const [meetingLinkInput, setMeetingLinkInput] = useState('')
  const [meetingLinkError, setMeetingLinkError] = useState('')

  // Store sessions that have been rated (to show submitted rating)
  const [ratedSessions, setRatedSessions] = useState(new Set())

  // Fetch sessions and accepted matches
  useEffect(() => {
    dispatch(fetchSessions())
    dispatch(fetchMatches())
  }, [dispatch])

  // Listen for socket events
  useEffect(() => {
    if (!socket) return

    socket.on('session_request', ({ session }) => {
      // Refresh sessions when a new request is received
      dispatch(fetchSessions())
      setSuccessMessage('New session request received!')
      setTimeout(() => setSuccessMessage(''), 5000)
    })

    socket.on('session_accepted', ({ session }) => {
      // Refresh sessions when a session is accepted
      dispatch(fetchSessions())
      setSuccessMessage('Session accepted!')
      setTimeout(() => setSuccessMessage(''), 5000)
    })

    socket.on('session_rejected', ({ session, reason }) => {
      // Refresh sessions when a session is rejected
      dispatch(fetchSessions())
      setSuccessMessage(`Session rejected: ${reason}`)
      setTimeout(() => setSuccessMessage(''), 5000)
    })

    return () => {
      socket.off('session_request')
      socket.off('session_accepted')
      socket.off('session_rejected')
    }
  }, [socket, dispatch])

  // Get accepted matches only
  const acceptedMatches = matches.filter(m => m.status === 'accepted')

  // Get other user from match
  const getOtherUser = (match) => {
    if (!match || !user) return null
    return match.requester._id === user._id ? match.receiver : match.requester
  }

  // Get teacher based on user role selection
  const getTeacher = () => {
    if (!selectedMatch || !user) return null

    if (userRole === 'teacher') {
      return user
    }

    return getOtherUser(selectedMatch)
  }

  // Get learner based on user role selection
  const getLearner = () => {
    if (!selectedMatch || !user) return null
    
    if (userRole === 'learner') {
      // Current user is the learner
      return user
    } else {
      // Current user is the teacher, other user is the learner
      return getOtherUser(selectedMatch)
    }
  }

  // Fetch teacher's skills when teacher changes
  useEffect(() => {
    const fetchTeacherSkills = async () => {
      if (!selectedMatch || !user) {
        setTeacherSkills([])
        return
      }

      const teacherId = userRole === 'teacher' ? user._id : getOtherUser(selectedMatch)?._id

      if (!teacherId) {
        setTeacherSkills([])
        return
      }

      setLoadingSkills(true)
      
      try {
        const response = await apiFetch(`/users/${teacherId}`)
        setTeacherSkills(response.data?.skillsOffered || [])
      } catch {
        setTeacherSkills([])
      } finally {
        setLoadingSkills(false)
      }
    }

    if (selectedMatch) {
      fetchTeacherSkills()
      setSkill('') // Reset skill when teacher changes
    }
  }, [selectedMatch, userRole, user])

  // Handle match selection
  const handleMatchSelect = (e) => {
    const matchId = e.target.value
    const match = acceptedMatches.find(m => m._id === matchId)
    setSelectedMatch(match)
    setUserRole('learner') // Default to learner role
    setSkill('') // Reset skill when match changes
  }

  // Handle role change
  const handleRoleChange = (role) => {
    setUserRole(role)
    setSkill('') // Reset skill when role changes
  }

  const handleBookSession = async () => {
    if (!canBookSession) {
      alert('Please select a match, verified skill, date, and time')
      return
    }

    const teacher = getTeacher()
    if (!teacher) {
      alert('Could not determine teacher')
      return
    }

    // Create ISO string from date and time inputs
    // date input gives: "2024-01-20"
    // time input gives: "14:00"
    // Combine them properly for the selected timezone
    const dateTimeString = `${date}T${time}:00`
    const scheduledAt = new Date(dateTimeString)

    const bookingData = {
      matchId: selectedMatch._id,
      teacherId: teacher._id,
      skill,
      scheduledAt: scheduledAt.toISOString(),
      durationMinutes: duration,
      timezone,
      creditsCost: Math.ceil(duration / 60),
    }

    try {
      await dispatch(bookSession(bookingData)).unwrap()

      // On success: close modal, refresh sessions, show success message
      setShowBookModal(false)
      resetBookForm()
      dispatch(fetchSessions())
      setSuccessMessage('Session booked successfully!')
      setTimeout(() => setSuccessMessage(''), 5000)
    } catch (err) {
      alert(`Failed to book session: ${err}`)
    }
  }

  const resetBookForm = () => {
    setSelectedMatch(null)
    setUserRole('learner')
    setTeacherSkills([])
    setSkill('')
    setDate('')
    setTime('')
    setDuration(60)
  }

  const handleComplete = async (sessionId) => {
    if (window.confirm('Mark this session as completed?')) {
      try {
        await dispatch(completeSession({ sessionId, notesConsent: true })).unwrap()
        setSuccessMessage('Session completed successfully!')
        setTimeout(() => setSuccessMessage(''), 5000)
      } catch (err) {
        alert(`Failed to complete session: ${err}`)
      }
    }
  }

  const handleAccept = async (sessionId) => {
    if (window.confirm('Accept this session request?')) {
      try {
        await dispatch(acceptSession(sessionId)).unwrap()
        setSuccessMessage('Session accepted successfully!')
        setTimeout(() => setSuccessMessage(''), 5000)
      } catch (err) {
        alert(`Failed to accept session: ${err}`)
      }
    }
  }

  const openActionModal = (type, session) => {
    setActionModal({ type, session })
    setActionReason('')
    setActionError('')
  }

  const closeActionModal = () => {
    setActionModal(null)
    setActionReason('')
    setActionError('')
  }

  const handleReject = (session) => {
    openActionModal('reject', session)
  }

  const handleRateSession = (session) => {
    setSelectedSession(session)
    setShowReviewModal(true)
  }

  const handleReviewSuccess = () => {
    // Mark this session as rated
    setRatedSessions(prev => new Set([...prev, selectedSession._id]))
    
    // Refresh sessions to get updated data
    dispatch(fetchSessions())
    
    setSuccessMessage('Review submitted successfully!')
    setTimeout(() => setSuccessMessage(''), 5000)
  }

  const handleCancel = (session) => {
    openActionModal('cancel', session)
  }

  const handleAddNotes = () => {
    if (!notesContent.trim()) {
      alert('Please enter note content')
      return
    }

    dispatch(addNotes({
      sessionId: selectedSession._id,
      content: notesContent,
      resources: [],
    }))

    setShowNotesModal(false)
    setNotesContent('')
    setSelectedSession(null)
  }

  const handleRaiseDispute = (session) => {
    openActionModal('dispute', session)
  }

  const handleActionModalSubmit = async () => {
    if (!actionModal) return

    const config = actionModalConfig[actionModal.type]
    const reason = actionReason.trim()

    if (config.requireReason && !reason) {
      setActionError(`${config.label} is required`)
      return
    }

    try {
      if (actionModal.type === 'reject') {
        await dispatch(rejectSession({
          sessionId: actionModal.session._id,
          reason,
        })).unwrap()
      } else if (actionModal.type === 'cancel') {
        await dispatch(cancelSession({
          sessionId: actionModal.session._id,
          reason,
        })).unwrap()
      } else if (actionModal.type === 'dispute') {
        await dispatch(raiseDispute({
          sessionId: actionModal.session._id,
          reason,
        })).unwrap()
      }

      closeActionModal()
      setSuccessMessage(config.successMessage)
      setTimeout(() => setSuccessMessage(''), 5000)
    } catch (err) {
      setActionError(`Failed to ${config.errorLabel}: ${err}`)
    }
  }

  const openNotesModal = (session) => {
    setSelectedSession(session)
    setShowNotesModal(true)
  }

  const openMeetingLinkModal = (session) => {
    setMeetingLinkModal(session._id)
    setMeetingLinkInput(session.meetingLink || '')
    setMeetingLinkError('')
  }

  const closeMeetingLinkModal = () => {
    setMeetingLinkModal(null)
    setMeetingLinkInput('')
    setMeetingLinkError('')
  }

  const handleSaveMeetingLink = async () => {
    if (!meetingLinkInput.trim()) {
      setMeetingLinkError('Please enter a meeting link')
      return
    }

    if (!meetingLinkInput.startsWith('http://') && !meetingLinkInput.startsWith('https://')) {
      setMeetingLinkError('Meeting link must start with http:// or https://')
      return
    }

    try {
      await dispatch(updateMeetingLink({
        sessionId: meetingLinkModal,
        meetingLink: meetingLinkInput,
      })).unwrap()

      closeMeetingLinkModal()
      setSuccessMessage('Meeting link saved successfully')
      setTimeout(() => setSuccessMessage(''), 5000)
    } catch (err) {
      setMeetingLinkError(err.message || 'Failed to save meeting link')
    }
  }

  const filteredSessions = sessions.filter(session => {
    if (filter === 'all') return true
    if (filter === 'pending') return session.status === 'pending'
    if (filter === 'upcoming') {
      return session.status === 'scheduled' && new Date(session.scheduledAt) > new Date()
    }
    if (filter === 'past') {
      return session.status === 'completed' || (session.status === 'scheduled' && new Date(session.scheduledAt) <= new Date())
    }
    return session.status === filter
  })

  const availableTeacherSkills = teacherSkills.filter(isSkillVerified)
  const availableTeacherSkillNames = extractSkillNames(availableTeacherSkills)
  const hasVerifiedSkillSelection = availableTeacherSkillNames.some(
    skillName => skillName.toLowerCase() === skill.toLowerCase()
  )
  const canBookSession = Boolean(selectedMatch && hasVerifiedSkillSelection && date && time)

  const isTeacher = (session) => {
    return session.teacher._id === user?._id
  }

  const getDisputeRaisedByName = (dispute) => {
    if (!dispute?.raisedBy) return 'Unknown'

    if (typeof dispute.raisedBy === 'object') {
      return dispute.raisedBy.name || 'Unknown'
    }

    return dispute.raisedBy === user?._id ? 'You' : 'Unknown'
  }

  const formatDisputeStatus = (statusValue) => {
    return (statusValue || 'open').replace(/_/g, ' ')
  }

  const formatDateTime = (dateString) => {
    const date = new Date(dateString)
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  if (status === 'loading') {
    return (
      <div style={styles.container}>
        <h1 style={styles.title}>Sessions</h1>
        <p>Loading sessions...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div style={styles.container}>
        <h1 style={styles.title}>Sessions</h1>
        <div style={styles.error}>{error}</div>
      </div>
    )
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h1 style={styles.title}>Sessions</h1>
        <button onClick={() => setShowBookModal(true)} style={styles.bookButton}>
          Book New Session
        </button>
      </div>

      {/* Success Message */}
      {successMessage && (
        <div style={styles.successMessage}>
          {successMessage}
        </div>
      )}

      {/* Filter Tabs */}
      <div style={styles.filters}>
        <button
          onClick={() => setFilter('all')}
          style={filter === 'all' ? styles.filterActive : styles.filterButton}
        >
          All ({sessions.length})
        </button>
        <button
          onClick={() => setFilter('pending')}
          style={filter === 'pending' ? styles.filterActive : styles.filterButton}
        >
          Pending
        </button>
        <button
          onClick={() => setFilter('upcoming')}
          style={filter === 'upcoming' ? styles.filterActive : styles.filterButton}
        >
          Upcoming
        </button>
        <button
          onClick={() => setFilter('past')}
          style={filter === 'past' ? styles.filterActive : styles.filterButton}
        >
          Past
        </button>
        <button
          onClick={() => setFilter('cancelled')}
          style={filter === 'cancelled' ? styles.filterActive : styles.filterButton}
        >
          Cancelled
        </button>
      </div>

      {/* Sessions List */}
      {filteredSessions.length === 0 ? (
        <div style={styles.empty}>
          <p>No sessions match this view yet. Book a verified skill session from an accepted match to get started.</p>
        </div>
      ) : (
        <div style={styles.sessionsList}>
          {filteredSessions.map(session => {
            const teacher = isTeacher(session)
            const otherUser = teacher ? session.learner : session.teacher

            return (
              <div
                key={session._id}
                style={{
                  ...styles.sessionCard,
                  borderLeft: `6px solid ${styles.statusBorderColors[session.status] || styles.statusBorderColors.pending}`,
                }}
              >
                {/* User Info */}
                <div style={styles.userSection}>
                  <div 
                    style={{...styles.avatar, cursor: 'pointer'}}
                    onClick={() => navigate(`/profile/${otherUser._id}`)}
                  >
                    {otherUser.profilePicture ? (
                      <img
                        src={`http://localhost:5000/uploads/avatars/${otherUser.profilePicture}`}
                        alt={otherUser.name}
                        style={styles.avatarImg}
                      />
                    ) : (
                      <div style={styles.avatarPlaceholder}>
                        {otherUser.name.charAt(0)}
                      </div>
                    )}
                  </div>
                  <div style={styles.userInfo}>
                    <h3 
                      style={{...styles.userName, cursor: 'pointer'}}
                      onClick={() => navigate(`/profile/${otherUser._id}`)}
                    >
                      {otherUser.name}
                    </h3>
                    <p style={styles.userRole}>
                      {teacher ? 'Learning from you' : 'Teaching you'}
                    </p>
                  </div>
                </div>

                {/* Session Details */}
                <div style={styles.details}>
                  <div style={styles.detailRow}>
                    <span style={styles.detailLabel}>Skill:</span>
                    <span style={styles.detailValue}>{session.skill}</span>
                  </div>
                  <div style={styles.detailRow}>
                    <span style={styles.detailLabel}>Date & Time:</span>
                    <span style={styles.detailValue}>
                      {formatDateTime(session.scheduledAt)}
                    </span>
                  </div>
                  <div style={styles.detailRow}>
                    <span style={styles.detailLabel}>Duration:</span>
                    <span style={styles.detailValue}>{session.durationMinutes} minutes</span>
                  </div>
                  <div style={styles.detailRow}>
                    <span style={styles.detailLabel}>Timezone:</span>
                    <span style={styles.detailValue}>{session.timezone}</span>
                  </div>
                  <div style={styles.detailRow}>
                    <span style={styles.detailLabel}>Credits:</span>
                    <span style={styles.detailValue}>{session.creditsCost} 💰</span>
                  </div>
                </div>

                {/* Status Badge */}
                <div style={styles.statusSection}>
                  <span style={{
                    ...styles.statusBadge,
                    background: styles.statusGradients[session.status] || styles.statusGradients.pending,
                  }}>
                    {session.status.toUpperCase()}
                  </span>
                </div>

                {session.status === 'disputed' && (
                  <div style={styles.disputeSection}>
                    <h4 style={styles.disputeTitle}>Dispute</h4>
                    <div style={styles.disputeRow}>
                      <span style={styles.disputeLabel}>Raised by:</span>
                      <span style={styles.disputeValue}>{getDisputeRaisedByName(session.dispute)}</span>
                    </div>
                    <div style={styles.disputeRow}>
                      <span style={styles.disputeLabel}>Reason:</span>
                      <span style={styles.disputeValue}>{session.dispute?.reason || 'No reason provided'}</span>
                    </div>
                    <div style={styles.disputeRow}>
                      <span style={styles.disputeLabel}>Status:</span>
                      <span style={styles.disputeValue}>{formatDisputeStatus(session.dispute?.status)}</span>
                    </div>
                  </div>
                )}

                {/* Notes Section */}
                {session.notes && session.notes.length > 0 && (
                  <div style={styles.notesSection}>
                    <h4 style={styles.notesTitle}>Session Notes:</h4>
                    {session.notes.map((note, index) => (
                      <div key={index} style={styles.note}>
                        <p style={styles.noteContent}>{note.content}</p>
                        {note.resources && note.resources.length > 0 && (
                          <div style={styles.resources}>
                            {note.resources.map((resource, idx) => (
                              <a
                                key={idx}
                                href={resource.url || `http://localhost:5000/uploads/session-notes/${resource.fileUrl}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={styles.resourceLink}
                              >
                                📎 {resource.title}
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Actions */}
                <div style={styles.actions}>
                  {/* Pending status - Teacher can accept/reject */}
                  {session.status === 'pending' && teacher && (
                    <>
                      <button
                        onClick={() => handleAccept(session._id)}
                        style={styles.acceptButton}
                      >
                        Accept
                      </button>
                      <button
                        onClick={() => handleReject(session)}
                        style={styles.rejectButton}
                      >
                        Reject
                      </button>
                    </>
                  )}

                  {/* Scheduled status - Teacher can mark complete */}
                  {session.status === 'scheduled' && teacher && new Date(session.scheduledAt) <= new Date() && (
                    <button
                      onClick={() => handleComplete(session._id)}
                      style={styles.completeButton}
                    >
                      Mark Complete
                    </button>
                  )}

                  {/* Completed status - Learner can rate teacher if not already rated */}
                  {session.status === 'completed' && !teacher && !ratedSessions.has(session._id) && (
                    <button
                      onClick={() => handleRateSession(session)}
                      style={styles.rateButton}
                    >
                      Rate Teacher
                    </button>
                  )}

                  {/* Show submitted rating indicator */}
                  {session.status === 'completed' && !teacher && ratedSessions.has(session._id) && (
                    <div style={styles.ratedIndicator}>
                      ✓ Review Submitted
                    </div>
                  )}

                  {/* Scheduled status - Can cancel before session time */}
                  {session.status === 'scheduled' && new Date(session.scheduledAt) > new Date() && (
                    <button
                      onClick={() => handleCancel(session)}
                      style={styles.cancelButton}
                    >
                      Cancel
                    </button>
                  )}

                  {/* Scheduled status - Teacher can add/edit meeting link */}
                  {session.status === 'scheduled' && teacher && !session.meetingLink && (
                    <button
                      onClick={() => openMeetingLinkModal(session)}
                      style={styles.meetingLinkButton}
                    >
                      Add Meeting Link
                    </button>
                  )}

                  {session.status === 'scheduled' && teacher && session.meetingLink && (
                    <button
                      onClick={() => openMeetingLinkModal(session)}
                      style={styles.meetingLinkButton}
                    >
                      Edit Meeting Link
                    </button>
                  )}

                  {/* Scheduled status - Join meeting button if link exists */}
                  {session.status === 'scheduled' && session.meetingLink && (
                    <button
                      onClick={() => window.open(session.meetingLink, '_blank')}
                      style={styles.joinMeetingButton}
                    >
                      Join Meeting
                    </button>
                  )}

                  {/* Completed status - Can add notes */}
                  {session.status === 'completed' && session.notesConsent && (
                    <button
                      onClick={() => openNotesModal(session)}
                      style={styles.notesButton}
                    >
                      Add Notes
                    </button>
                  )}

                  {/* Can raise dispute */}
                  {(session.status === 'completed' || session.status === 'scheduled') && (
                    <button
                      onClick={() => handleRaiseDispute(session)}
                      style={styles.disputeButton}
                    >
                      Raise Dispute
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Book Session Modal */}
      {showBookModal && (
        <div style={styles.modal}>
          <div style={styles.modalContent}>
            <h2 style={styles.modalTitle}>Book New Session</h2>
            
            {acceptedMatches.length === 0 ? (
              <div style={styles.noMatches}>
                <p>You don't have any accepted matches yet.</p>
                <p>Go to the Matches page to find and connect with other users first.</p>
              </div>
            ) : (
              <div style={styles.form}>
                {/* Select Match */}
                <div style={styles.formGroup}>
                  <label style={styles.label}>Select Match</label>
                  <select
                    value={selectedMatch?._id || ''}
                    onChange={handleMatchSelect}
                    style={styles.input}
                  >
                    <option value="">-- Choose a match --</option>
                    {acceptedMatches.map(match => {
                      const otherUser = getOtherUser(match)
                      return (
                        <option key={match._id} value={match._id}>
                          {otherUser?.name || 'Unknown User'}
                        </option>
                      )
                    })}
                  </select>
                </div>

                {/* Role Selection */}
                {selectedMatch && (
                  <div style={styles.formGroup}>
                    <label style={styles.label}>Your Role</label>
                    <div style={styles.roleToggle}>
                      <button
                        type="button"
                        onClick={() => handleRoleChange('learner')}
                        style={{
                          ...styles.roleButton,
                          ...(userRole === 'learner' ? styles.roleButtonActive : {})
                        }}
                      >
                        I am the Learner
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRoleChange('teacher')}
                        style={{
                          ...styles.roleButton,
                          ...(userRole === 'teacher' ? styles.roleButtonActive : {})
                        }}
                      >
                        I am the Teacher
                      </button>
                    </div>
                  </div>
                )}

                {/* Show match details when selected */}
                {selectedMatch && (
                  <div style={styles.matchDetails}>
                    <div style={styles.matchDetailRow}>
                      <span style={styles.matchDetailLabel}>Teacher:</span>
                      <span style={styles.matchDetailValue}>{getTeacher()?.name}</span>
                    </div>
                    <div style={styles.matchDetailRow}>
                      <span style={styles.matchDetailLabel}>Learner:</span>
                      <span style={styles.matchDetailValue}>{getLearner()?.name}</span>
                    </div>
                  </div>
                )}

                {/* Select Skill */}
                {selectedMatch && (
                  <div style={styles.formGroup}>
                    <label style={styles.label}>Skill to Learn</label>
                    {loadingSkills ? (
                      <p style={styles.helperText}>Loading skills...</p>
                    ) : (
                      <>
                        <select
                          value={skill}
                          onChange={(e) => setSkill(e.target.value)}
                          style={styles.input}
                          disabled={availableTeacherSkillNames.length === 0}
                        >
                          <option value="">-- Choose a skill --</option>
                          {availableTeacherSkillNames.map((skillName, index) => (
                            <option key={getSkillKey(availableTeacherSkills[index], index)} value={skillName}>
                              {skillName}
                            </option>
                          ))}
                        </select>
                        {availableTeacherSkillNames.length === 0 && (
                          <p style={{...styles.helperText, color: '#e74c3c'}}>
                            {getTeacher()?.name || 'Teacher'} has no verified teaching skills yet.
                            They need to verify a skill before sessions can be booked.
                          </p>
                        )}
                      </>
                    )}
                  </div>
                )}
                {/* Date and Time */}
                <div style={styles.formGroup}>
                  <label style={styles.label}>Date</label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    style={styles.input}
                    min={new Date().toISOString().split('T')[0]}
                  />
                </div>

                <div style={styles.formGroup}>
                  <label style={styles.label}>Time</label>
                  <input
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    style={styles.input}
                  />
                </div>

                {/* Duration */}
                <div style={styles.formGroup}>
                  <label style={styles.label}>Duration</label>
                  <select
                    value={duration}
                    onChange={(e) => setDuration(parseInt(e.target.value))}
                    style={styles.input}
                  >
                    <option value={30}>30 minutes (0.5 credits)</option>
                    <option value={60}>1 hour (1 credit)</option>
                    <option value={90}>1.5 hours (1.5 credits)</option>
                    <option value={120}>2 hours (2 credits)</option>
                  </select>
                </div>

                {/* Timezone */}
                <div style={styles.formGroup}>
                  <label style={styles.label}>Timezone</label>
                  <select
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                    style={styles.input}
                  >
                    <option value="Asia/Kolkata">India Standard Time (IST, UTC+5:30)</option>
                    <option value="America/New_York">Eastern Time (ET)</option>
                    <option value="America/Chicago">Central Time (CT)</option>
                    <option value="America/Denver">Mountain Time (MT)</option>
                    <option value="America/Los_Angeles">Pacific Time (PT)</option>
                    <option value="UTC">UTC</option>
                  </select>
                </div>
              </div>
            )}

            <div style={styles.modalActions}>
              {acceptedMatches.length > 0 && (
                <button
                  onClick={handleBookSession}
                  disabled={!canBookSession}
                  style={{
                    ...styles.submitButton,
                    ...(!canBookSession ? styles.submitButtonDisabled : {}),
                  }}
                >
                  Book Session
                </button>
              )}
              <button onClick={() => {
                setShowBookModal(false)
                resetBookForm()
              }} style={styles.cancelModalButton}>
                {acceptedMatches.length === 0 ? 'Close' : 'Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Notes Modal */}
      {showNotesModal && selectedSession && (
        <div style={styles.modal}>
          <div style={styles.modalContent}>
            <h2 style={styles.modalTitle}>Add Session Notes</h2>
            <textarea
              placeholder="Enter your notes here..."
              value={notesContent}
              onChange={(e) => setNotesContent(e.target.value)}
              style={styles.textarea}
              rows={6}
            />
            <div style={styles.modalActions}>
              <button onClick={handleAddNotes} style={styles.submitButton}>
                Save Notes
              </button>
              <button
                onClick={() => {
                  setShowNotesModal(false)
                  setNotesContent('')
                  setSelectedSession(null)
                }}
                style={styles.cancelModalButton}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Meeting Link Modal */}
      {meetingLinkModal && (
        <div style={styles.modal}>
          <div style={styles.modalContentSmall}>
            <h2 style={styles.modalTitle}>Add Meeting Link</h2>
            <div style={styles.formGroup}>
              <label style={styles.label}>Meeting URL</label>
              <input
                type="text"
                placeholder="https://meet.google.com/abc-defg-hij or https://zoom.us/j/123456789"
                value={meetingLinkInput}
                onChange={(e) => {
                  setMeetingLinkInput(e.target.value)
                  setMeetingLinkError('')
                }}
                style={styles.input}
              />
              {meetingLinkError && (
                <div style={styles.modalError}>{meetingLinkError}</div>
              )}
            </div>
            <div style={styles.modalActions}>
              <button onClick={handleSaveMeetingLink} style={styles.submitButton}>
                Save
              </button>
              <button onClick={closeMeetingLinkModal} style={styles.cancelModalButton}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {actionModal && (() => {
        const config = actionModalConfig[actionModal.type]
        const isSubmitDisabled = config.requireReason && !actionReason.trim()

        return (
          <div style={styles.modal}>
            <div style={styles.modalContentSmall}>
              <h2 style={styles.modalTitle}>{config.title}</h2>
              <label style={styles.label}>
                {config.label}{config.requireReason ? ' *' : ''}
              </label>
              <textarea
                placeholder={config.placeholder}
                value={actionReason}
                onChange={(e) => {
                  setActionReason(e.target.value)
                  setActionError('')
                }}
                style={styles.textarea}
                rows={4}
              />
              {actionError && <div style={styles.modalError}>{actionError}</div>}
              <div style={styles.modalActions}>
                <button
                  onClick={handleActionModalSubmit}
                  disabled={isSubmitDisabled}
                  style={{
                    ...styles.submitButton,
                    ...(isSubmitDisabled ? styles.submitButtonDisabled : {}),
                  }}
                >
                  {config.submitLabel}
                </button>
                <button onClick={closeActionModal} style={styles.cancelModalButton}>
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )
      })()}

      {/* Rating/Review Modal */}
      {showReviewModal && selectedSession && (
        <ReviewModal
          session={selectedSession}
          revieweeId={selectedSession.teacher._id}
          revieweeName={selectedSession.teacher.name}
          onClose={() => {
            setShowReviewModal(false)
            setSelectedSession(null)
          }}
          onSuccess={handleReviewSuccess}
        />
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
    pending: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
    scheduled: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
    completed: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
    disputed: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
    cancelled: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
  },
  statusBorderColors: {
    pending: '#fa709a',
    scheduled: '#4facfe',
    completed: '#43e97b',
    disputed: '#fa709a',
    cancelled: '#f5576c',
  },
  container: {
    minHeight: '100vh',
    padding: '2rem',
    maxWidth: '1200px',
    margin: '0 auto',
    background: '#f8f9ff',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '2rem',
  },
  title: {
    margin: 0,
    color: '#24304f',
    fontSize: '2.25rem',
    fontWeight: 800,
  },
  bookButton: {
    padding: '0.75rem 1.5rem',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    border: 'none',
    borderRadius: '12px',
    cursor: 'pointer',
    fontWeight: 600,
    boxShadow: '0 10px 24px rgba(102,126,234,0.25)',
    transition: 'opacity 0.2s ease, transform 0.2s ease',
  },
  error: {
    backgroundColor: 'white',
    color: '#d53f62',
    padding: '1rem',
    borderRadius: '16px',
    boxShadow: '0 10px 40px rgba(102,126,234,0.15)',
    borderLeft: '5px solid #f5576c',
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
  sessionsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.5rem',
  },
  sessionCard: {
    backgroundColor: 'white',
    padding: '24px',
    borderRadius: '16px',
    boxShadow: '0 10px 40px rgba(102,126,234,0.15)',
    transition: 'transform 0.2s ease, box-shadow 0.2s ease',
  },
  userSection: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    marginBottom: '1rem',
    paddingBottom: '1rem',
    borderBottom: '1px solid #edf0ff',
  },
  avatar: {
    flexShrink: 0,
  },
  avatarImg: {
    width: '50px',
    height: '50px',
    borderRadius: '50%',
    objectFit: 'cover',
  },
  avatarPlaceholder: {
    width: '50px',
    height: '50px',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '1.25rem',
    fontWeight: 'bold',
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    margin: 0,
    marginBottom: '0.25rem',
    color: '#24304f',
  },
  userRole: {
    margin: 0,
    color: '#6b728c',
    fontSize: '0.9rem',
  },
  details: {
    marginBottom: '1rem',
  },
  detailRow: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '0.5rem 0',
    borderBottom: '1px solid #edf0ff',
  },
  detailLabel: {
    fontWeight: '500',
    color: '#6b728c',
  },
  detailValue: {
    color: '#24304f',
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
  },
  disputeSection: {
    marginTop: '1rem',
    marginBottom: '1rem',
    padding: '1rem',
    backgroundColor: '#fff8fb',
    border: '1px solid rgba(250,112,154,0.25)',
    borderRadius: '16px',
  },
  disputeTitle: {
    margin: '0 0 0.75rem 0',
    color: '#c0392b',
    fontSize: '1rem',
  },
  disputeRow: {
    display: 'flex',
    gap: '0.75rem',
    padding: '0.25rem 0',
  },
  disputeLabel: {
    minWidth: '80px',
    color: '#7f1d1d',
    fontWeight: '600',
    fontSize: '0.9rem',
  },
  disputeValue: {
    color: '#24304f',
    fontSize: '0.9rem',
    textTransform: 'capitalize',
  },
  notesSection: {
    marginTop: '1rem',
    padding: '1rem',
    backgroundColor: '#f8f9ff',
    borderRadius: '16px',
  },
  notesTitle: {
    margin: '0 0 0.5rem 0',
    fontSize: '1rem',
    color: '#24304f',
  },
  note: {
    marginBottom: '0.5rem',
  },
  noteContent: {
    margin: '0 0 0.5rem 0',
    color: '#5f6685',
  },
  resources: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.25rem',
  },
  resourceLink: {
    color: '#4facfe',
    textDecoration: 'none',
    fontSize: '0.9rem',
  },
  actions: {
    display: 'flex',
    gap: '1rem',
    marginTop: '1rem',
    flexWrap: 'wrap',
  },
  completeButton: {
    padding: '0.75rem 1.5rem',
    background: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
    color: 'white',
    border: 'none',
    borderRadius: '12px',
    cursor: 'pointer',
    fontWeight: 600,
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
  rateButton: {
    padding: '0.75rem 1.5rem',
    background: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
    color: 'white',
    border: 'none',
    borderRadius: '12px',
    cursor: 'pointer',
    fontWeight: 600,
  },
  ratedIndicator: {
    padding: '0.75rem 1.5rem',
    background: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
    color: 'white',
    borderRadius: '12px',
    fontWeight: 600,
    textAlign: 'center',
  },
  cancelButton: {
    padding: '0.75rem 1.5rem',
    background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
    color: 'white',
    border: 'none',
    borderRadius: '12px',
    cursor: 'pointer',
    fontWeight: 600,
  },
  notesButton: {
    padding: '0.75rem 1.5rem',
    background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
    color: 'white',
    border: 'none',
    borderRadius: '12px',
    cursor: 'pointer',
    fontWeight: 600,
  },
  disputeButton: {
    padding: '0.75rem 1.5rem',
    background: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
    color: 'white',
    border: 'none',
    borderRadius: '12px',
    cursor: 'pointer',
    fontWeight: 600,
  },
  meetingLinkButton: {
    padding: '0.75rem 1.5rem',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    border: 'none',
    borderRadius: '12px',
    cursor: 'pointer',
    fontWeight: 600,
  },
  joinMeetingButton: {
    padding: '0.75rem 1.5rem',
    background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
    color: 'white',
    border: 'none',
    borderRadius: '12px',
    cursor: 'pointer',
    fontWeight: 600,
  },
  modal: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(36,48,79,0.46)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  modalContent: {
    backgroundColor: 'white',
    padding: '24px',
    borderRadius: '16px',
    maxWidth: '500px',
    width: '90%',
    maxHeight: '90vh',
    overflowY: 'auto',
    boxShadow: '0 10px 40px rgba(102,126,234,0.15)',
  },
  modalContentSmall: {
    backgroundColor: 'white',
    padding: '24px',
    borderRadius: '16px',
    maxWidth: '420px',
    width: '90%',
    maxHeight: '90vh',
    overflowY: 'auto',
    boxShadow: '0 10px 40px rgba(102,126,234,0.15)',
  },
  modalTitle: {
    marginTop: 0,
    marginBottom: '1.5rem',
    color: '#24304f',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
    marginBottom: '1.5rem',
  },
  formGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  label: {
    fontSize: '0.9rem',
    fontWeight: '600',
    color: '#5f6685',
  },
  helperText: {
    fontSize: '0.85rem',
    color: '#7a819d',
    margin: '0.25rem 0 0 0',
    fontStyle: 'italic',
  },
  matchDetails: {
    backgroundColor: '#f8f9ff',
    padding: '1rem',
    borderRadius: '16px',
    marginBottom: '0.5rem',
  },
  matchDetailRow: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '0.25rem 0',
  },
  matchDetailLabel: {
    fontWeight: '600',
    color: '#6b728c',
    fontSize: '0.9rem',
  },
  matchDetailValue: {
    color: '#24304f',
    fontSize: '0.9rem',
  },
  noMatches: {
    textAlign: 'center',
    padding: '2rem 1rem',
    color: '#6b728c',
    backgroundColor: '#f8f9ff',
    borderRadius: '16px',
    marginBottom: '1.5rem',
  },
  roleToggle: {
    display: 'flex',
    gap: '0.5rem',
  },
  roleButton: {
    flex: 1,
    padding: '0.75rem',
    backgroundColor: '#fff',
    border: '1px solid rgba(102,126,234,0.16)',
    borderRadius: '12px',
    cursor: 'pointer',
    fontSize: '0.95rem',
    fontWeight: 600,
    color: '#5f6685',
    transition: 'all 0.2s ease',
  },
  roleButtonActive: {
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    borderColor: 'transparent',
    color: '#fff',
  },
  input: {
    padding: '0.75rem',
    border: '1px solid rgba(102,126,234,0.18)',
    borderRadius: '12px',
    fontSize: '1rem',
    color: '#24304f',
    outline: 'none',
  },
  textarea: {
    padding: '0.75rem',
    border: '1px solid rgba(102,126,234,0.18)',
    borderRadius: '12px',
    fontSize: '1rem',
    marginBottom: '1.5rem',
    resize: 'vertical',
    color: '#24304f',
    outline: 'none',
  },
  modalActions: {
    display: 'flex',
    gap: '1rem',
    justifyContent: 'flex-end',
  },
  modalError: {
    backgroundColor: '#fff8fb',
    color: '#d53f62',
    padding: '0.75rem',
    borderRadius: '12px',
    marginBottom: '1rem',
    fontSize: '0.9rem',
  },
  submitButton: {
    padding: '0.75rem 1.5rem',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    border: 'none',
    borderRadius: '12px',
    cursor: 'pointer',
    fontWeight: 600,
  },
  submitButtonDisabled: {
    opacity: 0.6,
    cursor: 'not-allowed',
  },
  cancelModalButton: {
    padding: '0.75rem 1.5rem',
    background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
    color: 'white',
    border: 'none',
    borderRadius: '12px',
    cursor: 'pointer',
    fontWeight: 600,
  },
  successMessage: {
    background: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
    color: 'white',
    padding: '1rem',
    borderRadius: '16px',
    marginBottom: '1rem',
    border: 'none',
    boxShadow: '0 10px 40px rgba(102,126,234,0.15)',
    fontWeight: 700,
  },
}

export default SessionsPage
