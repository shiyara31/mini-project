import React, { useState } from 'react';
import axios from 'axios';
import './App.css';
import { QRCodeSVG } from 'qrcode.react';

import Html5QrcodePlugin from './components/Html5QrcodePlugin';

const API_BASE_URL = 'http://localhost:5000/api';

function App() {
  const [currentView, setCurrentView] = useState('home');
  const [userType, setUserType] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [token, setToken] = useState(null);
  const [message, setMessage] = useState({ type: '', text: '' });

  // Registration Form State
  const [regData, setRegData] = useState({
    name: '',
    email: '',
    password: '',
    licenseId: '',
    phone: '',
    address: '',
    certificate: null
  });

  // Login State
  const [loginData, setLoginData] = useState({
    email: '',
    password: ''
  });

  // Admin Login State
  const [adminLogin, setAdminLogin] = useState({
    username: '',
    password: ''
  });

  // Prescription Form State
  const [prescriptionData, setPrescriptionData] = useState({
    patientName: '',
    patientAge: '',
    patientPhone: '',
    medicines: [{ name: '', dosage: '', frequency: '' }],
    validUntil: '',
    validityDays: 30, // Still kept for backend compatibility
    usageLimit: 3,
    notes: ''
  });

  // Lists
  const [pendingUsers, setPendingUsers] = useState([]);
  const [verifiedUsers, setVerifiedUsers] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [scannedPrescription, setScannedPrescription] = useState(null);
  const [qrCodeInput, setQrCodeInput] = useState('');
  const [showScanner, setShowScanner] = useState(false);

  // Show message helper
  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 5000);
  };

  // Handle Registration
  const handleRegister = async (e) => {
    e.preventDefault();
    try {
      const formData = new FormData();
      formData.append('name', regData.name);
      formData.append('email', regData.email);
      formData.append('password', regData.password);
      formData.append('licenseId', regData.licenseId);
      formData.append('phone', regData.phone);
      formData.append('address', regData.address);
      formData.append('type', userType);
      if (regData.certificate) {
        formData.append('certificate', regData.certificate);
      }

      const response = await axios.post(`${API_BASE_URL}/users/register`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      showMessage('success', response.data.message);
      setRegData({ name: '', email: '', password: '', licenseId: '', phone: '', address: '', certificate: null });
      setCurrentView('home');
    } catch (error) {
      showMessage('error', error.response?.data?.message || 'Registration failed');
    }
  };

  // Handle Login
  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post(`${API_BASE_URL}/users/login`, {
        email: loginData.email,
        password: loginData.password,
        type: userType
      });
      setToken(response.data.data.token);
      setCurrentUser(response.data.data.user);
      showMessage('success', 'Login successful!');
      setCurrentView(userType === 'doctor' ? 'doctor-dashboard' : 'pharmacy-dashboard');
      setLoginData({ email: '', password: '' });

      if (userType === 'doctor') {
        loadDoctorPrescriptions(response.data.data.token);
      }
    } catch (error) {
      showMessage('error', error.response?.data?.message || 'Login failed');
    }
  };

  // Handle Admin Login
  const handleAdminLogin = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post(`${API_BASE_URL}/admin/login`, adminLogin);
      setToken(response.data.data.token);
      showMessage('success', 'Admin login successful!');
      setCurrentView('admin-dashboard');
      setAdminLogin({ username: '', password: '' });
      loadPendingUsers(response.data.data.token);
      loadVerifiedUsers(response.data.data.token);
    } catch (error) {
      showMessage('error', error.response?.data?.message || 'Admin login failed');
    }
  };

  // Load Pending Users
  const loadPendingUsers = async (authToken) => {
    try {
      const response = await axios.get(`${API_BASE_URL}/admin/pending-users`, {
        headers: { Authorization: `Bearer ${authToken || token}` }
      });
      setPendingUsers(response.data.data);
    } catch (error) {
      showMessage('error', 'Failed to load pending users');
    }
  };

  // Load Verified Users
  const loadVerifiedUsers = async (authToken) => {
    try {
      const response = await axios.get(`${API_BASE_URL}/admin/verified-users`, {
        headers: { Authorization: `Bearer ${authToken || token}` }
      });
      setVerifiedUsers(response.data.data);
    } catch (error) {
      showMessage('error', 'Failed to load verified users');
    }
  };

  // Approve User
  const approveUser = async (userId) => {
    try {
      const response = await axios.put(
        `${API_BASE_URL}/admin/approve/${userId}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      showMessage('success', response.data.message);
      loadPendingUsers();
      loadVerifiedUsers();
    } catch (error) {
      showMessage('error', 'Failed to approve user');
    }
  };

  // Reject User
  const rejectUser = async (userId) => {
    try {
      const response = await axios.put(
        `${API_BASE_URL}/admin/reject/${userId}`,
        { reason: 'Invalid credentials' },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      showMessage('success', response.data.message);
      loadPendingUsers();
    } catch (error) {
      showMessage('error', 'Failed to reject user');
    }
  };

  // Create Prescription
  const handleCreatePrescription = async (e) => {
    e.preventDefault();
    try {
      // Calculate validityDays from validUntil if selected, else default to 30
      let calculatedValidityDays = 30;
      if (prescriptionData.validUntil) {
        const today = new Date();
        const validUntilDate = new Date(prescriptionData.validUntil);
        const diffTime = Math.abs(validUntilDate - today);
        calculatedValidityDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      }

      const response = await axios.post(
        `${API_BASE_URL}/prescriptions/create`,
        { ...prescriptionData, validityDays: calculatedValidityDays },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      showMessage('success', 'Prescription created successfully!');
      setPrescriptionData({
        patientName: '',
        patientAge: '',
        patientPhone: '',
        medicines: [{ name: '', dosage: '', frequency: '' }],
        validUntil: '',
        validityDays: 30,
        usageLimit: 3,
        notes: ''
      });
      loadDoctorPrescriptions();
    } catch (error) {
      showMessage('error', error.response?.data?.message || 'Failed to create prescription');
    }
  };

  // Load Doctor Prescriptions
  const loadDoctorPrescriptions = async (authToken) => {
    try {
      const response = await axios.get(`${API_BASE_URL}/prescriptions/my-prescriptions`, {
        headers: { Authorization: `Bearer ${authToken || token}` }
      });
      setPrescriptions(response.data.data);
    } catch (error) {
      showMessage('error', 'Failed to load prescriptions');
    }
  };

  // Scan QR Code
  const handleScanQR = async () => {
    if (!qrCodeInput.trim()) {
      showMessage('error', 'Please enter QR code');
      return;
    }
    try {
      const response = await axios.get(
        `${API_BASE_URL}/prescriptions/scan/${qrCodeInput}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setScannedPrescription(response.data.data);
      showMessage('success', 'Prescription scanned successfully!');
    } catch (error) {
      showMessage('error', error.response?.data?.message || 'Failed to scan prescription');
      setScannedPrescription(null);
    }
  };

  // Handle Camera Scan
  const handleCameraScan = (decodedText) => {
    if (decodedText) {
      setQrCodeInput(decodedText);
      setShowScanner(false);
      showMessage('success', 'QR Code detected!');
    }
  };

  const handleCameraError = (err) => {
    console.error(err);
    showMessage('error', 'Camera access failed');
  };

  // Dispense Prescription
  const handleDispense = async () => {
    if (!scannedPrescription) return;
    try {
      await axios.post(
        `${API_BASE_URL}/prescriptions/dispense/${scannedPrescription.qr_code}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      showMessage('success', 'Prescription dispensed successfully!');
      setScannedPrescription(null);
      setQrCodeInput('');
    } catch (error) {
      showMessage('error', error.response?.data?.message || 'Failed to dispense prescription');
    }
  };

  // Add Medicine Field
  const addMedicineField = () => {
    setPrescriptionData({
      ...prescriptionData,
      medicines: [...prescriptionData.medicines, { name: '', dosage: '', frequency: '' }]
    });
  };

  // Handle Print
  const handlePrint = () => {
    window.print();
  };

  // Update Medicine
  const updateMedicine = (index, field, value) => {
    const newMedicines = [...prescriptionData.medicines];
    newMedicines[index][field] = value;
    setPrescriptionData({ ...prescriptionData, medicines: newMedicines });
  };

  // Logout
  const handleLogout = () => {
    setCurrentUser(null);
    setToken(null);
    setCurrentView('home');
    setPrescriptions([]);
    setScannedPrescription(null);
    showMessage('success', 'Logged out successfully');
  };

  return (
    <div className="App">
      {message.text && (
        <div className={`message-banner ${message.type}`}>
          {message.text}
        </div>
      )}

      {currentView === 'home' && (
        <div className="home-container">
          <div className="header">
            <h1>🏥 MedChain</h1>
            <p>Blockchain-Based Prescription Tracking System</p>
          </div>
          <div className="portal-grid">
            <div className="portal-card doctor" onClick={() => {
              setUserType('doctor');
              setCurrentView('portal-select');
            }}>
              <div className="icon">👨‍⚕️</div>
              <h2>Doctor Portal</h2>
              <p>Manage prescriptions</p>
            </div>
            <div className="portal-card pharmacy" onClick={() => {
              setUserType('pharmacy');
              setCurrentView('portal-select');
            }}>
              <div className="icon">💊</div>
              <h2>Pharmacy Portal</h2>
              <p>Scan & verify prescriptions</p>
            </div>
            <div className="portal-card admin" onClick={() => setCurrentView('admin-login')}>
              <div className="icon">🛡️</div>
              <h2>Admin Portal</h2>
              <p>Verify registrations</p>
            </div>
          </div>
        </div>
      )}

      {currentView === 'portal-select' && (
        <div className="form-container">
          <button className="back-btn" onClick={() => setCurrentView('home')}>← Back</button>
          <h2>{userType === 'doctor' ? '👨‍⚕️ Doctor' : '💊 Pharmacy'} Portal</h2>
          <div className="button-group">
            <button className="btn-primary" onClick={() => setCurrentView('login')}>Login</button>
            <button className="btn-secondary" onClick={() => setCurrentView('register')}>Register</button>
          </div>
        </div>
      )}

      {currentView === 'register' && (
        <div className="form-container">
          <button className="back-btn" onClick={() => setCurrentView('portal-select')}>← Back</button>
          <h2>Register as {userType === 'doctor' ? 'Doctor' : 'Pharmacy'}</h2>
          <form onSubmit={handleRegister}>
            <input type="text" placeholder="Full Name" value={regData.name} onChange={(e) => setRegData({ ...regData, name: e.target.value })} required />
            <input type="email" placeholder="Email" value={regData.email} onChange={(e) => setRegData({ ...regData, email: e.target.value })} required />
            <input type="password" placeholder="Password" value={regData.password} onChange={(e) => setRegData({ ...regData, password: e.target.value })} required />
            <input type="text" placeholder="License ID" value={regData.licenseId} onChange={(e) => setRegData({ ...regData, licenseId: e.target.value })} required />
            <input type="tel" placeholder="Phone" value={regData.phone} onChange={(e) => setRegData({ ...regData, phone: e.target.value })} required />
            <textarea placeholder="Address" value={regData.address} onChange={(e) => setRegData({ ...regData, address: e.target.value })} required />
            <div className="file-input-group">
              <label>Upload Certificate/License Document:</label>
              <input
                type="file"
                accept=".pdf,image/*"
                onChange={(e) => setRegData({ ...regData, certificate: e.target.files[0] })}
                required
              />
            </div>
            <button type="submit" className="btn-primary">Submit Registration</button>
          </form>
        </div>
      )}

      {currentView === 'login' && (
        <div className="form-container">
          <button className="back-btn" onClick={() => setCurrentView('portal-select')}>← Back</button>
          <h2>Login as {userType === 'doctor' ? 'Doctor' : 'Pharmacy'}</h2>
          <form onSubmit={handleLogin}>
            <input type="email" placeholder="Email" value={loginData.email} onChange={(e) => setLoginData({ ...loginData, email: e.target.value })} required />
            <input type="password" placeholder="Password" value={loginData.password} onChange={(e) => setLoginData({ ...loginData, password: e.target.value })} required />
            <button type="submit" className="btn-primary">Login</button>
          </form>
        </div>
      )}

      {currentView === 'admin-login' && (
        <div className="form-container">
          <button className="back-btn" onClick={() => setCurrentView('home')}>← Back</button>
          <h2>🛡️ Admin Login</h2>
          <form onSubmit={handleAdminLogin}>
            <input type="text" placeholder="Username" value={adminLogin.username} onChange={(e) => setAdminLogin({ ...adminLogin, username: e.target.value })} required />
            <input type="password" placeholder="Password" value={adminLogin.password} onChange={(e) => setAdminLogin({ ...adminLogin, password: e.target.value })} required />
            <button type="submit" className="btn-primary">Login</button>
          </form>
        </div>
      )}

      {currentView === 'admin-dashboard' && (
        <div className="dashboard-container">
          <div className="dashboard-header">
            <h2>🛡️ Admin Dashboard</h2>
            <button className="btn-logout" onClick={handleLogout}>Logout</button>
          </div>
          <div className="admin-section">
            <h3>Pending Approvals ({pendingUsers.length})</h3>
            {pendingUsers.length === 0 ? (
              <p className="empty-state">No pending registrations</p>
            ) : (
              <div className="user-list">
                {pendingUsers.map(user => (
                  <div key={user.id} className="user-card">
                    <div className="user-info">
                      <h4>{user.name}</h4>
                      <span className="badge">{user.type}</span>
                      <p>📧 {user.email}</p>
                      <p>🆔 {user.license_id}</p>
                      <p>📞 {user.phone}</p>
                      {user.certificate_path && (
                        <a
                          href={`http://localhost:5000/${user.certificate_path.replace(/\\/g, '/')}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="view-cert-link"
                        >
                          📄 View Certificate
                        </a>
                      )}
                    </div>
                    <div className="user-actions">
                      <button className="btn-approve" onClick={() => approveUser(user.id)}>✓ Approve</button>
                      <button className="btn-reject" onClick={() => rejectUser(user.id)}>✗ Reject</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="admin-section">
            <h3>Verified Users ({verifiedUsers.length})</h3>
            <div className="verified-list">
              {verifiedUsers.map(user => (
                <div key={user.id} className="verified-item">
                  <span>{user.name}</span>
                  <span className="badge">{user.type}</span>
                  <span className="status-verified">✓ Verified</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {currentView === 'doctor-dashboard' && (
        <div className="dashboard-container">
          <div className="dashboard-header">
            <div>
              <h2>👨‍⚕️ Welcome, Dr. {currentUser?.name}</h2>
              <p>License: {currentUser?.licenseId}</p>
            </div>
            <button className="btn-logout" onClick={handleLogout}>Logout</button>
          </div>
          <div className="doctor-grid">
            <div className="prescription-form">
              <h3>Create New Prescription</h3>
              <form onSubmit={handleCreatePrescription}>
                <div className="form-row">
                  <input type="text" placeholder="Patient Name" value={prescriptionData.patientName} onChange={(e) => setPrescriptionData({ ...prescriptionData, patientName: e.target.value })} required />
                  <input type="number" placeholder="Age" value={prescriptionData.patientAge} onChange={(e) => setPrescriptionData({ ...prescriptionData, patientAge: e.target.value })} required />
                </div>
                <input type="tel" placeholder="Phone" value={prescriptionData.patientPhone} onChange={(e) => setPrescriptionData({ ...prescriptionData, patientPhone: e.target.value })} required />

                {prescriptionData.medicines.map((med, idx) => (
                  <div key={idx} className="medicine-group">
                    <label>Medicine {idx + 1}</label>
                    <input type="text" placeholder="Medicine name" value={med.name} onChange={(e) => updateMedicine(idx, 'name', e.target.value)} required />
                    <div className="form-row">
                      <input type="text" placeholder="Dosage" value={med.dosage} onChange={(e) => updateMedicine(idx, 'dosage', e.target.value)} required />
                      <input type="text" placeholder="Frequency" value={med.frequency} onChange={(e) => updateMedicine(idx, 'frequency', e.target.value)} required />
                    </div>
                  </div>
                ))}

                <button type="button" className="btn-add" onClick={addMedicineField}>+ Add Medicine</button>

                <div className="form-row">
                  <div className="date-input-group">
                    <label style={{ display: 'block', marginBottom: '5px', color: '#666' }}>Valid Until:</label>
                    <input
                      type="date"
                      value={prescriptionData.validUntil}
                      onChange={(e) => setPrescriptionData({ ...prescriptionData, validUntil: e.target.value })}
                      min={new Date().toISOString().split('T')[0]}
                      required
                    />
                  </div>
                  <div className="usage-input-group">
                    <label style={{ display: 'block', marginBottom: '5px', color: '#666' }}>Max Uses:</label>
                    <input type="number" placeholder="Max Uses" value={prescriptionData.usageLimit} onChange={(e) => setPrescriptionData({ ...prescriptionData, usageLimit: parseInt(e.target.value) })} required />
                  </div>
                </div>

                <textarea placeholder="Notes" value={prescriptionData.notes} onChange={(e) => setPrescriptionData({ ...prescriptionData, notes: e.target.value })} />
                <button type="submit" className="btn-primary">Generate Prescription</button>
              </form>
            </div>

            <div className="prescription-list">
              <h3>My Prescriptions</h3>
              {prescriptions.length === 0 ? (
                <p className="empty-state">No prescriptions yet</p>
              ) : (
                <div className="prescriptions">
                  {prescriptions.map(prx => (
                    <div key={prx.id} className="prescription-card">
                      <div className="prx-header">
                        <h4>{prx.patient_name}</h4>
                        <span className="uses-badge">{prx.remaining_uses} uses left</span>
                      </div>
                      <p>Age: {prx.patient_age}</p>
                      <div className="medicines-list" style={{ marginTop: '10px', padding: '10px', background: '#f8f9fa', borderRadius: '8px' }}>
                        <strong>Medicines:</strong>
                        <ul style={{ listStyle: 'none', padding: 0, marginTop: '5px' }}>
                          {prx.medicines && prx.medicines.map((med, idx) => (
                            <li key={idx} style={{ marginBottom: '5px', fontSize: '0.9rem', borderBottom: '1px solid #eee', paddingBottom: '5px' }}>
                              <span style={{ fontWeight: '600' }}>{med.name}</span> <br />
                              <span style={{ color: '#666', fontSize: '0.85rem' }}>Dosage: {med.dosage} | Freq: {med.frequency}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="qr-display" style={{ textAlign: 'center' }}>
                        <small style={{ display: 'block', marginBottom: '10px' }}>QR Code:</small>
                        <div style={{ background: 'white', padding: '10px', display: 'inline-block' }}>
                          <QRCodeSVG value={prx.qr_code} size={128} />
                        </div>
                        <code style={{ display: 'block', marginTop: '5px' }}>{prx.qr_code}</code>
                      </div>
                      <div className="prx-footer" style={{ marginTop: '15px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <small style={{ color: '#666' }}>Valid until: {new Date(prx.expires_at).toLocaleDateString()}</small>
                        <button className="btn-secondary btn-print" onClick={(e) => {
                          e.currentTarget.closest('.prescription-card').classList.add('active-print-view');
                          window.print();
                          e.currentTarget.closest('.prescription-card').classList.remove('active-print-view');
                        }} style={{ padding: '5px 10px', fontSize: '0.9rem' }}>🖨️ Print</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {currentView === 'pharmacy-dashboard' && (
        <div className="dashboard-container">
          <div className="dashboard-header">
            <div>
              <h2>💊 Welcome, {currentUser?.name}</h2>
              <p>License: {currentUser?.licenseId}</p>
            </div>
            <button className="btn-logout" onClick={handleLogout}>Logout</button>
          </div>

          <div className="pharmacy-content">
            <div className="scan-section">
              <h3>Scan Prescription</h3>
              <div className="scan-input">
                <input
                  type="text"
                  placeholder="Enter QR Code"
                  value={qrCodeInput}
                  onChange={(e) => setQrCodeInput(e.target.value)}
                />
                <button className="btn-primary" onClick={handleScanQR}>Scan</button>
                <button
                  className="btn-secondary"
                  onClick={() => setShowScanner(!showScanner)}
                  style={{ whiteSpace: 'nowrap' }}
                >
                  {showScanner ? 'Stop Camera' : '📷 Camera'}
                </button>
              </div>
              {showScanner && (
                <div className="scanner-container" style={{ marginTop: '20px', overflow: 'hidden', borderRadius: '12px', background: '#000' }}>
                  <Html5QrcodePlugin
                    fps={10}
                    qrbox={250}
                    disableFlip={false}
                    qrCodeSuccessCallback={handleCameraScan}
                    qrCodeErrorCallback={handleCameraError}
                  />
                </div>
              )}
            </div>

            {scannedPrescription && (
              <div className="prescription-details">
                <h3>Prescription Details</h3>
                <div className="details-card">
                  <div className="detail-row">
                    <strong>Patient:</strong>
                    <span>{scannedPrescription.patient_name}, {scannedPrescription.patient_age} years</span>
                  </div>
                  <div className="detail-row">
                    <strong>Doctor:</strong>
                    <span>{scannedPrescription.doctor_name}</span>
                  </div>
                  <div className="detail-row">
                    <strong>Phone:</strong>
                    <span>{scannedPrescription.patient_phone}</span>
                  </div>

                  <div className="medicines-section">
                    <strong>Medicines:</strong>
                    {scannedPrescription.medicines.map((med, idx) => (
                      <div key={idx} className="medicine-item">
                        <p><strong>{med.name}</strong></p>
                        <p>Dosage: {med.dosage} | Frequency: {med.frequency}</p>
                      </div>
                    ))}
                  </div>

                  <div className="detail-row">
                    <strong>Remaining Uses:</strong>
                    <span className="highlight">{scannedPrescription.remaining_uses}</span>
                  </div>
                  <div className="detail-row">
                    <strong>Expires:</strong>
                    <span>{new Date(scannedPrescription.expiresAt).toLocaleDateString()}</span>
                  </div>

                  {scannedPrescription.notes && (
                    <div className="notes">
                      <strong>Notes:</strong>
                      <p>{scannedPrescription.notes}</p>
                    </div>
                  )}

                  <button className="btn-dispense" onClick={handleDispense}>
                    Dispense Prescription
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;