import { useState } from 'react'
import { apiFetch } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { extractSkillNames } from '../utils/skills'

const VerificationPage = () => {
  const { user } = useAuth()
  const [githubUsername, setGithubUsername] = useState(user?.githubUsername || '')
  const [leetcodeUsername, setLeetcodeUsername] = useState(user?.leetcodeUsername || '')
  const [githubData, setGithubData] = useState(null)
  const [leetcodeData, setLeetcodeData] = useState(null)
  const [loading, setLoading] = useState({ github: false, leetcode: false })
  const [error, setError] = useState({ github: '', leetcode: '' })
  const [success, setSuccess] = useState({ github: '', leetcode: '' })

  const handleGithubVerify = async () => {
    if (!githubUsername.trim()) {
      setError({ ...error, github: 'Please enter a GitHub username' })
      return
    }

    setLoading({ ...loading, github: true })
    setError({ ...error, github: '' })
    setSuccess({ ...success, github: '' })

    try {
      const response = await apiFetch(`/verify/github/${githubUsername}`)
      setGithubData(response.data)
      setSuccess({ ...success, github: 'GitHub profile verified successfully!' })
    } catch (err) {
      setError({ ...error, github: err.message || 'Failed to verify GitHub profile' })
    } finally {
      setLoading({ ...loading, github: false })
    }
  }

  const handleLeetcodeVerify = async () => {
    if (!leetcodeUsername.trim()) {
      setError({ ...error, leetcode: 'Please enter a LeetCode username' })
      return
    }

    setLoading({ ...loading, leetcode: true })
    setError({ ...error, leetcode: '' })
    setSuccess({ ...success, leetcode: '' })

    try {
      const response = await apiFetch(`/verify/leetcode/${leetcodeUsername}`)
      setLeetcodeData(response.data)
      setSuccess({ ...success, leetcode: 'LeetCode profile verified successfully!' })
    } catch (err) {
      setError({ ...error, leetcode: err.message || 'Failed to verify LeetCode profile' })
    } finally {
      setLoading({ ...loading, leetcode: false })
    }
  }

  return (
    <div style={styles.container}>
      <h1 style={styles.title}>Skill Verification</h1>
      <p style={styles.subtitle}>
        Verify your skills by connecting your GitHub and LeetCode profiles
      </p>

      {/* GitHub Verification */}
      <div style={{ ...styles.section, ...styles.githubSection }}>
        <h2 style={styles.sectionTitle}>
          <span style={styles.icon}>🐙</span>
          GitHub Verification
        </h2>

        <div style={styles.inputGroup}>
          <input
            type="text"
            value={githubUsername}
            onChange={(e) => setGithubUsername(e.target.value)}
            placeholder="Enter GitHub username"
            style={styles.input}
          />
          <button
            onClick={handleGithubVerify}
            disabled={loading.github}
            style={styles.githubButton}
          >
            {loading.github ? 'Verifying...' : 'Verify'}
          </button>
        </div>

        {error.github && <div style={styles.error}>{error.github}</div>}
        {success.github && <div style={styles.success}>{success.github}</div>}

        {githubData && (
          <div style={styles.dataCard}>
            <h3 style={styles.dataTitle}>✅ Verified</h3>
            <div style={styles.dataRow}>
              <span style={styles.dataLabel}>Username:</span>
              <span style={styles.dataValue}>{githubData.username}</span>
            </div>
            {githubData.name && (
              <div style={styles.dataRow}>
                <span style={styles.dataLabel}>Name:</span>
                <span style={styles.dataValue}>{githubData.name}</span>
              </div>
            )}
            <div style={styles.dataRow}>
              <span style={styles.dataLabel}>Public Repos:</span>
              <span style={styles.dataValue}>{githubData.publicRepos}</span>
            </div>
            <div style={styles.dataRow}>
              <span style={styles.dataLabel}>Followers:</span>
              <span style={styles.dataValue}>{githubData.followers}</span>
            </div>
            
            {/* Per-skill verification results */}
            {githubData.verifiedSkills && githubData.verifiedSkills.length > 0 && (
              <div style={styles.verifiedSkillsSection}>
                <h4 style={styles.verifiedSkillsTitle}>✅ Verified Skills ({githubData.verifiedCount}/{githubData.totalSkills}):</h4>
                <div style={styles.verifiedSkillsList}>
                  {githubData.verifiedSkills.map((skill, idx) => (
                    <div key={idx} style={styles.verifiedSkill}>
                      <span style={styles.verifiedSkillName}>{extractSkillNames([skill])[0]}</span>
                      <span style={styles.verifiedSkillDetail}>
                        {skill.repoCount} repo{skill.repoCount !== 1 ? 's' : ''}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {githubData.languages && githubData.languages.length > 0 && (
              <div style={styles.dataRow}>
                <span style={styles.dataLabel}>Languages:</span>
                <div style={styles.tags}>
                  {githubData.languages.map((lang, idx) => (
                    <span key={idx} style={styles.tag}>{lang}</span>
                  ))}
                </div>
              </div>
            )}
            {githubData.topRepos && githubData.topRepos.length > 0 && (
              <div style={styles.reposSection}>
                <h4 style={styles.reposTitle}>Top Repositories:</h4>
                {githubData.topRepos.map((repo, idx) => (
                  <div key={idx} style={styles.repo}>
                    <div style={styles.repoName}>{repo.name}</div>
                    {repo.description && (
                      <div style={styles.repoDesc}>{repo.description}</div>
                    )}
                    <div style={styles.repoMeta}>
                      {repo.language && <span style={styles.repoLang}>{repo.language}</span>}
                      <span style={styles.repoStars}>⭐ {repo.stars}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* LeetCode Verification */}
      <div style={{ ...styles.section, ...styles.leetcodeSection }}>
        <h2 style={styles.sectionTitle}>
          <span style={styles.icon}>💻</span>
          LeetCode Verification
        </h2>

        <div style={styles.inputGroup}>
          <input
            type="text"
            value={leetcodeUsername}
            onChange={(e) => setLeetcodeUsername(e.target.value)}
            placeholder="Enter LeetCode username"
            style={styles.input}
          />
          <button
            onClick={handleLeetcodeVerify}
            disabled={loading.leetcode}
            style={styles.leetcodeButton}
          >
            {loading.leetcode ? 'Verifying...' : 'Verify'}
          </button>
        </div>

        {error.leetcode && <div style={styles.error}>{error.leetcode}</div>}
        {success.leetcode && <div style={styles.success}>{success.leetcode}</div>}

        {leetcodeData && (
          <div style={styles.dataCard}>
            <h3 style={styles.dataTitle}>✅ Verified</h3>
            <div style={styles.dataRow}>
              <span style={styles.dataLabel}>Username:</span>
              <span style={styles.dataValue}>{leetcodeData.username}</span>
            </div>
            <div style={styles.dataRow}>
              <span style={styles.dataLabel}>Ranking:</span>
              <span style={styles.dataValue}>#{leetcodeData.ranking.toLocaleString()}</span>
            </div>
            <div style={styles.dataRow}>
              <span style={styles.dataLabel}>Problems Solved:</span>
              <span style={styles.dataValue}>{leetcodeData.problemsSolved}</span>
            </div>
            
            {/* Per-skill verification results */}
            {leetcodeData.verifiedSkills && leetcodeData.verifiedSkills.length > 0 && (
              <div style={styles.verifiedSkillsSection}>
                <h4 style={styles.verifiedSkillsTitle}>✅ Verified Skills ({leetcodeData.verifiedCount}/{leetcodeData.totalSkills}):</h4>
                <div style={styles.verifiedSkillsList}>
                  {leetcodeData.verifiedSkills.map((skill, idx) => (
                    <div key={idx} style={styles.verifiedSkill}>
                      <span style={styles.verifiedSkillName}>{extractSkillNames([skill])[0]}</span>
                      <span style={styles.verifiedSkillDetail}>
                        {skill.problemsSolved} solved ({skill.mediumHardCount} M/H)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            <div style={styles.statsGrid}>
              <div style={styles.statCard}>
                <div style={styles.statValue}>{leetcodeData.easyCount}</div>
                <div style={styles.statLabel}>Easy</div>
              </div>
              <div style={styles.statCard}>
                <div style={styles.statValue}>{leetcodeData.mediumCount}</div>
                <div style={styles.statLabel}>Medium</div>
              </div>
              <div style={styles.statCard}>
                <div style={styles.statValue}>{leetcodeData.hardCount}</div>
                <div style={styles.statLabel}>Hard</div>
              </div>
            </div>
          </div>
        )}
      </div>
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
    marginBottom: '0.5rem',
    color: '#24304f',
    fontSize: '2.25rem',
    fontWeight: 800,
  },
  subtitle: {
    color: '#5f6685',
    marginBottom: '2rem',
  },
  section: {
    backgroundColor: 'white',
    padding: '24px',
    borderRadius: '16px',
    boxShadow: '0 10px 40px rgba(102,126,234,0.15)',
    marginBottom: '2rem',
    overflow: 'hidden',
  },
  githubSection: {
    borderLeft: '6px solid #667eea',
  },
  leetcodeSection: {
    borderLeft: '6px solid #fa709a',
  },
  sectionTitle: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    marginBottom: '1.5rem',
    color: '#24304f',
  },
  icon: {
    fontSize: '1.5rem',
  },
  inputGroup: {
    display: 'flex',
    gap: '1rem',
    marginBottom: '1rem',
  },
  input: {
    flex: 1,
    padding: '0.75rem',
    border: '1px solid rgba(102,126,234,0.18)',
    borderRadius: '12px',
    fontSize: '1rem',
    color: '#24304f',
    outline: 'none',
  },
  button: {
    padding: '0.75rem 2rem',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    border: 'none',
    borderRadius: '12px',
    cursor: 'pointer',
    fontWeight: 600,
  },
  githubButton: {
    padding: '0.75rem 2rem',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    border: 'none',
    borderRadius: '12px',
    cursor: 'pointer',
    fontWeight: 600,
  },
  leetcodeButton: {
    padding: '0.75rem 2rem',
    background: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
    color: 'white',
    border: 'none',
    borderRadius: '12px',
    cursor: 'pointer',
    fontWeight: 600,
  },
  error: {
    backgroundColor: '#fff8fb',
    color: '#d53f62',
    padding: '0.75rem',
    borderRadius: '12px',
    marginBottom: '1rem',
  },
  success: {
    background: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
    color: 'white',
    padding: '0.75rem',
    borderRadius: '16px',
    marginBottom: '1rem',
    fontWeight: 700,
  },
  dataCard: {
    backgroundColor: '#f8f9ff',
    padding: '1.5rem',
    borderRadius: '16px',
    marginTop: '1rem',
  },
  dataTitle: {
    color: '#19b979',
    marginBottom: '1rem',
  },
  dataRow: {
    display: 'flex',
    gap: '1rem',
    marginBottom: '0.75rem',
    alignItems: 'flex-start',
  },
  dataLabel: {
    fontWeight: 'bold',
    color: '#5f6685',
    minWidth: '120px',
  },
  dataValue: {
    color: '#24304f',
  },
  tags: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.5rem',
  },
  tag: {
    background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
    color: 'white',
    padding: '0.25rem 0.75rem',
    borderRadius: '999px',
    fontSize: '0.85rem',
  },
  reposSection: {
    marginTop: '1.5rem',
  },
  reposTitle: {
    color: '#24304f',
    marginBottom: '1rem',
  },
  repo: {
    backgroundColor: 'white',
    padding: '1rem',
    borderRadius: '12px',
    marginBottom: '0.75rem',
    border: '1px solid rgba(102,126,234,0.14)',
  },
  repoName: {
    fontWeight: 'bold',
    color: '#667eea',
    marginBottom: '0.25rem',
  },
  repoDesc: {
    color: '#5f6685',
    fontSize: '0.9rem',
    marginBottom: '0.5rem',
  },
  repoMeta: {
    display: 'flex',
    gap: '1rem',
    fontSize: '0.85rem',
  },
  repoLang: {
    color: '#5f6685',
  },
  repoStars: {
    color: '#fa709a',
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '1rem',
    marginTop: '1rem',
  },
  statCard: {
    backgroundColor: 'white',
    padding: '1rem',
    borderRadius: '16px',
    textAlign: 'center',
    border: '1px solid rgba(102,126,234,0.14)',
    boxShadow: '0 8px 24px rgba(102,126,234,0.1)',
  },
  statValue: {
    fontSize: '2rem',
    fontWeight: 'bold',
    color: '#667eea',
    marginBottom: '0.25rem',
  },
  statLabel: {
    color: '#5f6685',
    fontSize: '0.9rem',
  },
  verifiedSkillsSection: {
    marginTop: '1.5rem',
    padding: '1rem',
    backgroundColor: 'rgba(67,233,123,0.12)',
    borderRadius: '16px',
  },
  verifiedSkillsTitle: {
    color: '#19b979',
    marginBottom: '1rem',
    fontSize: '1rem',
  },
  verifiedSkillsList: {
    display: 'flex',
    flexWrap: 'wrap',
    flexDirection: 'row',
    gap: '0.75rem',
  },
  verifiedSkill: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.65rem 0.85rem',
    background: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
    borderRadius: '999px',
    border: 'none',
    color: 'white',
  },
  verifiedSkillName: {
    fontWeight: 'bold',
    color: 'white',
  },
  verifiedSkillDetail: {
    color: 'white',
    fontSize: '0.85rem',
  },
}

export default VerificationPage
