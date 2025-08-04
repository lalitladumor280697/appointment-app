import { useState, useEffect, useRef } from 'react';
import { Search, Plus, User } from 'lucide-react';
import { authApi } from '../utils/api';

const PatientSearch = ({ value, onChange, onPatientSelect, error }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [showResults, setShowResults] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showNewPatientForm, setShowNewPatientForm] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const searchRef = useRef(null);
  const resultsRef = useRef(null);

  // New patient form state
  const [newPatient, setNewPatient] = useState({
    fullName: '',
    phone: '',
    email: ''
  });

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target) &&
          resultsRef.current && !resultsRef.current.contains(event.target)) {
        setShowResults(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const searchPatients = async (query) => {
    if (query.trim().length < 2) {
      setSearchResults([]);
      setShowResults(false);
      return;
    }

    setLoading(true);
    try {
      const response = await authApi.searchPatients(query);
      setSearchResults(response.data);
      setShowResults(true);
    } catch (error) {
      console.error('Error searching patients:', error);
      setSearchResults([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchChange = (e) => {
    const query = e.target.value;
    setSearchQuery(query);
    
    // Clear selected patient if search changes
    if (selectedPatient && query !== selectedPatient.full_name) {
      setSelectedPatient(null);
      onChange(null);
    }

    // Debounce search
    const timeoutId = setTimeout(() => {
      searchPatients(query);
    }, 300);

    return () => clearTimeout(timeoutId);
  };

  const handlePatientSelect = (patient) => {
    setSelectedPatient(patient);
    setSearchQuery(patient.full_name);
    setShowResults(false);
    onChange(patient.id);
    onPatientSelect && onPatientSelect(patient);
  };

  const handleCreateNewPatient = async (e) => {
    e.preventDefault();
    
    if (!newPatient.fullName.trim() || !newPatient.phone.trim()) {
      alert('Full name and phone are required');
      return;
    }

    try {
      const response = await authApi.createPatient(newPatient);
      const createdPatient = response.data;
      
      // Select the newly created patient
      handlePatientSelect({
        id: createdPatient.id,
        full_name: createdPatient.full_name,
        phone: createdPatient.phone,
        email: createdPatient.email
      });
      
      // Reset form
      setNewPatient({ fullName: '', phone: '', email: '' });
      setShowNewPatientForm(false);
      
      alert(`Patient created successfully! Temporary login:\nUsername: ${createdPatient.username}\nPassword: ${createdPatient.tempPassword}`);
    } catch (error) {
      alert(error.response?.data?.message || 'Error creating patient');
    }
  };

  const handleNewPatientFromSearch = () => {
    setNewPatient(prev => ({ ...prev, fullName: searchQuery }));
    setShowNewPatientForm(true);
    setShowResults(false);
  };

  return (
    <div className="relative">
      <label className="block text-sm font-medium text-gray-700 mb-1">
        Patient
      </label>
      
      <div className="relative" ref={searchRef}>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <input
            type="text"
            value={searchQuery}
            onChange={handleSearchChange}
            onFocus={() => searchQuery.length >= 2 && setShowResults(true)}
            className={`w-full border rounded-md pl-10 pr-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500 ${
              error ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="Search for patient by name..."
          />
          {loading && (
            <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary-500"></div>
            </div>
          )}
        </div>

        {/* Search Results Dropdown */}
        {showResults && (
          <div ref={resultsRef} className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-auto">
            {searchResults.length > 0 ? (
              <>
                {searchResults.map((patient) => (
                  <div
                    key={patient.id}
                    onClick={() => handlePatientSelect(patient)}
                    className="px-4 py-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100"
                  >
                    <div className="flex items-center">
                      <User className="w-4 h-4 text-gray-400 mr-3" />
                      <div>
                        <div className="font-medium text-gray-900">{patient.full_name}</div>
                        <div className="text-sm text-gray-500">{patient.phone}</div>
                        {patient.email && (
                          <div className="text-sm text-gray-500">{patient.email}</div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                <div
                  onClick={handleNewPatientFromSearch}
                  className="px-4 py-3 hover:bg-blue-50 cursor-pointer border-t border-gray-200 text-blue-600"
                >
                  <div className="flex items-center">
                    <Plus className="w-4 h-4 mr-3" />
                    <span>Create new patient "{searchQuery}"</span>
                  </div>
                </div>
              </>
            ) : searchQuery.length >= 2 && !loading ? (
              <div
                onClick={handleNewPatientFromSearch}
                className="px-4 py-3 hover:bg-blue-50 cursor-pointer text-blue-600"
              >
                <div className="flex items-center">
                  <Plus className="w-4 h-4 mr-3" />
                  <span>Create new patient "{searchQuery}"</span>
                </div>
              </div>
            ) : null}
          </div>
        )}
      </div>

      {/* Selected Patient Display */}
      {selectedPatient && (
        <div className="mt-2 p-3 bg-green-50 border border-green-200 rounded-md">
          <div className="flex items-center">
            <User className="w-4 h-4 text-green-600 mr-2" />
            <div>
              <div className="font-medium text-green-800">{selectedPatient.full_name}</div>
              <div className="text-sm text-green-600">{selectedPatient.phone}</div>
            </div>
          </div>
        </div>
      )}

      {error && (
        <p className="text-red-500 text-sm mt-1">{error}</p>
      )}

      {/* New Patient Form Modal */}
      {showNewPatientForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold mb-4">Create New Patient</h3>
            
            <form onSubmit={handleCreateNewPatient} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  value={newPatient.fullName}
                  onChange={(e) => setNewPatient(prev => ({ ...prev, fullName: e.target.value }))}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  value={newPatient.phone}
                  onChange={(e) => setNewPatient(prev => ({ ...prev, phone: e.target.value }))}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email (Optional)
                </label>
                <input
                  type="email"
                  value={newPatient.email}
                  onChange={(e) => setNewPatient(prev => ({ ...prev, email: e.target.value }))}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowNewPatientForm(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700"
                >
                  Create Patient
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default PatientSearch;
