// Test date calculations without date-fns
const today = new Date('2025-08-04');
console.log('Today:', today.toISOString().split('T')[0]);
console.log('Today day of week:', today.getDay()); // 0 = Sunday, 1 = Monday, etc.

// Manual calculation for start of week (Monday)
function getWeekStart(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // adjust when day is sunday
  return new Date(d.setDate(diff));
}

const weekStart = getWeekStart(today);
console.log('Week start (Monday):', weekStart.toISOString().split('T')[0]);

const weekEnd = new Date(weekStart);
weekEnd.setDate(weekEnd.getDate() + 6);
console.log('Week end (Sunday):', weekEnd.toISOString().split('T')[0]);

// Test with the actual current date
const actualToday = new Date();
console.log('Actual today:', actualToday.toISOString().split('T')[0]);
console.log('Actual today day of week:', actualToday.getDay());

const actualWeekStart = getWeekStart(actualToday);
console.log('Actual week start:', actualWeekStart.toISOString().split('T')[0]);
