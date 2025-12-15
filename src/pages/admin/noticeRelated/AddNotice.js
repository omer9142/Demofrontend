import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { addStuff } from '../../../redux/userRelated/userHandle';
import { underControl } from '../../../redux/userRelated/userSlice';
import { CircularProgress } from '@mui/material';
import Popup from '../../../components/Popup';

const AddNotice = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { status, response, error } = useSelector(state => state.user);
  const { currentUser } = useSelector(state => state.user);

  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [date, setDate] = useState('');
  const adminID = currentUser._id

  const [loader, setLoader] = useState(false);
  const [showPopup, setShowPopup] = useState(false);
  const [message, setMessage] = useState("");

  const fields = { title, details, date, adminID };
  const address = "Notice"

  const submitHandler = (event) => {
    event.preventDefault();
    setLoader(true);
    dispatch(addStuff(fields, address));
  };

  useEffect(() => {
    if (status === 'added') {
      navigate('/Admin/notices');
      dispatch(underControl())
    } else if (status === 'error') {
      setMessage("Network Error")
      setShowPopup(true)
      setLoader(false)
    }
  }, [status, navigate, error, response, dispatch]);

  return (
    <div style={styles.container}>
      <div style={styles.formContainer}>
        <form style={styles.form} onSubmit={submitHandler}>
          <h2 style={styles.title}>Add Notice</h2>
          
          <div style={styles.inputGroup}>
            <label style={styles.label}>Title</label>
            <input 
              style={styles.input} 
              type="text" 
              placeholder="Enter notice title..."
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              required 
            />
          </div>

          <div style={styles.inputGroup}>
            <label style={styles.label}>Details</label>
            <textarea 
              style={{...styles.input, ...styles.textarea}} 
              placeholder="Enter notice details..."
              value={details}
              onChange={(event) => setDetails(event.target.value)}
              required 
              rows={4}
            />
          </div>

          <div style={styles.inputGroup}>
            <label style={styles.label}>Date</label>
            <input 
              style={styles.input} 
              type="date" 
              value={date}
              onChange={(event) => setDate(event.target.value)}
              required 
            />
          </div>

          <button style={styles.button} type="submit" disabled={loader}>
            {loader ? (
              <CircularProgress size={24} color="inherit" />
            ) : (
              'Add Notice'
            )}
          </button>
        </form>
      </div>
      <Popup message={message} setShowPopup={setShowPopup} showPopup={showPopup} />
    </div>
  );
};

const styles = {
  container: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: '100vh',
    padding: '20px',
    backgroundColor: '#f8f9fa'
  },
  formContainer: {
    width: '100%',
    maxWidth: '500px',
    border: '1px solid #e0e0e0',
    borderRadius: '8px',
    padding: '30px',
    backgroundColor: '#ffffff',
    boxShadow: '0 2px 10px rgba(0, 0, 0, 0.05)'
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px'
  },
  title: {
    textAlign: 'center',
    margin: '0 0 20px 0',
    color: '#333',
    fontSize: '24px',
    fontWeight: '500'
  },
  inputGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },
  label: {
    fontSize: '14px',
    fontWeight: '500',
    color: '#555'
  },
  input: {
    padding: '12px',
    border: '1px solid #ddd',
    borderRadius: '4px',
    fontSize: '16px',
    outline: 'none',
    transition: 'border 0.2s',
    fontFamily: 'inherit'
  },
  textarea: {
    resize: 'vertical',
    minHeight: '80px'
  },
  button: {
    padding: '12px',
    backgroundColor: '#1976d2',
    color: 'white',
    border: '1px solid #1565c0',
    borderRadius: '4px',
    fontSize: '16px',
    fontWeight: '500',
    cursor: 'pointer',
    transition: 'background-color 0.2s',
    marginTop: '10px'
  }
};

// Add hover and focus effects
Object.assign(styles.input, {
  ':focus': {
    borderColor: '#1976d2',
    boxShadow: '0 0 0 2px rgba(25, 118, 210, 0.1)'
  }
});

Object.assign(styles.button, {
  ':hover': {
    backgroundColor: '#1565c0'
  },
  ':disabled': {
    backgroundColor: '#90caf9',
    cursor: 'not-allowed'
  }
});

export default AddNotice;