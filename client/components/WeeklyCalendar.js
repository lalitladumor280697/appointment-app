import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Plus, Clock, User, CheckCircle, XCircle } from 'lucide-react';
import { getWeekStart, getWeekDays, formatDate, formatTime, TIME_SLOTS, getStatusColorClass, isToday, canCancelAppointment, dateToString } from '../utils/helpers';
import { appointmentsApi } from '../utils/api';

const WeeklyCalendar = ({ onCreateAppointment, onAppointmentAction }) => {
  const [currentWeek, setCurrentWeek] = useState(new Date());
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedAppointment, setSelectedAppointment] = useState(null);

  const weekStart = getWeekStart(currentWeek);
  const weekDays = getWeekDays(weekStart);

  const fetchAppointments = async () => {
    try {
      setLoading(true);
      const weekStartStr = dateToString(weekStart);
      const response = await appointmentsApi.getAppointments({
        week: weekStartStr
      });
      setAppointments(response.data);
    } catch (error) {
      console.error('Error fetching appointments:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointments();
  }, [currentWeek]);

  const navigateWeek = (direction) => {
    const newWeek = new Date(currentWeek);
    newWeek.setDate(newWeek.getDate() + (direction * 7));
    setCurrentWeek(newWeek);
  };

  const getAppointmentsForSlot = (date, time) => {
    const dateStr = dateToString(date);
    return appointments.filter(apt => 
      apt.appointment_date === dateStr && apt.appointment_time === time
    );
  };

  const handleSlotClick = (date, time) => {
    const dateStr = dateToString(date);
    const existingAppointments = getAppointmentsForSlot(date, time);
    
    // If slot is empty, create new appointment with prefilled data
    if (existingAppointments.length === 0) {
      onCreateAppointment(dateStr, time);
    }
  };

  const handleAppointmentClick = (appointment) => {
    setSelectedAppointment(appointment);
  };

  const handleAction = async (action, appointmentId) => {
    try {
      if (action === 'approve' || action === 'reject' || action === 'cancel') {
        await appointmentsApi.updateAppointmentStatus(appointmentId, 
          action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : 'cancelled'
        );
      } else if (action === 'checkin') {
        await appointmentsApi.checkInPatient(appointmentId);
      } else if (action === 'checkout') {
        await appointmentsApi.checkOutPatient(appointmentId);
      } else if (action === 'delete') {
        await appointmentsApi.deleteAppointment(appointmentId);
      }
      
      fetchAppointments();
      setSelectedAppointment(null);
      if (onAppointmentAction) onAppointmentAction();
    } catch (error) {
      alert(error.response?.data?.message || `Error performing ${action}`);
    }
  };

  const canPerformAction = (appointment, action) => {
    const today = new Date().toISOString().split('T')[0];
    
    switch (action) {
      case 'approve':
      case 'reject':
        return appointment.status === 'requested';
      case 'checkin':
        return appointment.status === 'approved' && appointment.appointment_date === today;
      case 'checkout':
        return appointment.status === 'checked_in' && appointment.appointment_date === today;
      case 'cancel':
        return ['requested', 'approved'].includes(appointment.status) && 
               canCancelAppointment(appointment.appointment_date, appointment.appointment_time);
      case 'delete':
        return !['completed', 'checked_in'].includes(appointment.status);
      default:
        return false;
    }
  };

  return (
    <div className="bg-white rounded-lg shadow">
      {/* Calendar Header */}
      <div className="flex items-center justify-between p-6 border-b">
        <div className="flex items-center space-x-4">
          <h2 className="text-lg font-semibold text-gray-900">Weekly Schedule</h2>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => navigateWeek(-1)}
              className="p-2 hover:bg-gray-100 rounded-md"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-sm font-medium text-gray-600 min-w-[200px] text-center">
              {formatDate(weekDays[0], 'MMM dd')} - {formatDate(weekDays[6], 'MMM dd, yyyy')}
            </span>
            <button
              onClick={() => navigateWeek(1)}
              className="p-2 hover:bg-gray-100 rounded-md"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
        
        <button
          onClick={onCreateAppointment}
          className="flex items-center space-x-2 bg-primary-600 text-white px-4 py-2 rounded-md hover:bg-primary-700"
        >
          <Plus className="h-4 w-4" />
          <span>New Appointment</span>
        </button>
      </div>

      {/* Calendar Grid */}
      <div className="calendar-grid">
        {/* Header Row */}
        <div className="bg-gray-50 p-3"></div>
        {weekDays.map((day, index) => (
          <div key={index} className="bg-gray-50 p-3 text-center">
            <div className="text-sm font-medium text-gray-900">
              {formatDate(day, 'EEE')}
            </div>
            <div className={`text-lg font-semibold ${isToday(day) ? 'text-primary-600' : 'text-gray-600'}`}>
              {formatDate(day, 'dd')}
            </div>
          </div>
        ))}

        {/* Time Slots */}
        {TIME_SLOTS.map(time => (
          <div key={time} className="contents">
            <div className="time-slot">
              {formatTime(time)}
            </div>
            {weekDays.map((day, dayIndex) => {
              const slotAppointments = getAppointmentsForSlot(day, time);
              return (
                <div 
                  key={`${time}-${dayIndex}`} 
                  className="day-column hover:bg-gray-50 cursor-pointer transition-colors"
                  onClick={() => handleSlotClick(day, time)}
                >
                  {slotAppointments.map(appointment => (
                    <div
                      key={appointment.id}
                      onClick={(e) => {
                        e.stopPropagation(); // Prevent slot click when clicking appointment
                        handleAppointmentClick(appointment);
                      }}
                      className={`appointment-card ${getStatusColorClass(appointment.status)} border`}
                    >
                      <div className="font-medium truncate">
                        {appointment.patient_name}
                      </div>
                      <div className="text-xs opacity-75">
                        {appointment.status}
                      </div>
                    </div>
                  ))}
                  {slotAppointments.length === 0 && (
                    <div className="h-full flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                      <Plus className="h-4 w-4 text-gray-400" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {/* Appointment Details Modal */}
      {selectedAppointment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold mb-4">Appointment Details</h3>
            
            <div className="space-y-3 mb-6">
              <div className="flex items-center space-x-2">
                <User className="h-4 w-4 text-gray-400" />
                <span className="font-medium">{selectedAppointment.patient_name}</span>
              </div>
              
              <div className="flex items-center space-x-2">
                <Clock className="h-4 w-4 text-gray-400" />
                <span>
                  {formatDate(new Date(selectedAppointment.appointment_date), 'MMM dd, yyyy')} at {formatTime(selectedAppointment.appointment_time)}
                </span>
              </div>
              
              <div className="flex items-center space-x-2">
                <div className={`px-2 py-1 rounded-full text-xs ${getStatusColorClass(selectedAppointment.status)}`}>
                  {selectedAppointment.status}
                </div>
              </div>
              
              {selectedAppointment.notes && (
                <div className="p-3 bg-gray-50 rounded-md">
                  <p className="text-sm text-gray-600">{selectedAppointment.notes}</p>
                </div>
              )}
            </div>

            <div className="flex flex-col space-y-2">
              {canPerformAction(selectedAppointment, 'approve') && (
                <button
                  onClick={() => handleAction('approve', selectedAppointment.id)}
                  className="flex items-center justify-center space-x-2 bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700"
                >
                  <CheckCircle className="h-4 w-4" />
                  <span>Approve</span>
                </button>
              )}
              
              {canPerformAction(selectedAppointment, 'reject') && (
                <button
                  onClick={() => handleAction('reject', selectedAppointment.id)}
                  className="flex items-center justify-center space-x-2 bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700"
                >
                  <XCircle className="h-4 w-4" />
                  <span>Reject</span>
                </button>
              )}
              
              {canPerformAction(selectedAppointment, 'checkin') && (
                <button
                  onClick={() => handleAction('checkin', selectedAppointment.id)}
                  className="flex items-center justify-center space-x-2 bg-purple-600 text-white px-4 py-2 rounded-md hover:bg-purple-700"
                >
                  <span>Check In</span>
                </button>
              )}
              
              {canPerformAction(selectedAppointment, 'checkout') && (
                <button
                  onClick={() => handleAction('checkout', selectedAppointment.id)}
                  className="flex items-center justify-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
                >
                  <span>Check Out</span>
                </button>
              )}
              
              {canPerformAction(selectedAppointment, 'cancel') && (
                <button
                  onClick={() => handleAction('cancel', selectedAppointment.id)}
                  className="flex items-center justify-center space-x-2 bg-yellow-600 text-white px-4 py-2 rounded-md hover:bg-yellow-700"
                >
                  <span>Cancel</span>
                </button>
              )}
              
              {canPerformAction(selectedAppointment, 'delete') && (
                <button
                  onClick={() => handleAction('delete', selectedAppointment.id)}
                  className="flex items-center justify-center space-x-2 bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700"
                >
                  <span>Delete</span>
                </button>
              )}
            </div>

            <button
              onClick={() => setSelectedAppointment(null)}
              className="w-full mt-4 bg-gray-100 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-200"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default WeeklyCalendar;
