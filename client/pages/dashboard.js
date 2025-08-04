import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import Layout from '../components/Layout';
import WeeklyCalendar from '../components/WeeklyCalendar';
import PatientAppointments from '../components/PatientAppointments';
import AppointmentForm from '../components/AppointmentForm';

const Dashboard = () => {
  const { user } = useAuth();
  const [showAppointmentForm, setShowAppointmentForm] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedSlot, setSelectedSlot] = useState(null);

  const handleCreateAppointment = (selectedDate = null, selectedTime = null) => {
    setSelectedSlot({ date: selectedDate, time: selectedTime });
    setShowAppointmentForm(true);
  };

  const handleCloseForm = () => {
    setShowAppointmentForm(false);
    setSelectedSlot(null);
  };

  const handleFormSuccess = () => {
    setRefreshKey(prev => prev + 1);
  };

  const handleAppointmentAction = () => {
    setRefreshKey(prev => prev + 1);
  };

  if (!user) {
    return <div>Loading...</div>;
  }

  return (
    <Layout>
      {user.role === 'doctor' ? (
        <WeeklyCalendar
          key={refreshKey}
          onCreateAppointment={handleCreateAppointment}
          onAppointmentAction={handleAppointmentAction}
        />
      ) : (
        <PatientAppointments
          key={refreshKey}
          onCreateAppointment={handleCreateAppointment}
        />
      )}

      {showAppointmentForm && (
        <AppointmentForm
          onClose={handleCloseForm}
          onSuccess={handleFormSuccess}
          selectedDate={selectedSlot?.date}
          selectedTime={selectedSlot?.time}
        />
      )}
    </Layout>
  );
};

export default Dashboard;
