// src/pages/finance/TeacherSalaries.jsx
import React, { useState, useEffect, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import axios from "axios";
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  CircularProgress,
  Snackbar,
  TextField,
  Divider,
  Avatar,
  Chip,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  OutlinedInput,
  InputAdornment,
} from "@mui/material";
import PaidIcon from "@mui/icons-material/Paid";
import PendingIcon from "@mui/icons-material/Pending";
import AccountBalanceIcon from "@mui/icons-material/AccountBalance";
import GroupsIcon from "@mui/icons-material/Groups";
import SearchIcon from "@mui/icons-material/Search";

const BASE_URL = process.env.REACT_APP_BASE_URL || '';

/* ===================== MONTH HELPERS ===================== */

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const parseMonthYear = (monthYear) => {
  const [month, year] = monthYear.split(" ");
  return new Date(Number(year), MONTH_NAMES.indexOf(month), 1);
};

const formatMonthYear = (date) => {
  return `${MONTH_NAMES[date.getMonth()]} ${date.getFullYear()}`;
};

/* ========================================================= */

const TeacherSalaries = () => {
  const dispatch = useDispatch();
  const { currentUser } = useSelector((state) => state.user);

  const [teachers, setTeachers] = useState([]);
  const [salaryData, setSalaryData] = useState({});
  const [loading, setLoading] = useState(false);
  const [snack, setSnack] = useState({ open: false, message: "" });
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [monthFilter, setMonthFilter] = useState("");

  const getAdminID = () => {
    if (currentUser?.adminID) return currentUser.adminID;
    if (currentUser?._id) return currentUser._id;

    const userInfo = JSON.parse(localStorage.getItem("userInfo") || "{}");
    if (userInfo?.adminID) return userInfo.adminID;
    if (userInfo?._id) return userInfo._id;
    if (userInfo?.user?.adminID) return userInfo.user.adminID;
    if (userInfo?.user?._id) return userInfo.user._id;

    return null;
  };

  const adminID = getAdminID();

  // Get current month
  const getCurrentMonthYear = () => {
    const now = new Date();
    return formatMonthYear(now);
  };

  // Fetch teachers from backend
  useEffect(() => {
    const fetchTeachers = async () => {
      if (!adminID) {
        setSnack({ open: true, message: "Admin ID not found. Please log in again." });
        return;
      }

      setLoading(true);
      try {
        const response = await axios.get(`${BASE_URL}/Teachers/${adminID}`);
        
        if (response.data && !response.data.message) {
          setTeachers(response.data);
          console.log("✅ Teachers loaded:", response.data.length);
        } else {
          setTeachers([]);
          console.log("ℹ️ No teachers found");
        }
      } catch (error) {
        console.error("❌ Error fetching teachers:", error);
        setSnack({ open: true, message: "Failed to load teachers" });
        setTeachers([]);
      } finally {
        setLoading(false);
      }
    };

    fetchTeachers();
  }, [adminID]);

  // Load salary data from localStorage
  useEffect(() => {
    const savedData = localStorage.getItem("teacherSalaryData");
    if (savedData) {
      try {
        setSalaryData(JSON.parse(savedData));
      } catch (error) {
        console.error("Error loading salary data:", error);
      }
    }
  }, []);

  // Save salary data to localStorage
  useEffect(() => {
    if (Object.keys(salaryData).length > 0) {
      localStorage.setItem("teacherSalaryData", JSON.stringify(salaryData));
    }
  }, [salaryData]);

  /* ===================== SMART MONTH LOGIC ===================== */

  const firstSalaryMonth = useMemo(() => {
    const months = Object.values(salaryData)
      .map(d => d?.month)
      .filter(Boolean);

    if (!months.length) {
      // If no salary data exists, start from current month
      return getCurrentMonthYear();
    }

    const earliest = months
      .map(parseMonthYear)
      .sort((a, b) => a - b)[0];

    return formatMonthYear(earliest);
  }, [salaryData]);

  const monthOptions = useMemo(() => {
    const startDate = parseMonthYear(firstSalaryMonth);
    const currentMonthYear = getCurrentMonthYear();
    const list = [];

    // Generate 8 months starting from the earliest salary month
    for (let i = 0; i < 8; i++) {
      const d = new Date(startDate);
      d.setMonth(d.getMonth() + i);
      const monthYear = formatMonthYear(d);
      const isCurrent = monthYear === currentMonthYear;
      list.push({ value: monthYear, isCurrent });
    }

    return list;
  }, [firstSalaryMonth]);

  // Set initial month filter
  useEffect(() => {
    if (!monthFilter && monthOptions.length) {
      setMonthFilter(monthOptions[0].value);
    }
  }, [monthOptions, monthFilter]);

  const getSalaryKey = (teacherId, month) => `${teacherId}_${month}`;

  const handleSalaryChange = (teacherId, value) => {
    const key = getSalaryKey(teacherId, monthFilter);
    setSalaryData(prev => ({
      ...prev,
      [key]: {
        ...prev[key],
        amount: value,
        teacherId,
        month: monthFilter,
        status: prev[key]?.status || "Unpaid"
      }
    }));
  };

  const handleStatusChange = async (teacherId, status) => {
    const key = getSalaryKey(teacherId, monthFilter);
    const currentData = salaryData[key];

    if (!currentData?.amount || parseFloat(currentData.amount) <= 0) {
      setSnack({ open: true, message: "Please enter salary amount first" });
      return;
    }

    setSalaryData(prev => ({
      ...prev,
      [key]: {
        ...prev[key],
        status,
        paymentDate: status === "Paid" ? new Date().toISOString() : null
      }
    }));

    setSnack({ 
      open: true, 
      message: `Salary marked as ${status}` 
    });
  };

  const filteredTeachers = useMemo(() => {
    if (!teachers.length) return [];

    return teachers.filter(teacher => {
      const searchMatch = search
        ? teacher.name?.toLowerCase().includes(search.toLowerCase()) ||
          teacher.email?.toLowerCase().includes(search.toLowerCase())
        : true;

      const key = getSalaryKey(teacher._id, monthFilter);
      const status = salaryData[key]?.status || "Unpaid";
      const statusMatch = filterStatus ? status === filterStatus : true;

      return searchMatch && statusMatch;
    });
  }, [teachers, search, filterStatus, monthFilter, salaryData]);

  const computedSummary = useMemo(() => {
    let totalTeachers = teachers.length;
    let paidCount = 0;
    let unpaidCount = 0;
    let totalAmount = 0;
    let paidAmount = 0;

    teachers.forEach(teacher => {
      const key = getSalaryKey(teacher._id, monthFilter);
      const data = salaryData[key];

      if (data?.amount) {
        totalAmount += parseFloat(data.amount);
        
        if (data.status === "Paid") {
          paidCount++;
          paidAmount += parseFloat(data.amount);
        } else {
          unpaidCount++;
        }
      }
    });

    return { totalTeachers, paidCount, unpaidCount, totalAmount, paidAmount };
  }, [teachers, monthFilter, salaryData]);

  return (
    <Box sx={{ p: 3, backgroundColor: '#f5f5f5', minHeight: '100vh' }}>
      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <Avatar sx={{ bgcolor: '#1976d2', mr: 2, width: 56, height: 56 }}>
            <AccountBalanceIcon />
          </Avatar>
          <Box>
            <Typography variant="h4" fontWeight="bold" color="#1976d2">
              Teacher Salaries
            </Typography>
            <Typography variant="subtitle1" color="text.secondary">
              Manage teacher salary payments and records
            </Typography>
          </Box>
        </Box>
        <Divider />
      </Box>

      {/* Filters */}
      <Card sx={{ mb: 3, backgroundColor: 'white', boxShadow: 1 }}>
        <CardContent>
          <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
            <FormControl size="small" sx={{ minWidth: 180 }}>
              <InputLabel>Month</InputLabel>
              <Select
                label="Month"
                value={monthFilter}
                onChange={(e) => setMonthFilter(e.target.value)}
              >
                {monthOptions.map(({ value, isCurrent }) => (
                  <MenuItem key={value} value={value}>
                    {value} {isCurrent && "(current)"}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl size="small" sx={{ minWidth: 120 }}>
              <InputLabel>Status</InputLabel>
              <Select
                label="Status"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
              >
                <MenuItem value="">All</MenuItem>
                <MenuItem value="Paid">Paid</MenuItem>
                <MenuItem value="Unpaid">Unpaid</MenuItem>
              </Select>
            </FormControl>

            <OutlinedInput
              placeholder="Search teacher..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              size="small"
              sx={{ minWidth: 250 }}
              endAdornment={
                <InputAdornment position="end">
                  <SearchIcon />
                </InputAdornment>
              }
            />
          </Box>
        </CardContent>
      </Card>

      {/* Summary Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ backgroundColor: 'white', borderLeft: '4px solid #1976d2', boxShadow: 1 }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    Total Teachers
                  </Typography>
                  <Typography variant="h4" fontWeight="bold" color="#1976d2">
                    {computedSummary.totalTeachers}
                  </Typography>
                </Box>
                <GroupsIcon sx={{ fontSize: 48, color: '#1976d2', opacity: 0.3 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ backgroundColor: 'white', borderLeft: '4px solid #2e7d32', boxShadow: 1 }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    Paid Salaries
                  </Typography>
                  <Typography variant="h4" fontWeight="bold" color="#2e7d32">
                    {computedSummary.paidCount}
                  </Typography>
                </Box>
                <PaidIcon sx={{ fontSize: 48, color: '#2e7d32', opacity: 0.3 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ backgroundColor: 'white', borderLeft: '4px solid #616161', boxShadow: 1 }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    Unpaid Salaries
                  </Typography>
                  <Typography variant="h4" fontWeight="bold" color="#616161">
                    {computedSummary.unpaidCount}
                  </Typography>
                </Box>
                <PendingIcon sx={{ fontSize: 48, color: '#616161', opacity: 0.3 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ backgroundColor: 'white', borderLeft: '4px solid #ed6c02', boxShadow: 1 }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    Total Amount
                  </Typography>
                  <Typography variant="h4" fontWeight="bold" color="#ed6c02">
                    Rs. {computedSummary.totalAmount.toLocaleString()}
                  </Typography>
                </Box>
                <AccountBalanceIcon sx={{ fontSize: 48, color: '#ed6c02', opacity: 0.3 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Teachers Table */}
      <Card sx={{ boxShadow: 2 }}>
        <CardContent sx={{ p: 0 }}>
          <Box sx={{
            p: 2,
            backgroundColor: '#1976d2',
            color: 'white',
            borderTopLeftRadius: 8,
            borderTopRightRadius: 8
          }}>
            <Typography variant="h6" fontWeight="600">
              Teacher Salary Records {filteredTeachers.length > 0 && `(${filteredTeachers.length})`}
            </Typography>
          </Box>

          <TableContainer>
            <Table>
              <TableHead sx={{ backgroundColor: '#fafafa' }}>
                <TableRow>
                  <TableCell><strong>Teacher Name</strong></TableCell>
                  <TableCell><strong>Email</strong></TableCell>
                  <TableCell><strong>Salary Amount (Rs.)</strong></TableCell>
                  <TableCell><strong>Status</strong></TableCell>
                  <TableCell><strong>Payment Date</strong></TableCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 8 }}>
                      <CircularProgress />
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                        Loading teachers...
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : filteredTeachers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 8 }}>
                      <GroupsIcon sx={{ fontSize: 64, color: '#bdbdbd', mb: 2 }} />
                      <Typography variant="h6" color="text.secondary">
                        No teachers found
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                        {search || filterStatus ? 'Try adjusting your filters' : 'No teachers registered yet'}
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredTeachers.map((teacher) => {
                    const key = getSalaryKey(teacher._id, monthFilter);
                    const data = salaryData[key] || { amount: "", status: "Unpaid" };

                    return (
                      <TableRow
                        key={teacher._id}
                        hover
                        sx={{ '&:last-child td': { borderBottom: 0 } }}
                      >
                        <TableCell>
                          <Typography variant="subtitle2" fontWeight="500">
                            {teacher.name || "—"}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" color="text.secondary">
                            {teacher.email || "—"}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <TextField
                            type="number"
                            value={data.amount}
                            onChange={(e) => handleSalaryChange(teacher._id, e.target.value)}
                            size="small"
                            placeholder="Enter amount"
                            sx={{ width: 150 }}
                            InputProps={{
                              startAdornment: <InputAdornment position="start">Rs.</InputAdornment>,
                            }}
                          />
                        </TableCell>
                        <TableCell>
                          <Select
                            value={data.status}
                            onChange={(e) => handleStatusChange(teacher._id, e.target.value)}
                            size="small"
                            sx={{
                              minWidth: 120,
                              backgroundColor: data.status === "Paid" ? '#e8f5e9' : '#fff3e0',
                              color: data.status === "Paid" ? '#2e7d32' : '#ed6c02'
                            }}
                          >
                            <MenuItem value="Unpaid">
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <PendingIcon fontSize="small" />
                                Unpaid
                              </Box>
                            </MenuItem>
                            <MenuItem value="Paid">
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <PaidIcon fontSize="small" />
                                Paid
                              </Box>
                            </MenuItem>
                          </Select>
                        </TableCell>
                        <TableCell>
                          {data.paymentDate ? (
                            <Chip
                              label={new Date(data.paymentDate).toLocaleDateString()}
                              variant="outlined"
                              color="success"
                              size="small"
                            />
                          ) : (
                            <Typography variant="body2" color="text.secondary">—</Typography>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>

      <Snackbar
        open={snack.open}
        autoHideDuration={4000}
        onClose={() => setSnack({ open: false, message: "" })}
        message={snack.message}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      />
    </Box>
  );
};

export default TeacherSalaries;