import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { X } from 'lucide-react';
import { appointmentsApi, authApi } from '../utils/api';
import { TIME_SLOTS, formatTime } from '../utils/helpers';
import { useAuth } from '../contexts/AuthContext';
import PatientSearch from './PatientSearch';

const AppointmentForm = ({ onClose, onSuccess, selectedDate, selectedTime }) => {
  const { user } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(false);
  const [availability, setAvailability] = useState({});
  const [selectedPatient, setSelectedPatient] = useState(null);

  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm({
    defaultValues: {
      appointmentDate: selectedDate || new Date().toISOString().split('T')[0],
      appointmentTime: selectedTime || '',
      doctorId: user.role === 'doctor' ? user.id : '',
      patientId: user.role === 'patient' ? user.id : '',
      notes: ''
    }
  });

  const watchedDoctorId = watch('doctorId');
  const watchedDate = watch('appointmentDate');
  const watchedTime = watch('appointmentTime');

  // Fetch doctors for patient view
  useEffect(() => {
    if (user.role === 'patient') {
      const fetchDoctors = async () => {
        try {
          const response = await authApi.getDoctors();
          setDoctors(response.data);
        } catch (error) {
          console.error('Error fetching doctors:', error);
        }
      };
      fetchDoctors();
    }
  }, [user.role]);

  // Update form values when selectedDate or selectedTime change
  useEffect(() => {
    if (selectedDate) {
      setValue('appointmentDate', selectedDate);
    }
    if (selectedTime) {
      setValue('appointmentTime', selectedTime);
    }
  }, [selectedDate, selectedTime, setValue]);

  // Check availability when doctor, date, or time changes
  useEffect(() => {
    if (watchedDoctorId && watchedDate && watchedTime) {
      checkAvailability();
    }
  }, [watchedDoctorId, watchedDate, watchedTime]);

  const checkAvailability = async () => {
    try {
      const response = await appointmentsApi.checkAvailability({
        doctorId: watchedDoctorId,
        date: watchedDate,
        time: watchedTime
      });
      setAvailability(prev => ({
        ...prev,
        [`${watchedDate}-${watchedTime}`]: response.data.available
      }));
    } catch (error) {
      console.error('Error checking availability:', error);
    }
  };

  const onSubmit = async (data) => {
    // Custom validation for doctor role
    if (user.role === 'doctor' && !data.patientId) {
      alert('Please select a patient');
      return;
    }
    
    setLoading(true);
    try {
      await appointmentsApi.createAppointment(data);
      onSuccess();
      onClose();
    } catch (error) {
      alert(error.response?.data?.message || 'Error creating appointment');
    } finally {
      setLoading(false);
    }
  };

  const currentAvailability = availability[`${watchedDate}-${watchedTime}`];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">
            {user.role === 'doctor' ? 'Create Appointment' : 'Request Appointment'}
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Doctor Selection (for patients) */}
          {user.role === 'patient' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Doctor
              </label>
              <select
                {...register('doctorId', { required: 'Please select a doctor' })}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="">Select a doctor</option>
                {doctors.map(doctor => (
                  <option key={doctor.id} value={doctor.id}>
                    {doctor.full_name} - {doctor.specialization}
                  </option>
                ))}
              </select>
              {errors.doctorId && (
                <p className="text-red-500 text-sm mt-1">{errors.doctorId.message}</p>
              )}
            </div>
          )}

          {/* Patient Search (for doctors) */}
          {user.role === 'doctor' && (
            <PatientSearch
              value={watch('patientId')}
              onChange={(patientId) => setValue('patientId', patientId)}
              onPatientSelect={setSelectedPatient}
              error={errors.patientId?.message}
            />
          )}

          {/* Date */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Date
            </label>
            <input
              type="date"
              {...register('appointmentDate', { required: 'Date is required' })}
              min={new Date().toISOString().split('T')[0]}
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
            {errors.appointmentDate && (
              <p className="text-red-500 text-sm mt-1">{errors.appointmentDate.message}</p>
            )}
          </div>

          {/* Time */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Time
            </label>
            <select
              {...register('appointmentTime', { required: 'Please select a time' })}
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="">Select time</option>
              {TIME_SLOTS.map(time => (
                <option key={time} value={time}>
                  {formatTime(time)}
                </option>
              ))}
            </select>
            {errors.appointmentTime && (
              <p className="text-red-500 text-sm mt-1">{errors.appointmentTime.message}</p>
            )}
          </div>

          {/* Availability Status */}
          {watchedDoctorId && watchedDate && watchedTime && (
            <div className="p-3 rounded-md">
              {currentAvailability === false ? (
                <div className="flex items-center text-red-600">
                  <div className="w-2 h-2 bg-red-600 rounded-full mr-2"></div>
                  <span className="text-sm">This time slot is not available</span>
                </div>
              ) : currentAvailability === true ? (
                <div className="flex items-center text-green-600">
                  <div className="w-2 h-2 bg-green-600 rounded-full mr-2"></div>
                  <span className="text-sm">This time slot is available</span>
                </div>
              ) : null}
            </div>
          )}

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Notes (Optional)
            </label>
            <textarea
              {...register('notes')}
              rows={3}
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="Any additional notes..."
            />
          </div>

          {/* Buttons */}
          <div className="flex space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-gray-100 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || currentAvailability === false}
              className="flex-1 bg-primary-600 text-white px-4 py-2 rounded-md hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Creating...' : (user.role === 'doctor' ? 'Create' : 'Request')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AppointmentForm;
