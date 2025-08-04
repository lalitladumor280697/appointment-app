const database = require('../config/database');
const bcrypt = require('bcryptjs');

const db = database.getDB();

async function initializeDatabase() {
  console.log('Initializing database with sample data...');

  try {
    // Create sample doctor
    const doctorPassword = await bcrypt.hash('doctor123', 12);
    const patientPassword = await bcrypt.hash('patient123', 12);

    // Insert sample users
    const insertUser = (userData) => {
      return new Promise((resolve, reject) => {
        const stmt = db.prepare(`
          INSERT OR IGNORE INTO users (username, email, password, role, full_name, phone, specialization)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `);

        stmt.run(userData, function(err) {
          if (err) reject(err);
          else resolve(this.lastID);
        });

        stmt.finalize();
      });
    };

    // Create sample doctors
    await insertUser(['dr.smith', 'dr.smith@example.com', doctorPassword, 'doctor', 'Dr. John Smith', '+1-555-0101', 'Cardiology']);
    await insertUser(['dr.johnson', 'dr.johnson@example.com', doctorPassword, 'doctor', 'Dr. Sarah Johnson', '+1-555-0102', 'Dermatology']);
    await insertUser(['dr.williams', 'dr.williams@example.com', doctorPassword, 'doctor', 'Dr. Michael Williams', '+1-555-0103', 'Orthopedics']);

    // Create sample patients
    await insertUser(['patient1', 'patient1@example.com', patientPassword, 'patient', 'Alice Brown', '+1-555-0201', null]);
    await insertUser(['patient2', 'patient2@example.com', patientPassword, 'patient', 'Bob Wilson', '+1-555-0202', null]);
    await insertUser(['patient3', 'patient3@example.com', patientPassword, 'patient', 'Carol Davis', '+1-555-0203', null]);

    console.log('Sample data initialized successfully!');
    console.log('Sample logins:');
    console.log('Doctor: dr.smith / doctor123');
    console.log('Patient: patient1 / patient123');

  } catch (error) {
    console.error('Error initializing database:', error);
  } finally {
    database.close();
  }
}

initializeDatabase();
