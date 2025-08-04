const express = require('express');
const database = require('../config/database');
const { auth, authorize } = require('../middleware/auth');

const router = express.Router();
const db = database.getDB();

// Get appointments for a user
router.get('/', auth, (req, res) => {
  const { role, id } = req.user;
  const { date, week } = req.query;

  let query = `
    SELECT 
      a.*,
      d.full_name as doctor_name,
      d.specialization,
      p.full_name as patient_name,
      p.phone as patient_phone
    FROM appointments a
    JOIN users d ON a.doctor_id = d.id
    JOIN users p ON a.patient_id = p.id
  `;

  let params = [];

  if (role === 'doctor') {
    query += ' WHERE a.doctor_id = ?';
    params.push(id);
  } else {
    query += ' WHERE a.patient_id = ?';
    params.push(id);
  }

  if (date) {
    query += ' AND a.appointment_date = ?';
    params.push(date);
  }

  if (week) {
    // Week format: "2025-01-06" (Monday of the week)
    const weekStart = new Date(week);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 6);
    
    const weekStartStr = weekStart.toISOString().split('T')[0];
    const weekEndStr = weekEnd.toISOString().split('T')[0];
    
    query += ' AND a.appointment_date BETWEEN ? AND ?';
    params.push(weekStartStr);
    params.push(weekEndStr);
  }

  query += ' ORDER BY a.appointment_date, a.appointment_time';

  db.all(query, params, (err, appointments) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ message: 'Database error' });
    }
    res.json(appointments);
  });
});

// Create appointment (for doctors or patient requests)
router.post('/', auth, (req, res) => {
  const { doctorId, patientId, appointmentDate, appointmentTime, notes } = req.body;
  const { role, id } = req.user;

  let finalDoctorId = doctorId;
  let finalPatientId = patientId;
  let status = 'requested';

  if (role === 'doctor') {
    finalDoctorId = id;
    status = 'approved'; // Doctor creating appointment directly
  } else {
    finalPatientId = id;
    status = 'requested'; // Patient requesting appointment
  }

  // Check for conflicts
  db.get(
    'SELECT * FROM appointments WHERE doctor_id = ? AND appointment_date = ? AND appointment_time = ? AND status NOT IN ("cancelled", "rejected")',
    [finalDoctorId, appointmentDate, appointmentTime],
    (err, conflict) => {
      if (err) {
        return res.status(500).json({ message: 'Database error' });
      }

      if (conflict) {
        return res.status(400).json({ message: 'Time slot is already booked' });
      }

      // Create appointment
      const stmt = db.prepare(`
        INSERT INTO appointments (doctor_id, patient_id, appointment_date, appointment_time, status, notes)
        VALUES (?, ?, ?, ?, ?, ?)
      `);

      stmt.run(
        [finalDoctorId, finalPatientId, appointmentDate, appointmentTime, status, notes],
        function(err) {
          if (err) {
            return res.status(500).json({ message: 'Error creating appointment' });
          }

          res.status(201).json({
            message: 'Appointment created successfully',
            appointmentId: this.lastID,
            status
          });
        }
      );

      stmt.finalize();
    }
  );
});

// Update appointment status (approve/reject/cancel)
router.patch('/:id/status', auth, (req, res) => {
  const { id: appointmentId } = req.params;
  const { status } = req.body;
  const { role, id: userId } = req.user;

  // Get appointment details first
  db.get(
    'SELECT * FROM appointments WHERE id = ?',
    [appointmentId],
    (err, appointment) => {
      if (err) {
        return res.status(500).json({ message: 'Database error' });
      }

      if (!appointment) {
        return res.status(404).json({ message: 'Appointment not found' });
      }

      // Check permissions
      if (role === 'doctor' && appointment.doctor_id !== userId) {
        return res.status(403).json({ message: 'Not authorized' });
      }

      if (role === 'patient' && appointment.patient_id !== userId) {
        return res.status(403).json({ message: 'Not authorized' });
      }

      // Check 24-hour cancellation rule
      if (status === 'cancelled') {
        const appointmentDateTime = new Date(`${appointment.appointment_date}T${appointment.appointment_time}`);
        const now = new Date();
        const hoursDiff = (appointmentDateTime - now) / (1000 * 60 * 60);

        if (hoursDiff < 24) {
          return res.status(400).json({ message: 'Cannot cancel appointment less than 24 hours before scheduled time' });
        }
      }

      // Update appointment
      db.run(
        'UPDATE appointments SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [status, appointmentId],
        function(err) {
          if (err) {
            return res.status(500).json({ message: 'Error updating appointment' });
          }

          res.json({ message: 'Appointment status updated successfully' });
        }
      );
    }
  );
});

