import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '';

// Appointments API
export const appointmentsApi = {
  // Get appointments
  getAppointments: (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    return axios.get(`/api/appointments${queryString ? `?${queryString}` : ''}`);
  },

  // Create appointment
  createAppointment: (data) => {
    return axios.post('/api/appointments', data);
  },

  // Update appointment status
  updateAppointmentStatus: (id, status) => {
    return axios.patch(`/api/appointments/${id}/status`, { status });
  },

  // Check-in patient
  checkInPatient: (id) => {
    return axios.post(`/api/appointments/${id}/checkin`);
  },

  // Check-out patient
  checkOutPatient: (id) => {
    return axios.post(`/api/appointments/${id}/checkout`);
  },

  // Delete appointment
  deleteAppointment: (id) => {
    return axios.delete(`/api/appointments/${id}`);
  },

  // Check slot availability
  checkAvailability: (params) => {
    const queryString = new URLSearchParams(params).toString();
    return axios.get(`/api/appointments/check-availability?${queryString}`);
  },
};

// Auth API
export const authApi = {
  getDoctors: () => {
    return axios.get('/api/auth/doctors');
  },
  
  searchPatients: (query) => {
    return axios.get(`/api/auth/patients/search?query=${encodeURIComponent(query)}`);
  },
  
  createPatient: (data) => {
    return axios.post('/api/auth/patients', data);
  },
};
