// src/pages/admin/workerRelated/AddWorker.jsx
import styles from './AddWorker.module.css';
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import Popup from '../../../components/Popup';
import { CircularProgress } from '@mui/material';

const AddWorker = () => {
  const navigate = useNavigate();
  const { currentUser } = useSelector((state) => state.user);

  // Form State
  const [name, setName] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [dob, setDob] = useState('');
  const [role, setRole] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [address, setAddress] = useState('');
  const [cnic, setCnic] = useState('');
  const [joiningDate, setJoiningDate] = useState('');
  const [monthlySalary, setMonthlySalary] = useState('');

  const [showPopup, setShowPopup] = useState(false);
  const [message, setMessage] = useState('');
  const [loader, setLoader] = useState(false);

  const adminID = currentUser?._id;

  // Worker role options
  const workerRoles = [
    { value: 'guard', label: 'Guard' },
    { value: 'maid', label: 'Maid' },
    { value: 'janitor', label: 'Janitor' },
    { value: 'driver', label: 'Driver' },
    { value: 'peon', label: 'Peon' },
    { value: 'cook', label: 'Cook' },
    { value: 'cleaner', label: 'Cleaner' },
    { value: 'other', label: 'Other' },
  ];

  const submitHandler = async (event) => {
    event.preventDefault();

    // Validation
    if (!name.trim() || !role) {
      setMessage('Name and Role are required');
      setShowPopup(true);
      return;
    }

    if (phoneNumber && phoneNumber.length < 10) {
      setMessage('Enter a valid phone number');
      setShowPopup(true);
      return;
    }

    if (cnic && cnic.length !== 13) {
      setMessage('CNIC must be 13 digits');
      setShowPopup(true);
      return;
    }

    if (dob) {
      const birthDate = new Date(dob);
      const today = new Date();
      const age = today.getFullYear() - birthDate.getFullYear();
      if (age < 18 || age > 80) {
        setMessage('Enter a valid date of birth (18–80 yrs)');
        setShowPopup(true);
        return;
      }
    }

    if (monthlySalary && parseFloat(monthlySalary) <= 0) {
      setMessage('Monthly salary must be greater than 0');
      setShowPopup(true);
      return;
    }

    setLoader(true);

    const workerData = {
      name: name.trim(),
      fatherName: fatherName.trim(),
      dob,
      role,
      phoneNumber: phoneNumber.trim(),
      emergencyContact: emergencyContact.trim(),
      address: address.trim(),
      cnic: cnic.trim(),
      joiningDate: joiningDate || new Date().toISOString().split('T')[0],
      monthlySalary: monthlySalary ? parseFloat(monthlySalary) : 0,
      school: adminID,
    };

    console.log('Submitting worker data:', workerData);

    try {
      const response = await fetch(`${process.env.REACT_APP_BASE_URL}/WorkerCreate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(workerData),
      });

      const data = await response.json();

      if (response.ok) {
        navigate('/Admin/workers', {
          state: {
            refreshNeeded: true,
            successMessage: 'Worker created successfully!',
          },
        });
      } else {
        setMessage(data.message || 'Failed to create worker');
        setShowPopup(true);
        setLoader(false);
      }
    } catch (error) {
      console.error('Error creating worker:', error);
      setMessage('Network error. Please try again.');
      setShowPopup(true);
      setLoader(false);
    }
  };

  return (
    <>
      <div className={styles.register}>
        <form className={styles.registerForm} onSubmit={submitHandler}>
          <span className={styles.registerTitle}>Add Worker</span>

          {/* Basic Info */}
          <div className={styles.formSection}>
            <h3 className={styles.sectionHeading}>Basic Information</h3>

            <label>Name *</label>
            <input
              className={`${styles.registerInput} ${styles.capitalizeInput}`}
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />

            <label>Father's Name</label>
            <input
              className={`${styles.registerInput} ${styles.capitalizeInput}`}
              type="text"
              value={fatherName}
              onChange={(e) => setFatherName(e.target.value)}
            />

            <label>Date of Birth</label>
            <input
              className={styles.registerInput}
              type="date"
              value={dob}
              onChange={(e) => setDob(e.target.value)}
            />

            <label>CNIC (13 digits)</label>
            <input
              className={styles.registerInput}
              type="text"
              value={cnic}
              onChange={(e) => {
                const value = e.target.value.replace(/\D/g, '');
                if (value.length <= 13) {
                  setCnic(value);
                }
              }}
              placeholder="e.g., 3520212345678"
              maxLength={13}
            />

            <label>Role *</label>
            <select
              className={styles.registerInput}
              value={role}
              onChange={(e) => setRole(e.target.value)}
              required
            >
              <option value="">Select Role</option>
              {workerRoles.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          {/* Employment Info */}
          <div className={styles.formSection}>
            <h3 className={styles.sectionHeading}>Employment Information</h3>

            <label>Joining Date</label>
            <input
              className={styles.registerInput}
              type="date"
              value={joiningDate}
              onChange={(e) => setJoiningDate(e.target.value)}
            />

            <label>Monthly Salary (Rs.)</label>
            <input
              className={styles.registerInput}
              type="number"
              value={monthlySalary}
              onChange={(e) => setMonthlySalary(e.target.value)}
              placeholder="e.g., 25000"
              min="0"
              step="100"
            />
          </div>

          {/* Contact Info */}
          <div className={styles.formSection}>
            <h3 className={styles.sectionHeading}>Contact Information</h3>

            <label>Phone Number</label>
            <input
              className={styles.registerInput}
              type="tel"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="03001234567"
            />

            <label>Emergency Contact</label>
            <input
              className={styles.registerInput}
              type="tel"
              value={emergencyContact}
              onChange={(e) => setEmergencyContact(e.target.value)}
              placeholder="03001234567"
            />

            <label>Address</label>
            <textarea
              className={`${styles.registerInput} ${styles.capitalizeInput}`}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              rows="3"
              placeholder="Enter full address"
            />
          </div>

          <button
            className={styles.registerButton}
            type="submit"
            disabled={loader}
          >
            {loader ? (
              <CircularProgress size={24} color="inherit" />
            ) : (
              'Add Worker'
            )}
          </button>
        </form>
      </div>
      <Popup message={message} setShowPopup={setShowPopup} showPopup={showPopup} />
    </>
  );
};

export default AddWorker;