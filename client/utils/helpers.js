import { format, addDays, startOfWeek, isSameDay, parseISO } from 'date-fns';

// Time slots for appointments (9 AM to 5 PM)
export const TIME_SLOTS = [
  '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
  '12:00', '12:30', '13:00', '13:30', '14:00', '14:30',
  '15:00', '15:30', '16:00', '16:30', '17:00'
];

// Get start of week (Monday) - Fixed for timezone issues
export const getWeekStart = (date) => {
  // Create a new date at local midnight to avoid timezone issues
  const localDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const weekStart = startOfWeek(localDate, { weekStartsOn: 1 });
  // Ensure the returned date is also at local midnight
  return new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate());
};

// Get week days starting from Monday - Fixed for timezone issues
export const getWeekDays = (weekStart) => {
  return Array.from({ length: 7 }, (_, i) => {
    const day = addDays(weekStart, i);
    // Ensure each day is at local midnight
    return new Date(day.getFullYear(), day.getMonth(), day.getDate());
  });
};

// Convert date to YYYY-MM-DD format without timezone issues
export const dateToString = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Format date for display
export const formatDate = (date, formatString = 'MMM dd') => {
  return format(date, formatString);
};

// Format time for display
export const formatTime = (time) => {
  const [hours, minutes] = time.split(':');
  const hour = parseInt(hours);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour;
  return `${displayHour}:${minutes} ${ampm}`;
};

// Check if appointment can be cancelled (24-hour rule)
export const canCancelAppointment = (appointmentDate, appointmentTime) => {
  const appointmentDateTime = parseISO(`${appointmentDate}T${appointmentTime}`);
  const now = new Date();
  const hoursDiff = (appointmentDateTime - now) / (1000 * 60 * 60);
  return hoursDiff >= 24;
};

// Get status color class
export const getStatusColorClass = (status) => {
  const statusColors = {
    requested: 'bg-yellow-100 text-yellow-800 border-yellow-300',
    approved: 'bg-blue-100 text-blue-800 border-blue-300',
    rejected: 'bg-red-100 text-red-800 border-red-300',
    cancelled: 'bg-gray-100 text-gray-800 border-gray-300',
    completed: 'bg-green-100 text-green-800 border-green-300',
    checked_in: 'bg-purple-100 text-purple-800 border-purple-300',
  };
  return statusColors[status] || 'bg-gray-100 text-gray-800 border-gray-300';
};

// Get status display text
export const getStatusText = (status) => {
  const statusTexts = {
    requested: 'Requested',
    approved: 'Approved',
    rejected: 'Rejected',
    cancelled: 'Cancelled',
    completed: 'Completed',
    checked_in: 'Checked In',
  };
  return statusTexts[status] || status;
};

// Check if date is today
export const isToday = (date) => {
  return isSameDay(new Date(date), new Date());
};
