
import { useEffect, useState } from 'react'
import './App.css'

const API = 'http://localhost:3000/api'

function App() {
  const [page, setPage] = useState('parent')
  const [batches, setBatches] = useState([])
  const [phone, setPhone] = useState('')
  const [selectedBatch, setSelectedBatch] = useState(null)
  const [details, setDetails] = useState(null)
  const [officeData, setOfficeData] = useState({
    members: [],
    waiting: []
  })
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  async function loadBatches() {
    try {
      const response = await fetch(`${API}/batches`)
      if (!response.ok) throw new Error('Could not load batches')
      setBatches(await response.json())
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function loadDetails(batchId) {
    if (!batchId) return

    try {
      const url = new URL(`${API}/batches/${batchId}`)
      if (phone.trim()) {
        url.searchParams.set('phone', phone.trim())
      }

      const response = await fetch(url)
      if (!response.ok) throw new Error('Could not load batch details')

      setDetails(await response.json())
    } catch (error) {
      setMessage(error.message)
    }
  }

  async function loadOffice() {
    try {
      const response = await fetch(`${API}/office/entries`)
      if (!response.ok) throw new Error('Could not load office entries')
      setOfficeData(await response.json())
    } catch (error) {
      setMessage(error.message)
    }
  }

  useEffect(() => {
    loadBatches()
  }, [])

  useEffect(() => {
    if (page === 'office') {
      loadOffice()
    }
  }, [page])

  useEffect(() => {
    if (selectedBatch) {
      loadDetails(selectedBatch)
    }
  }, [selectedBatch, phone])

  async function handleBooking(action, batchId) {
    if (!phone.trim()) {
      setMessage('Please enter your phone number first.')
      return
    }

    setLoading(true)
    setMessage('')

    try {
      const response = await fetch(`${API}/events`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          action,
          batch: batchId,
          phone,
          at: new Date().toISOString()
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Booking failed')
      }

      setMessage(
        action === 'join'
          ? `Booking result: ${data.result}`
          : `Leave result: ${data.result}`
      )

      await loadBatches()
      await loadDetails(batchId)

      if (page === 'office') await loadOffice()
    } catch (error) {
      setMessage(error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-icon">🏟️</span>
          <div>
            <h1>SportSpace</h1>
            <p>Batch Booking Management</p>
          </div>
        </div>

        <nav>
          <button
            className={page === 'parent' ? 'nav-btn active' : 'nav-btn'}
            onClick={() => setPage('parent')}
          >
            👨‍👩‍👧 Parent
          </button>

          <button
            className={page === 'office' ? 'nav-btn active' : 'nav-btn'}
            onClick={() => setPage('office')}
          >
            🏢 Office
          </button>
        </nav>
      </header>

      <main>
        {page === 'parent' ? (
          <>
            <section className="welcome">
              <div>
                <span className="eyebrow">WELCOME TO SPORTSPACE</span>
                <h2>Find your perfect sports batch.</h2>
                <p>
                  Explore available courses, book your place
                  and track your waiting-list position.
                </p>
              </div>
              <div className="welcome-icon">⚽</div>
            </section>

            <section className="phone-section">
              <label htmlFor="phone">Your phone number</label>
              <input
                id="phone"
                type="tel"
                placeholder="Enter your registered phone number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
              <button className="secondary-btn" onClick={loadBatches}>
                Refresh batches
              </button>
            </section>

            {message && <div className="message">{message}</div>}

            <section className="section-heading">
              <div>
                <span className="eyebrow">EXPLORE COURSES</span>
                <h2>Available Sports Batches</h2>
              </div>
              <span className="count">{batches.length} batches</span>
            </section>

            <section className="batch-grid">
              {batches.map((batch) => (
                <article className="batch-card" key={batch.id}>
                  <div className="batch-top">
                    <span className="batch-code">{batch.id}</span>
                    <span className="sport-icon">
                      {batch.name.toLowerCase().includes('football')
                        ? '⚽'
                        : '🏏'}
                    </span>
                  </div>

                  <h3>{batch.name}</h3>
                  <p className="venue">📍 {batch.venue}</p>

                  <div className="batch-info">
                    <p>📅 {Array.isArray(batch.days)
                      ? batch.days.join(', ')
                      : batch.days}</p>
                    <p>🕒 {batch.starts} – {batch.ends}</p>
                    <p>💰 ₹{batch.monthly_fee_inr} / month</p>
                  </div>

                  <div className="availability">
                    <div>
                      <strong>{batch.freePlaces}</strong>
                      <span>Free places</span>
                    </div>
                    <div>
                      <strong>{batch.memberCount}</strong>
                      <span>Members</span>
                    </div>
                    <div>
                      <strong>{batch.waitingCount}</strong>
                      <span>Waiting</span>
                    </div>
                  </div>

                  <button
                    className="primary-btn"
                    onClick={() => setSelectedBatch(batch.id)}
                  >
                    View booking details →
                  </button>

                  {selectedBatch === batch.id && details && (
                    <div className="booking-details">
                      <h4>Your booking status</h4>

                      {details.parentStatus ? (
                        details.parentStatus.status === 'member' ? (
                          <p className="status-member">
                            ✓ You are a member of this batch.
                          </p>
                        ) : (
                          <p className="status-waiting">
                            ⏳ Your waiting-list position is
                            <strong> #{details.parentStatus.position}</strong>
                          </p>
                        )
                      ) : (
                        <p>You do not have an active booking.</p>
                      )}

                      <div className="action-buttons">
                        {!details.parentStatus && (
                          <button
                            className="primary-btn"
                            disabled={loading}
                            onClick={() => handleBooking('join', batch.id)}
                          >
                            Join batch
                          </button>
                        )}

                        {details.parentStatus && (
                          <button
                            className="leave-btn"
                            disabled={loading}
                            onClick={() => handleBooking('leave', batch.id)}
                          >
                            Leave batch
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </article>
              ))}
            </section>
          </>
        ) : (
          <>
            <section className="welcome office-welcome">
              <div>
                <span className="eyebrow">ADMINISTRATION</span>
                <h2>Office Dashboard</h2>
                <p>
                  Monitor active members and manage the
                  waiting list across all sports batches.
                </p>
              </div>
              <div className="welcome-icon">📋</div>
            </section>

            {message && <div className="message">{message}</div>}

            <div className="office-stats">
              <div className="stat-card">
                <span>👥</span>
                <p>Total Members</p>
                <h2>{officeData.members.length}</h2>
              </div>

              <div className="stat-card">
                <span>⏳</span>
                <p>Waiting Entries</p>
                <h2>{officeData.waiting.length}</h2>
              </div>

              <div className="stat-card">
                <span>🏟️</span>
                <p>Total Batches</p>
                <h2>{batches.length}</h2>
              </div>
            </div>

            <section className="office-section">
              <div className="section-heading">
                <div>
                  <span className="eyebrow">ACTIVE BOOKINGS</span>
                  <h2>Members</h2>
                </div>
              </div>

              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Batch</th>
                      <th>Course</th>
                      <th>Phone</th>
                      <th>Member Since</th>
                    </tr>
                  </thead>
                  <tbody>
                    {officeData.members.map((entry, index) => (
                      <tr key={`${entry.batchId}-${entry.phone}-${index}`}>
                        <td>{entry.batchId}</td>
                        <td>{entry.batchName}</td>
                        <td>{entry.phone}</td>
                        <td>{entry.memberSince || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {officeData.members.length === 0 && (
                  <p className="empty">No members found.</p>
                )}
              </div>
            </section>

            <section className="office-section">
              <div className="section-heading">
                <div>
                  <span className="eyebrow">WAITING QUEUE</span>
                  <h2>Waiting List</h2>
                </div>
              </div>

              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Batch</th>
                      <th>Course</th>
                      <th>Phone</th>
                      <th>Waiting Since</th>
                    </tr>
                  </thead>
                  <tbody>
                    {officeData.waiting.map((entry, index) => (
                      <tr key={`${entry.batchId}-${entry.phone}-${index}`}>
                        <td>{entry.batchId}</td>
                        <td>{entry.batchName}</td>
                        <td>{entry.phone}</td>
                        <td>{entry.waitingSince || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {officeData.waiting.length === 0 && (
                  <p className="empty">No waiting entries found.</p>
                )}
              </div>
            </section>

            <button className="secondary-btn" onClick={loadOffice}>
              ↻ Refresh office data
            </button>
          </>
        )}
      </main>

      <footer>
        <p>🏟️ SportSpace · Sports Batch Booking Management</p>
      </footer>
    </div>
  )
}

export default App
