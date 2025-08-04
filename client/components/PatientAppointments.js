import { useState, useEffect } from 'react';
import { Calendar, Clock, User, Plus, X } from 'lucide-react';
import { appointmentsApi } from '../utils/api';
import { formatDate, formatTime, getStatusColorClass, getStatusText, canCancelAppointment } from '../utils/helpers';

const PatientAppointments = ({ onCreateAppointment }) => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('upcoming');
  const [selectedAppointment, setSelectedAppointment] = useState(null);

  const fetchAppointments = async () => {
    try {
      setLoading(true);
      const response = await appointmentsApi.getAppointments();
      setAppointments(response.data);
    } catch (error) {
      console.error('Error fetching appointments:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointments();
  }, []);

  const handleCancelAppointment = async (appointmentId) => {
    try {
      await appointmentsApi.updateAppointmentStatus(appointmentId, 'cancelled');
      fetchAppointments();
      setSelectedAppointment(null);
    } catch (error) {
      alert(error.response?.data?.message || 'Error cancelling appointment');
    }
  };

  const filteredAppointments = appointments.filter(appointment => {
    const appointmentDate = new Date(appointment.appointment_date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    switch (filter) {
      case 'upcoming':
        return appointmentDate >= today && !['cancelled', 'rejected', 'completed'].includes(appointment.status);
      case 'history':
        return ['cancelled', 'rejected', 'completed'].includes(appointment.status) || appointmentDate < today;
      case 'all':
      default:
        return true;
    }
  });

  const groupedAppointments = filteredAppointments.reduce((groups, appointment) => {
    const status = appointment.status;
    if (!groups[status]) {
      groups[status] = [];
    }
    groups[status].push(appointment);
    return groups;
  }, {});

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Appointments</h1>
          <p className="text-gray-600">Manage your medical appointments</p>
        </div>
        <button
          onClick={onCreateAppointment}
          className="flex items-center space-x-2 bg-primary-600 text-white px-4 py-2 rounded-md hover:bg-primary-700"
        >
          <Plus className="h-4 w-4" />
          <span>Request Appointment</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {[
            { key: 'upcoming', label: 'Upcoming', count: appointments.filter(a => {
              const appointmentDate = new Date(a.appointment_date);
              const today = new Date();
              today.setHours(0, 0, 0, 0);
              return appointmentDate >= today && !['cancelled', 'rejected', 'completed'].includes(a.status);
            }).length },
            { key: 'history', label: 'History', count: appointments.filter(a => {
              const appointmentDate = new Date(a.appointment_date);
              const today = new Date();
              today.setHours(0, 0, 0, 0);
              return ['cancelled', 'rejected', 'completed'].includes(a.status) || appointmentDate < today;
            }).length },
            { key: 'all', label: 'All', count: appointments.length }
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setFilter(tab.key)}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                filter === tab.key
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {tab.label} ({tab.count})
            </button>
          ))}
        </nav>
      </div>

      {/* Appointments List */}
      {filteredAppointments.length === 0 ? (
        <div className="text-center py-12">
          <Calendar className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">No appointments</h3>
          <p className="mt-1 text-sm text-gray-500">
            {filter === 'upcoming' ? 'You have no upcoming appointments.' : 'No appointments found.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {Object.entries(groupedAppointments).map(([status, statusAppointments]) => (
            <div key={status}>
              <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide mb-2">
                {getStatusText(status)} ({statusAppointments.length})
              </h3>
              <div className="grid gap-4">
                {statusAppointments
                  .sort((a, b) => new Date(`${a.appointment_date}T${a.appointment_time}`) - new Date(`${b.appointment_date}T${b.appointment_time}`))
                  .map(appointment => (
                    <div
                      key={appointment.id}
                      onClick={() => setSelectedAppointment(appointment)}
                      className="bg-white border border-gray-200 rounded-lg p-4 hover:border-primary-300 cursor-pointer transition-colors"
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-2">
                            <User className="h-4 w-4 text-gray-400" />
                            <span className="font-medium text-gray-900">
                              Dr. {appointment.doctor_name}
                            </span>
                            {appointment.specialization && (
                              <span className="text-sm text-gray-500">
                                ({appointment.specialization})
                              </span>
                            )}
                          </div>
                          
                          <div className="flex items-center space-x-4 text-sm text-gray-600 mb-2">
                            <div className="flex items-center space-x-1">
                              <Calendar className="h-4 w-4" />
                              <span>{formatDate(new Date(appointment.appointment_date), 'MMM dd, yyyy')}</span>
                            </div>
                            <div className="flex items-center space-x-1">
                              <Clock className="h-4 w-4" />
                              <span>{formatTime(appointment.appointment_time)}</span>
                            </div>
                          </div>

                          {appointment.notes && (
                            <p className="text-sm text-gray-600 mb-2">{appointment.notes}</p>
                          )}
                        </div>

                        <div className={`px-2 py-1 rounded-full text-xs border ${getStatusColorClass(appointment.status)}`}>
                          {getStatusText(appointment.status)}
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Appointment Details Modal */}
      {selectedAppointment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Appointment Details</h3>
              <button
                onClick={() => setSelectedAppointment(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <div className="space-y-3 mb-6">
              <div className="flex items-center space-x-2">
                <User className="h-4 w-4 text-gray-400" />
                <span className="font-medium">Dr. {selectedAppointment.doctor_name}</span>
                {selectedAppointment.specialization && (
                  <span className="text-sm text-gray-500">({selectedAppointment.specialization})</span>
                )}
              </div>
              
              <div className="flex items-center space-x-2">
                <Calendar className="h-4 w-4 text-gray-400" />
                <span>
                  {formatDate(new Date(selectedAppointment.appointment_date), 'MMM dd, yyyy')}
                </span>
              </div>
              
              <div className="flex items-center space-x-2">
                <Clock className="h-4 w-4 text-gray-400" />
                <span>{formatTime(selectedAppointment.appointment_time)}</span>
              </div>
              
              <div className="flex items-center space-x-2">
                <div className={`px-2 py-1 rounded-full text-xs border ${getStatusColorClass(selectedAppointment.status)}`}>
                  {getStatusText(selectedAppointment.status)}
                </div>
              </div>
              
              {selectedAppointment.notes && (
                <div className="p-3 bg-gray-50 rounded-md">
                  <p className="text-sm text-gray-600">{selectedAppointment.notes}</p>
                </div>
              )}
            </div>

            <div className="flex space-x-3">
              {canCancelAppointment(selectedAppointment.appointment_date, selectedAppointment.appointment_time) && 
               ['requested', 'approved'].includes(selectedAppointment.status) && (
                <button
                  onClick={() => handleCancelAppointment(selectedAppointment.id)}
                  className="flex-1 bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700"
                >
                  Cancel Appointment
                </button>
              )}
              <button
                onClick={() => setSelectedAppointment(null)}
                className="flex-1 bg-gray-100 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-200"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PatientAppointments;