// Check-in patient
router.post('/:id/checkin', auth, authorize(['doctor']), (req, res) => {
  const { id: appointmentId } = req.params;
  const { id: doctorId } = req.user;

  // Get appointment details
  db.get(
    'SELECT * FROM appointments WHERE id = ? AND doctor_id = ?',
    [appointmentId, doctorId],
    (err, appointment) => {
      if (err) {
        return res.status(500).json({ message: 'Database error' });
      }

      if (!appointment) {
        return res.status(404).json({ message: 'Appointment not found' });
      }

      // Check if appointment is for today
      const today = new Date().toISOString().split('T')[0];
      if (appointment.appointment_date !== today) {
        return res.status(400).json({ message: 'Can only check-in patients for today\'s appointments' });
      }

      if (appointment.status !== 'approved') {
        return res.status(400).json({ message: 'Appointment must be approved for check-in' });
      }

      // Check if already checked in
      db.get(
        'SELECT * FROM check_in_history WHERE appointment_id = ?',
        [appointmentId],
        (err, checkIn) => {
          if (err) {
            return res.status(500).json({ message: 'Database error' });
          }

          if (checkIn) {
            return res.status(400).json({ message: 'Patient already checked in' });
          }

          // Check if doctor has another patient checked in today
          db.get(`
            SELECT h.* FROM check_in_history h
            JOIN appointments a ON h.appointment_id = a.id
            WHERE a.doctor_id = ? AND a.appointment_date = ? AND h.checked_out_at IS NULL
          `, [doctorId, today], (err, activeCheckIn) => {
            if (err) {
              return res.status(500).json({ message: 'Database error' });
            }

            if (activeCheckIn) {
              return res.status(400).json({ message: 'Another patient is currently checked in' });
            }

            // Perform check-in
            db.serialize(() => {
              db.run('BEGIN TRANSACTION');

              db.run(
                'UPDATE appointments SET status = "checked_in" WHERE id = ?',
                [appointmentId]
              );

              db.run(
                'INSERT INTO check_in_history (appointment_id) VALUES (?)',
                [appointmentId],
                function(err) {
                  if (err) {
                    db.run('ROLLBACK');
                    return res.status(500).json({ message: 'Error checking in patient' });
                  }

                  db.run('COMMIT');
                  res.json({ message: 'Patient checked in successfully' });
                }
              );
            });
          });
        }
      );
    }
  );
});

// Check-out patient
router.post('/:id/checkout', auth, authorize(['doctor']), (req, res) => {
  const { id: appointmentId } = req.params;
  const { id: doctorId } = req.user;

  // Get appointment details
  db.get(
    'SELECT * FROM appointments WHERE id = ? AND doctor_id = ?',
    [appointmentId, doctorId],
    (err, appointment) => {
      if (err) {
        return res.status(500).json({ message: 'Database error' });
      }

      if (!appointment) {
        return res.status(404).json({ message: 'Appointment not found' });
      }

      if (appointment.status !== 'checked_in') {
        return res.status(400).json({ message: 'Patient must be checked in first' });
      }

      // Get check-in record
      db.get(
        'SELECT * FROM check_in_history WHERE appointment_id = ? AND checked_out_at IS NULL',
        [appointmentId],
        (err, checkIn) => {
          if (err) {
            return res.status(500).json({ message: 'Database error' });
          }

          if (!checkIn) {
            return res.status(400).json({ message: 'No active check-in found' });
          }

          // Perform check-out
          db.serialize(() => {
            db.run('BEGIN TRANSACTION');

            db.run(
              'UPDATE appointments SET status = "completed" WHERE id = ?',
              [appointmentId]
            );

            db.run(
              'UPDATE check_in_history SET checked_out_at = CURRENT_TIMESTAMP WHERE id = ?',
              [checkIn.id],
              function(err) {
                if (err) {
                  db.run('ROLLBACK');
                  return res.status(500).json({ message: 'Error checking out patient' });
                }

                db.run('COMMIT');
                res.json({ message: 'Patient checked out successfully' });
              }
            );
          });
        }
      );
    }
  );
});

// Delete appointment
router.delete('/:id', auth, (req, res) => {
  const { id: appointmentId } = req.params;
  const { role, id: userId } = req.user;

  // Get appointment details first
  db.get(
    'SELECT * FROM appointments WHERE id = ?',
    [appointmentId],
    (err, appointment) => {
      if (err) {
        return res.status(500).json({ message: 'Database error' });
      }

      if (!appointment) {
        return res.status(404).json({ message: 'Appointment not found' });
      }

      // Check permissions - only doctors can delete appointments they created
      if (role !== 'doctor' || appointment.doctor_id !== userId) {
        return res.status(403).json({ message: 'Not authorized to delete this appointment' });
      }

      // Check if appointment can be deleted (not completed or checked in)
      if (['completed', 'checked_in'].includes(appointment.status)) {
        return res.status(400).json({ message: 'Cannot delete completed or checked-in appointments' });
      }

      // Delete appointment and related check-in history
      db.serialize(() => {
        db.run('BEGIN TRANSACTION');

        db.run('DELETE FROM check_in_history WHERE appointment_id = ?', [appointmentId]);
        
        db.run('DELETE FROM appointments WHERE id = ?', [appointmentId], function(err) {
          if (err) {
            db.run('ROLLBACK');
            return res.status(500).json({ message: 'Error deleting appointment' });
          }

          db.run('COMMIT');
          res.json({ message: 'Appointment deleted successfully' });
        });
      });
    }
  );
});

// Check slot availability
router.get('/check-availability', auth, (req, res) => {
  const { doctorId, date, time } = req.query;

  if (!doctorId || !date || !time) {
    return res.status(400).json({ message: 'Doctor ID, date, and time are required' });
  }

  db.get(
    'SELECT * FROM appointments WHERE doctor_id = ? AND appointment_date = ? AND appointment_time = ? AND status NOT IN ("cancelled", "rejected")',
    [doctorId, date, time],
    (err, appointment) => {
      if (err) {
        return res.status(500).json({ message: 'Database error' });
      }

      res.json({ available: !appointment });
    }
  );
});

module.exports = router;
