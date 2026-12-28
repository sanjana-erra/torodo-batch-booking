
const express = require('express');
const cors = require('cors');

const db = require('./database/db');
const { processEvent } = require('./services/eventService');
const { normalizePhone } = require('./services/phone');

const app = express();

app.use(cors());
app.use(express.json());

// Process booking events.
app.post('/api/events', (req, res) => {
  try {
    const result = processEvent(req.body);
    res.json({ result });
  } catch (error) {
    console.error('Event error:', error.message);
    res.status(400).json({ error: error.message });
  }
});

// Get all batches and their availability.
app.get('/api/batches', (req, res) => {
  try {
    const batches = db.prepare(`
      SELECT
        b.*,
        COUNT(CASE WHEN e.status = 'member' THEN 1 END) AS memberCount,
        COUNT(CASE WHEN e.status = 'waiting' THEN 1 END) AS waitingCount
      FROM batches b
      LEFT JOIN entries e ON e.batch_id = b.id
      GROUP BY b.id
      ORDER BY b.rowid
    `).all();

    const result = batches.map(batch => ({
      ...batch,
      days: JSON.parse(batch.days),
      freePlaces: Math.max(0, batch.places - batch.memberCount)
    }));

    res.json(result);
  } catch (error) {
    console.error('Batch error:', error.message);
    res.status(500).json({ error: 'Unable to load batches' });
  }
});

// Get batch details and a parent's booking position.
app.get('/api/batches/:id', (req, res) => {
  try {
    const batch = db.prepare(`
      SELECT * FROM batches WHERE id = ?
    `).get(req.params.id);

    if (!batch) {
      return res.status(404).json({ error: 'Batch not found' });
    }

    const members = db.prepare(`
      SELECT p.phone, e.member_since
      FROM entries e
      JOIN people p ON p.id = e.person_id
      WHERE e.batch_id = ?
        AND e.status = 'member'
      ORDER BY e.joined_at, e.id
    `).all(batch.id);

    const waiting = db.prepare(`
      SELECT
        p.phone,
        e.joined_at AS waitingSince
      FROM entries e
      JOIN people p ON p.id = e.person_id
      WHERE e.batch_id = ?
        AND e.status = 'waiting'
      ORDER BY e.joined_at, e.id
    `).all(batch.id);

    const phone = req.query.phone
      ? normalizePhone(req.query.phone)
      : null;

    let parentStatus = null;

    if (phone) {
      const person = db.prepare(`
        SELECT id FROM people WHERE phone = ?
      `).get(phone);

      if (person) {
        const entry = db.prepare(`
          SELECT id, status, joined_at
          FROM entries
          WHERE batch_id = ?
            AND person_id = ?
            AND status IN ('member', 'waiting')
        `).get(batch.id, person.id);

        if (entry) {
          if (entry.status === 'member') {
            parentStatus = { status: 'member' };
          } else {
            const position = db.prepare(`
              SELECT COUNT(*) AS position
              FROM entries
              WHERE batch_id = ?
                AND status = 'waiting'
                AND (
                  joined_at < ?
                  OR (joined_at = ? AND id <= ?)
                )
            `).get(
              batch.id,
              entry.joined_at,
              entry.joined_at,
              entry.id
            ).position;

            parentStatus = {
              status: 'waiting',
              position
            };
          }
        }
      }
    }

    res.json({
      batch: batch.id,
      capacity: batch.places,
      memberCount: members.length,
      freePlaces: Math.max(0, batch.places - members.length),
      members,
      waiting,
      parentStatus
    });
  } catch (error) {
    console.error('Batch details error:', error.message);
    res.status(400).json({ error: error.message });
  }
});

// Office dashboard: active members and waiting-list entries.
app.get('/api/office/entries', (req, res) => {
  try {
    const entries = db.prepare(`
      SELECT
        b.id AS batchId,
        b.name AS batchName,
        b.venue,
        p.phone,
        e.status,
        e.joined_at AS joinedAt,
        CASE
          WHEN e.status = 'waiting' THEN e.joined_at
          ELSE NULL
        END AS waitingSince,
        e.member_since AS memberSince
      FROM entries e
      JOIN batches b ON b.id = e.batch_id
      JOIN people p ON p.id = e.person_id
      WHERE e.status IN ('member', 'waiting')
      ORDER BY b.rowid, e.joined_at, e.id
    `).all();

    res.json({
      totalEntries: entries.length,
      members: entries.filter(entry => entry.status === 'member'),
      waiting: entries.filter(entry => entry.status === 'waiting')
    });
  } catch (error) {
    console.error('Office entries error:', error.message);
    res.status(500).json({ error: 'Unable to load office entries' });
  }
});

// Get a person's booking history.
app.get('/api/people/:phone/history', (req, res) => {
  try {
    const phone = normalizePhone(req.params.phone);

    const person = db.prepare(`
      SELECT * FROM people WHERE phone = ?
    `).get(phone);

    if (!person) {
      return res.status(404).json({ error: 'Person not found' });
    }

    const history = db.prepare(`
      SELECT
        b.id AS batch,
        h.action,
        h.result,
        h.details,
        h.occurred_at
      FROM history h
      LEFT JOIN batches b ON b.id = h.batch_id
      WHERE h.person_id = ?
      ORDER BY h.occurred_at, h.id
    `).all(person.id);

    res.json({
      phone: person.phone,
      history
    });
  } catch (error) {
    console.error('History error:', error.message);
    res.status(400).json({ error: error.message });
  }
});

// Health check.
app.get('/api/health', (req, res) => {
  try {
    db.prepare('SELECT 1').get();
    res.json({ status: 'UP' });
  } catch (error) {
    res.status(500).json({ status: 'DOWN' });
  }
});

const PORT = 3000;

app.listen(PORT, () => {
  console.log(`Backend server running at http://localhost:${PORT}`);
});
