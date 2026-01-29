// src/pages/admin/workerRelated/ShowWorkers.jsx
import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Paper,
  Table,
  TableBody,
  TableContainer,
  TableHead,
  Button,
  Box,
  IconButton,
  useMediaQuery,
  TextField,
  InputAdornment,
  Chip,
  Alert,
  Snackbar,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import PersonRemoveIcon from '@mui/icons-material/PersonRemove';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import BadgeIcon from '@mui/icons-material/Badge';
import { StyledTableCell, StyledTableRow } from '../../../components/styles';
import { BlueButton, GreenButton } from '../../../components/buttonStyles';
import SpeedDialTemplate from '../../../components/SpeedDialTemplate';
import Popup from '../../../components/Popup';
import Typography from '@mui/material/Typography';
import styled from 'styled-components';

const ShowWorkers = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [snack, setSnack] = useState({ open: false, message: '', severity: 'success' });
  const navigate = useNavigate();
  const location = useLocation();
  const isMobile = useMediaQuery('(max-width: 768px)');
  const { currentUser } = useSelector((state) => state.user);

  const [showPopup, setShowPopup] = useState(false);
  const [message, setMessage] = useState('');

  // Show success message from location state
  useEffect(() => {
    if (location.state?.successMessage) {
      setSnack({
        open: true,
        message: location.state.successMessage,
        severity: 'success',
      });
      // Clear the state
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  // Fetch workers
  useEffect(() => {
    const fetchWorkers = async () => {
      if (!currentUser?._id) return;

      setLoading(true);
      try {
        const response = await fetch(
          `${process.env.REACT_APP_BASE_URL}/Workers/${currentUser._id}`
        );
        const data = await response.json();

        if (data && !data.message) {
          setWorkers(data);
        } else {
          setWorkers([]);
        }
      } catch (error) {
        console.error('Error fetching workers:', error);
        setMessage('Failed to load workers');
        setShowPopup(true);
        setWorkers([]);
      } finally {
        setLoading(false);
      }
    };

    fetchWorkers();
  }, [currentUser?._id]);

  const deleteHandler = async (workerId) => {
    if (!window.confirm('Are you sure you want to delete this worker?')) {
      return;
    }

    try {
      const response = await fetch(
        `${process.env.REACT_APP_BASE_URL}/deleteWorker/${workerId}`,
        {
          method: 'DELETE',
        }
      );

      if (response.ok) {
        setWorkers(workers.filter((w) => w._id !== workerId));
        setSnack({
          open: true,
          message: 'Worker deleted successfully',
          severity: 'success',
        });
      } else {
        setMessage('Failed to delete worker');
        setShowPopup(true);
      }
    } catch (error) {
      console.error('Error deleting worker:', error);
      setMessage('Failed to delete worker');
      setShowPopup(true);
    }
  };

  const deleteAllHandler = async () => {
    if (!window.confirm('Are you sure you want to delete ALL workers? This cannot be undone!')) {
      return;
    }

    try {
      const response = await fetch(
        `${process.env.REACT_APP_BASE_URL}/deleteWorkers/${currentUser._id}`,
        {
          method: 'DELETE',
        }
      );

      if (response.ok) {
        setWorkers([]);
        setSnack({
          open: true,
          message: 'All workers deleted successfully',
          severity: 'success',
        });
      } else {
        setMessage('Failed to delete workers');
        setShowPopup(true);
      }
    } catch (error) {
      console.error('Error deleting workers:', error);
      setMessage('Failed to delete workers');
      setShowPopup(true);
    }
  };

  const columns = [
    { id: 'name', label: 'Name', minWidth: isMobile ? 80 : 170 },
    { id: 'role', label: 'Role', minWidth: isMobile ? 60 : 100 },
    { id: 'phoneNumber', label: 'Phone', minWidth: isMobile ? 80 : 120 },
    { id: 'salary', label: 'Monthly Salary', minWidth: isMobile ? 80 : 120 },
  ];

  const rows = workers.map((worker) => ({
    name: worker.name || '—',
    role: worker.role || '—',
    phoneNumber: worker.phoneNumber || '—',
    salary: worker.monthlySalary ? `Rs. ${worker.monthlySalary.toLocaleString()}` : '—',
    id: worker._id,
  }));

  // Filter rows according to search term
  const filteredRows = rows.filter(
    (row) =>
      row.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      row.role.toLowerCase().includes(searchTerm.toLowerCase()) ||
      row.phoneNumber.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getRoleColor = (role) => {
    switch (role?.toLowerCase()) {
      case 'guard':
        return '#1976d2';
      case 'maid':
        return '#9c27b0';
      case 'janitor':
        return '#2e7d32';
      case 'driver':
        return '#ed6c02';
      case 'peon':
        return '#d32f2f';
      case 'cook':
        return '#0288d1';
      case 'cleaner':
        return '#7b1fa2';
      default:
        return '#616161';
    }
  };

  const actions = [
    {
      icon: <PersonAddIcon color="#2a7bcb" />,
      name: 'Add Worker',
      action: () => navigate('/Admin/workers/add'),
    },
    {
      icon: <DeleteIcon color="error" />,
      name: 'Delete All Workers',
      action: deleteAllHandler,
    },
  ];

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px' }}>
        <Typography>Loading workers...</Typography>
      </Box>
    );
  }

  return (
    <Paper sx={{ width: '100%', overflow: 'hidden', p: 2 }}>
      {/* Search Filter */}
      <Box sx={{ mb: 2 }}>
        <TextField
          size="large"
          variant="outlined"
          placeholder="Search by name, role or phone..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon />
              </InputAdornment>
            ),
          }}
          sx={{ width: '100%' }}
        />
      </Box>

      {/* Total workers found */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="body2" color="text.secondary">
          {filteredRows.length} Worker(s) found
        </Typography>
        <Button
          variant="contained"
          startIcon={<PersonAddIcon />}
          onClick={() => navigate('/Admin/workers/add')}
          sx={{ backgroundColor: '#1976d2', '&:hover': { backgroundColor: '#116dcac0' } }}
        >
          Add Worker
        </Button>
      </Box>

      <TableContainer sx={{ overflowX: 'auto' }}>
        <Table
          stickyHeader
          aria-label="workers table"
          sx={{ minWidth: { xs: 'auto', sm: 650 } }}
        >
          <TableHead>
            <StyledTableRow>
              {columns.map((column) => (
                <StyledTableCell
                  key={column.id}
                  align={column.align}
                  sx={{
                    minWidth: column.minWidth,
                    fontSize: { xs: '0.75rem', sm: '0.875rem' },
                    padding: { xs: '8px 4px', sm: '16px' },
                  }}
                >
                  {column.label}
                </StyledTableCell>
              ))}
              <StyledTableCell
                align="center"
                sx={{
                  minWidth: { xs: 150, sm: 300 },
                  fontSize: { xs: '0.75rem', sm: '0.875rem' },
                  padding: { xs: '8px 4px', sm: '16px' },
                }}
              >
                Actions
              </StyledTableCell>
            </StyledTableRow>
          </TableHead>
          <TableBody>
            {filteredRows.length === 0 ? (
              <StyledTableRow>
                <StyledTableCell colSpan={columns.length + 1} align="center" sx={{ py: 8 }}>
                  <BadgeIcon sx={{ fontSize: 64, color: '#bdbdbd', mb: 2 }} />
                  <Typography variant="h6" color="text.secondary">
                    {searchTerm ? 'No workers match your search' : 'No workers found'}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                    {searchTerm
                      ? 'Try adjusting your search'
                      : 'Click "Add Worker" to create your first worker'}
                  </Typography>
                </StyledTableCell>
              </StyledTableRow>
            ) : (
              filteredRows.map((row) => (
                <StyledTableRow hover role="checkbox" tabIndex={-1} key={row.id}>
                  {columns.map((column) => {
                    const value = row[column.id];

                    if (column.id === 'role') {
                      return (
                        <StyledTableCell
                          key={column.id}
                          align={column.align}
                          sx={{
                            fontSize: { xs: '0.7rem', sm: '0.875rem' },
                            padding: { xs: '8px 4px', sm: '16px' },
                          }}
                        >
                          <Chip
                            label={value}
                            size="small"
                            sx={{
                              backgroundColor: getRoleColor(value) + '20',
                              color: getRoleColor(value),
                              fontWeight: 500,
                              textTransform: 'capitalize',
                            }}
                          />
                        </StyledTableCell>
                      );
                    }

                    return (
                      <StyledTableCell
                        key={column.id}
                        align={column.align}
                        sx={{
                          fontSize: { xs: '0.7rem', sm: '0.875rem' },
                          padding: { xs: '8px 4px', sm: '16px' },
                          whiteSpace: 'normal',
                          wordWrap: 'break-word',
                        }}
                      >
                        {value}
                      </StyledTableCell>
                    );
                  })}
                  <StyledTableCell
                    align="center"
                    sx={{
                      padding: { xs: '8px 4px', sm: '16px' },
                    }}
                  >
                    <ActionsContainer isMobile={isMobile}>
                      <IconButton
                        onClick={() => deleteHandler(row.id)}
                        size={isMobile ? 'small' : 'medium'}
                      >
                        <PersonRemoveIcon
                          color="error"
                          fontSize={isMobile ? 'small' : 'medium'}
                        />
                      </IconButton>
                      <BlueButton
                        variant="contained"
                        onClick={() => navigate(`/Admin/workers/worker/${row.id}`)}
                        sx={{
                          fontSize: { xs: '0.65rem', sm: '0.875rem' },
                          padding: { xs: '4px 8px', sm: '6px 16px' },
                          minWidth: { xs: '50px', sm: 'auto' },
                        }}
                      >
                        View
                      </BlueButton>
                      <GreenButton
                        variant="contained"
                        onClick={() => navigate(`/Admin/workers/edit/${row.id}`)}
                        sx={{
                          fontSize: { xs: '0.6rem', sm: '0.875rem' },
                          padding: { xs: '4px 6px', sm: '6px 16px' },
                          minWidth: { xs: '50px', sm: 'auto' },
                        }}
                      >
                        <EditIcon fontSize="small" sx={{ mr: 0.5 }} />
                        Edit
                      </GreenButton>
                    </ActionsContainer>
                  </StyledTableCell>
                </StyledTableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <SpeedDialTemplate actions={actions} />
      <Popup message={message} setShowPopup={setShowPopup} showPopup={showPopup} />

      {/* Success Snackbar */}
      <Snackbar
        open={snack.open}
        autoHideDuration={4000}
        onClose={() => setSnack({ ...snack, open: false })}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert
          onClose={() => setSnack({ ...snack, open: false })}
          severity={snack.severity}
          sx={{ width: '100%' }}
        >
          {snack.message}
        </Alert>
      </Snackbar>
    </Paper>
  );
};

export default ShowWorkers;

const ActionsContainer = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: ${(props) => (props.isMobile ? '0.3rem' : '0.5rem')};
  flex-wrap: nowrap;
  width: 100%;
`;