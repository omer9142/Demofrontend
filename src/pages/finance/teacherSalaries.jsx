// src/pages/finance/TeacherSalaries.jsx
import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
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
  IconButton,
  Tooltip,
} from "@mui/material";
import PaidIcon from "@mui/icons-material/Paid";
import PendingIcon from "@mui/icons-material/Pending";
import AccountBalanceIcon from "@mui/icons-material/AccountBalance";
import GroupsIcon from "@mui/icons-material/Groups";
import SearchIcon from "@mui/icons-material/Search";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import HourglassEmptyIcon from "@mui/icons-material/HourglassEmpty";
import SaveIcon from "@mui/icons-material/Save";
import ClearIcon from "@mui/icons-material/Clear";

// Import Redux actions
import { getAllSalaries, getSalarySummary, createOrUpdateSalary, updateSalaryStatus } from "../../redux/salariesRelated/salariesHandle";

/* ===================== MONTH HELPERS ===================== */

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const formatMonthLabel = (monthYear, isCurrent = false) => {
  const [month, year] = monthYear.split('/').map(Number);
  const label = `${MONTH_NAMES[month - 1]} ${year}`;
  return isCurrent ? `${label} (Current)` : label;
};

/* ========================================================= */

// Custom Salary Input Component
const SalaryInputField = ({ 
  teacherId, 
  currentValue, 
  onSave, 
  disabled,
  localLoading 
}) => {
  const [value, setValue] = useState(currentValue || "");
  const [isChanged, setIsChanged] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    setValue(currentValue || "");
    setIsChanged(false);
  }, [currentValue]);

  const handleChange = (e) => {
    const newValue = e.target.value;
    setValue(newValue);
    setIsChanged(newValue !== currentValue);
  };

  const handleSave = () => {
    if (isChanged && value !== "") {
      onSave(teacherId, value);
      setIsChanged(false);
    }
  };

  const handleCancel = () => {
    setValue(currentValue || "");
    setIsChanged(false);
    if (inputRef.current) {
      inputRef.current.blur();
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleSave();
    } else if (e.key === 'Escape') {
      handleCancel();
    }
  };

  const handleBlur = () => {
    // Auto-save on blur only if value is valid
    if (isChanged && value !== "" && !isNaN(parseFloat(value)) && parseFloat(value) > 0) {
      handleSave();
    } else if (isChanged) {
      // If invalid, revert
      handleCancel();
    }
  };

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      <TextField
        inputRef={inputRef}
        type="number"
        value={value}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        size="small"
        placeholder="Enter amount"
        sx={{ width: 130 }}
        disabled={disabled || localLoading}
        InputProps={{
          startAdornment: <InputAdornment position="start">Rs.</InputAdornment>,
          inputProps: { 
            min: 0, 
            step: "0.01",
            pattern: "[0-9]*[.]?[0-9]*"
          }
        }}
      />
      {isChanged && (
        <>
          <Tooltip title="Save">
            <IconButton
              size="small"
              onClick={handleSave}
              disabled={disabled || localLoading}
              color="primary"
              sx={{ 
                width: 30, 
                height: 30,
                bgcolor: 'primary.main',
                color: 'white',
                '&:hover': { bgcolor: 'primary.dark' }
              }}
            >
              <SaveIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Cancel">
            <IconButton
              size="small"
              onClick={handleCancel}
              disabled={disabled || localLoading}
              color="error"
              sx={{ 
                width: 30, 
                height: 30,
                bgcolor: 'error.main',
                color: 'white',
                '&:hover': { bgcolor: 'error.dark' }
              }}
            >
              <ClearIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </>
      )}
    </Box>
  );
};

const TeacherSalaries = () => {
  const dispatch = useDispatch();
  const { currentUser } = useSelector((state) => state.user);
  const { salariesList, salarySummary, loading, error, response } = useSelector((state) => state.salaries);
  
  // ✅ OPTIMIZATION: Local state for instant updates
  const [localSalaries, setLocalSalaries] = useState([]);
  const [pendingUpdates, setPendingUpdates] = useState(new Set());
  
  // State for teachers and local loading
  const [teachers, setTeachers] = useState([]);
  const [snack, setSnack] = useState({ open: false, message: "", severity: "success" });
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  
  // ✅ SAME LOGIC: Initialize with current month in M/YYYY format
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth() + 1;
    const currentYear = currentDate.getFullYear();
    return `${currentMonth}/${currentYear}`;
  });
  
  const [salaryInputs, setSalaryInputs] = useState({});
  const [localLoading, setLocalLoading] = useState(false);
  const [teachersLoading, setTeachersLoading] = useState(false);
  const [savingTeacherId, setSavingTeacherId] = useState(null);
  const [isInitialLoad, setIsInitialLoad] = useState(true);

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

  // ✅ OPTIMIZATION: Fetch teachers only once on mount
  useEffect(() => {
    const fetchTeachers = async () => {
      if (!adminID) {
        setSnack({ open: true, message: "Admin ID not found. Please log in again.", severity: "error" });
        return;
      }

      setTeachersLoading(true);
      try {
        const response = await fetch(`${process.env.REACT_APP_BASE_URL}/Teachers/${adminID}`);
        const data = await response.json();
        
        if (data && !data.message) {
          setTeachers(data);
          console.log("✅ Teachers loaded:", data.length);
        } else {
          setTeachers([]);
          console.log("ℹ️ No teachers found");
        }
      } catch (error) {
        console.error("❌ Error fetching teachers:", error);
        setSnack({ open: true, message: "Failed to load teachers", severity: "error" });
        setTeachers([]);
      } finally {
        setTeachersLoading(false);
      }
    };

    if (adminID) {
      fetchTeachers();
    }
  }, [adminID]);

  // ✅ OPTIMIZATION: Fetch salaries only once on mount (no filter dependencies)
  useEffect(() => {
    if (adminID) {
      dispatch(getAllSalaries(adminID));
    }
  }, [dispatch, adminID]);

  // ✅ OPTIMIZATION: Sync local state with Redux
  useEffect(() => {
    setLocalSalaries(salariesList);
  }, [salariesList]);

  // ✅ SAME LOGIC: Only set default month on initial load
  useEffect(() => {
    if (!isInitialLoad || localSalaries.length === 0) return;
    setIsInitialLoad(false);
  }, [localSalaries, isInitialLoad]);

  // Show error/response messages from Redux
  useEffect(() => {
    if (error) {
      setSnack({ open: true, message: error, severity: "error" });
    }
    if (response) {
      setSnack({ open: true, message: response, severity: "success" });
    }
  }, [error, response]);

  /* ===================== EXACT SAME MONTH DROPDOWN LOGIC ===================== */

  const monthOptions = useMemo(() => {
    if (localSalaries.length === 0) {
      // Fallback to current month if no salaries
      const currentDate = new Date();
      const currentMonth = currentDate.getMonth() + 1;
      const currentYear = currentDate.getFullYear();
      return [{ value: `${currentMonth}/${currentYear}`, label: formatMonthLabel(`${currentMonth}/${currentYear}`, true) }];
    }

    // Extract all months from salaries
    const monthYears = localSalaries
      .map(salary => {
        if (!salary.month) return null;

        // Parse "January 2025" format to extract month number and year
        const monthNames = [
          "january", "february", "march", "april", "may", "june",
          "july", "august", "september", "october", "november", "december"
        ];

        let monthNum = null;
        let year = null;

        const salaryMonthLower = salary.month.toLowerCase();
        
        // Find month name
        for (let i = 0; i < monthNames.length; i++) {
          if (salaryMonthLower.includes(monthNames[i]) || salaryMonthLower.includes(monthNames[i].substring(0, 3))) {
            monthNum = i + 1;
            break;
          }
        }

        // Extract year
        const yearMatch = salary.month.match(/\b(20\d{2})\b/);
        if (yearMatch) {
          year = parseInt(yearMatch[1]);
        }

        if (monthNum && year) {
          return { month: monthNum, year: year };
        }
        return null;
      })
      .filter(Boolean);

    if (monthYears.length === 0) {
      const currentDate = new Date();
      const currentMonth = currentDate.getMonth() + 1;
      const currentYear = currentDate.getFullYear();
      return [{ value: `${currentMonth}/${currentYear}`, label: formatMonthLabel(`${currentMonth}/${currentYear}`, true) }];
    }

    // Sort to find earliest
    monthYears.sort((a, b) => {
      if (a.year !== b.year) return a.year - b.year;
      return a.month - b.month;
    });

    const earliestMonth = monthYears[0].month;
    const earliestYear = monthYears[0].year;

    const currentDate = new Date();
    const currentMonth = currentDate.getMonth() + 1;
    const currentYear = currentDate.getFullYear();

    // Get unique month/year combinations that exist in the data
    const uniqueMonthYears = new Set();
    monthYears.forEach(my => {
      uniqueMonthYears.add(`${my.month}/${my.year}`);
    });

    const options = [];

    // Generate months from earliest to current + 6 months forward
    let tempMonth = earliestMonth;
    let tempYear = earliestYear;

    while (tempYear < currentYear || (tempYear === currentYear && tempMonth <= currentMonth + 6)) {
      const monthYearValue = `${tempMonth}/${tempYear}`;
      const isCurrent = tempMonth === currentMonth && tempYear === currentYear;

      // Only add months that have data OR are current/future months
      if (uniqueMonthYears.has(monthYearValue) || tempYear > currentYear ||
        (tempYear === currentYear && tempMonth >= currentMonth)) {
        options.push({
          value: monthYearValue,
          label: formatMonthLabel(`${tempMonth}/${tempYear}`, isCurrent)
        });
      }

      tempMonth++;
      if (tempMonth > 12) {
        tempMonth = 1;
        tempYear++;
      }
    }

    return options;
  }, [localSalaries]);

  const getCurrentMonthName = () => {
    if (selectedMonth) {
      const [month, year] = selectedMonth.split('/').map(Number);
      return `${MONTH_NAMES[month - 1]} ${year}`;
    }

    const currentDate = new Date();
    return MONTH_NAMES[currentDate.getMonth()];
  };

  const currentMonthName = getCurrentMonthName();

  // ✅ OPTIMIZATION: Initialize salary inputs from local salaries (client-side filtering)
  useEffect(() => {
    if (localSalaries.length > 0 && teachers.length > 0 && selectedMonth) {
      const [month, year] = selectedMonth.split('/').map(Number);
      const selectedMonthName = `${MONTH_NAMES[month - 1]} ${year}`;
      
      const inputs = {};
      
      // Filter salaries by selected month
      const monthSalaries = localSalaries.filter(salary => {
        if (!salary.month) return false;
        return salary.month.toLowerCase() === selectedMonthName.toLowerCase();
      });

      monthSalaries.forEach(salary => {
        // Handle both populated teacher object and teacher ID string
        const teacherId = salary.teacher?._id || salary.teacher;
        if (teacherId) {
          inputs[teacherId] = {
            amount: salary.amount || "",
            status: salary.status || "unpaid",
            paymentDate: salary.paymentDate || null,
            _id: salary._id
          };
        }
      });

      // Initialize empty inputs for teachers without salary data
      teachers.forEach(teacher => {
        if (!inputs[teacher._id]) {
          inputs[teacher._id] = {
            amount: "",
            status: "unpaid",
            paymentDate: null,
            _id: null
          };
        }
      });

      setSalaryInputs(inputs);
    } else if (teachers.length > 0) {
      // Initialize empty inputs for all teachers
      const inputs = {};
      teachers.forEach(teacher => {
        inputs[teacher._id] = {
          amount: "",
          status: "unpaid",
          paymentDate: null,
          _id: null
        };
      });
      setSalaryInputs(inputs);
    }
  }, [localSalaries, teachers, selectedMonth]);

  /* ===================== OPTIMIZATION: DEBOUNCED SUMMARY ===================== */

  const debouncedRefreshSummary = useCallback(
    (() => {
      let timeoutId;
      return () => {
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => {
          if (selectedMonth) {
            const [month, year] = selectedMonth.split('/').map(Number);
            const selectedMonthName = `${MONTH_NAMES[month - 1]} ${year}`;
            dispatch(getSalarySummary(adminID, selectedMonthName));
          }
        }, 2000);
      };
    })(),
    [dispatch, adminID, selectedMonth]
  );

  /* ===================== HANDLERS WITH OPTIMISTIC UPDATES ===================== */

  const handleSalaryChange = async (teacherId, value) => {
    if (!adminID) {
      setSnack({ open: true, message: "Admin ID not found", severity: "error" });
      return;
    }

    if (!value || parseFloat(value) <= 0) {
      setSnack({ open: true, message: "Please enter a valid amount", severity: "warning" });
      return;
    }

    setSavingTeacherId(teacherId);
    setLocalLoading(true);
    setPendingUpdates(prev => new Set(prev).add(teacherId));

    const [month, year] = selectedMonth.split('/').map(Number);
    const selectedMonthName = `${MONTH_NAMES[month - 1]} ${year}`;

    try {
      // ✅ OPTIMIZATION: Update local state immediately
      setSalaryInputs(prev => ({
        ...prev,
        [teacherId]: {
          ...prev[teacherId],
          amount: value
        }
      }));

      const salaryData = {
        teacher: teacherId,
        month: selectedMonthName,
        amount: parseFloat(value),
        status: "unpaid",
        school: adminID
      };

      // If salary record already exists, include its ID
      if (salaryInputs[teacherId]?._id) {
        salaryData._id = salaryInputs[teacherId]._id;
      }

      const result = await dispatch(createOrUpdateSalary(salaryData));
      
      // Update with real data from backend
      if (result?._id) {
        setSalaryInputs(prev => ({
          ...prev,
          [teacherId]: {
            ...prev[teacherId],
            _id: result._id
          }
        }));
        
        // Refresh salaries list
        await dispatch(getAllSalaries(adminID));
      }

      debouncedRefreshSummary();
    } catch (err) {
      console.error("Failed to save salary:", err);
      // Rollback on error
      setSalaryInputs(prev => ({
        ...prev,
        [teacherId]: {
          ...prev[teacherId],
          amount: salaryInputs[teacherId]?.amount || ""
        }
      }));
      setSnack({ open: true, message: "Failed to save salary", severity: "error" });
    } finally {
      setLocalLoading(false);
      setSavingTeacherId(null);
      setPendingUpdates(prev => {
        const newSet = new Set(prev);
        newSet.delete(teacherId);
        return newSet;
      });
    }
  };

  const handleStatusChange = async (teacherId, status) => {
    const teacherSalary = salaryInputs[teacherId];
    if (!teacherSalary?.amount || parseFloat(teacherSalary.amount) <= 0) {
      setSnack({ open: true, message: "Please enter salary amount first", severity: "warning" });
      return;
    }

    setSavingTeacherId(teacherId);
    setLocalLoading(true);
    setPendingUpdates(prev => new Set(prev).add(teacherId));

    const paymentDate = status === "paid" ? new Date().toISOString() : null;

    try {
      // ✅ OPTIMIZATION: Update local state immediately
      setSalaryInputs(prev => ({
        ...prev,
        [teacherId]: {
          ...prev[teacherId],
          status: status,
          paymentDate: paymentDate
        }
      }));

      const [month, year] = selectedMonth.split('/').map(Number);
      const selectedMonthName = `${MONTH_NAMES[month - 1]} ${year}`;

      const salaryId = teacherSalary._id;
      let result;

      if (salaryId) {
        // Update existing salary
        const statusData = { 
          status,
          paymentDate: paymentDate
        };
        result = await dispatch(updateSalaryStatus(salaryId, statusData));
      } else {
        // Create new salary record
        const salaryData = {
          teacher: teacherId,
          month: selectedMonthName,
          amount: parseFloat(teacherSalary.amount),
          status: status,
          school: adminID,
          paymentDate: paymentDate
        };
        result = await dispatch(createOrUpdateSalary(salaryData));
      }

      // Update with real data
      if (result?._id) {
        setSalaryInputs(prev => ({
          ...prev,
          [teacherId]: {
            ...prev[teacherId],
            _id: result._id
          }
        }));

        // Refresh salaries list
        await dispatch(getAllSalaries(adminID));
      }

      debouncedRefreshSummary();
    } catch (err) {
      console.error("Failed to update status:", err);
      // Rollback on error
      setSalaryInputs(prev => ({
        ...prev,
        [teacherId]: {
          ...prev[teacherId],
          status: teacherSalary.status,
          paymentDate: teacherSalary.paymentDate
        }
      }));
      setSnack({ open: true, message: "Failed to update status", severity: "error" });
    } finally {
      setLocalLoading(false);
      setSavingTeacherId(null);
      setPendingUpdates(prev => {
        const newSet = new Set(prev);
        newSet.delete(teacherId);
        return newSet;
      });
    }
  };

  // ✅ OPTIMIZATION: Client-side filtering (no API calls)
  const filteredTeachers = useMemo(() => {
    if (!teachers.length) return [];

    return teachers.filter(teacher => {
      const searchMatch = search
        ? teacher.name?.toLowerCase().includes(search.toLowerCase()) ||
          teacher.email?.toLowerCase().includes(search.toLowerCase())
        : true;

      const teacherSalary = salaryInputs[teacher._id];
      const status = teacherSalary?.status || "unpaid";
      const statusMatch = filterStatus ? status === filterStatus : true;

      return searchMatch && statusMatch;
    });
  }, [teachers, search, filterStatus, salaryInputs]);

  const computedSummary = useMemo(() => {
    let totalTeachers = teachers.length;
    let paidCount = 0;
    let unpaidCount = 0;
    let totalAmount = 0;
    let paidAmount = 0;

    teachers.forEach(teacher => {
      const teacherSalary = salaryInputs[teacher._id];
      if (teacherSalary?.amount && parseFloat(teacherSalary.amount) > 0) {
        totalAmount += parseFloat(teacherSalary.amount);
        
        if (teacherSalary.status === "paid") {
          paidCount++;
          paidAmount += parseFloat(teacherSalary.amount);
        } else {
          unpaidCount++;
        }
      }
    });

    return { totalTeachers, paidCount, unpaidCount, totalAmount, paidAmount };
  }, [teachers, salaryInputs]);

  const formatDate = (dateString) => {
    if (!dateString) return "";
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch (error) {
      return dateString;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'paid': return { bg: '#e8f5e9', color: '#2e7d32', icon: <CheckCircleIcon fontSize="small" /> };
      case 'unpaid': return { bg: '#fff3e0', color: '#ed6c02', icon: <HourglassEmptyIcon fontSize="small" /> };
      case 'pending': return { bg: '#e3f2fd', color: '#1976d2', icon: <PendingIcon fontSize="small" /> };
      default: return { bg: '#f5f5f5', color: '#616161', icon: <HourglassEmptyIcon fontSize="small" /> };
    }
  };

  const isLoading = loading || localLoading || teachersLoading;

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
            {/* ✅ EXACT SAME DROPDOWN AS FINANCEHOME */}
            <FormControl size="small" sx={{ minWidth: 250 }}>
              <InputLabel>Select Month</InputLabel>
              <Select
                label="Select Month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                disabled={isLoading}
              >
                {monthOptions.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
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
                disabled={isLoading}
              >
                <MenuItem value="">All</MenuItem>
                <MenuItem value="paid">Paid</MenuItem>
                <MenuItem value="unpaid">Unpaid</MenuItem>
                <MenuItem value="pending">Pending</MenuItem>
              </Select>
            </FormControl>

            <OutlinedInput
              placeholder="Search teacher..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              size="small"
              sx={{ minWidth: 250 }}
              disabled={isLoading}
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
          <Card sx={{ 
            backgroundColor: 'white', 
            borderLeft: '4px solid #1976d2', 
            boxShadow: 1,
            height: '100%',
            minHeight: 140
          }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    Total Teachers
                  </Typography>
                  <Typography variant="h4" fontWeight="bold" color="#1976d2">
                    {computedSummary.totalTeachers}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {selectedMonth && currentMonthName}
                  </Typography>
                </Box>
                <GroupsIcon sx={{ fontSize: 48, color: '#1976d2', opacity: 0.3 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ 
            backgroundColor: 'white', 
            borderLeft: '4px solid #2e7d32', 
            boxShadow: 1,
            height: '100%',
            minHeight: 140
          }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    Paid Salaries
                  </Typography>
                  <Typography variant="h4" fontWeight="bold" color="#2e7d32">
                    {computedSummary.paidCount}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Rs. {computedSummary.paidAmount.toLocaleString()}
                  </Typography>
                </Box>
                <PaidIcon sx={{ fontSize: 48, color: '#2e7d32', opacity: 0.3 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ 
            backgroundColor: 'white', 
            borderLeft: '4px solid #616161', 
            boxShadow: 1,
            height: '100%',
            minHeight: 140
          }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    Unpaid Salaries
                  </Typography>
                  <Typography variant="h4" fontWeight="bold" color="#616161">
                    {computedSummary.unpaidCount}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Rs. {(computedSummary.totalAmount - computedSummary.paidAmount).toLocaleString()}
                  </Typography>
                </Box>
                <PendingIcon sx={{ fontSize: 48, color: '#616161', opacity: 0.3 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ 
            backgroundColor: 'white', 
            borderLeft: '4px solid #ed6c02', 
            boxShadow: 1,
            height: '100%',
            minHeight: 140
          }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    Total Amount
                  </Typography>
                  <Typography variant="h4" fontWeight="bold" color="#ed6c02">
                    Rs. {computedSummary.totalAmount.toLocaleString()}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    For {currentMonthName}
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
              Teacher Salary Records {selectedMonth ? `- ${currentMonthName}` : ""} {filteredTeachers.length > 0 && `(${filteredTeachers.length})`}
            </Typography>
            {selectedMonth && (
              <Chip 
                label={`Viewing: ${currentMonthName}`}
                size="small"
                sx={{ backgroundColor: 'rgba(255,255,255,0.2)', color: 'white', mt: 1 }}
              />
            )}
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
                {isLoading && filteredTeachers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 8 }}>
                      <CircularProgress />
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                        Loading data...
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : teachersLoading ? (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 8 }}>
                      <CircularProgress />
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                        Loading teachers...
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : teachers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 8 }}>
                      <GroupsIcon sx={{ fontSize: 64, color: '#bdbdbd', mb: 2 }} />
                      <Typography variant="h6" color="text.secondary">
                        No teachers found
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                        Please add teachers first
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : filteredTeachers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 8 }}>
                      <GroupsIcon sx={{ fontSize: 64, color: '#bdbdbd', mb: 2 }} />
                      <Typography variant="h6" color="text.secondary">
                        No teachers match your filters
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                        {search || filterStatus ? 'Try adjusting your filters' : `No salary records for ${currentMonthName}`}
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredTeachers.map((teacher) => {
                    const teacherSalary = salaryInputs[teacher._id] || { amount: "", status: "unpaid", paymentDate: null };
                    const statusColors = getStatusColor(teacherSalary.status);
                    const isSaving = savingTeacherId === teacher._id;
                    const isPending = pendingUpdates.has(teacher._id);

                    return (
                      <TableRow
                        key={teacher._id}
                        hover
                        sx={{ 
                          '&:last-child td': { borderBottom: 0 },
                          opacity: isPending ? 0.6 : 1,
                          transition: 'opacity 0.3s ease'
                        }}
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
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <SalaryInputField
                              teacherId={teacher._id}
                              currentValue={teacherSalary.amount}
                              onSave={handleSalaryChange}
                              disabled={isSaving || isPending}
                              localLoading={isSaving || isPending}
                            />
                            {(isSaving || isPending) && <CircularProgress size={20} />}
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Select
                            value={teacherSalary.status}
                            onChange={(e) => handleStatusChange(teacher._id, e.target.value)}
                            size="small"
                            disabled={!teacherSalary.amount || isSaving || isPending}
                            sx={{
                              minWidth: 120,
                              backgroundColor: statusColors.bg,
                              color: statusColors.color,
                              '& .MuiSelect-icon': { color: statusColors.color }
                            }}
                          >
                            <MenuItem value="unpaid">
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <HourglassEmptyIcon fontSize="small" />
                                Unpaid
                              </Box>
                            </MenuItem>
                            <MenuItem value="paid">
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <CheckCircleIcon fontSize="small" />
                                Paid
                              </Box>
                            </MenuItem>
                            <MenuItem value="pending">
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <PendingIcon fontSize="small" />
                                Pending
                              </Box>
                            </MenuItem>
                          </Select>
                        </TableCell>
                        <TableCell>
                          {teacherSalary.paymentDate ? (
                            <Chip
                              label={formatDate(teacherSalary.paymentDate)}
                              variant="outlined"
                              color="success"
                              size="small"
                              icon={<CheckCircleIcon />}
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

          {filteredTeachers.length > 0 && (
            <Box sx={{ 
              p: 3, 
              backgroundColor: '#f5f5f5',
              borderTop: '2px solid #e0e0e0'
            }}>
              <Grid container justifyContent="space-between" alignItems="center">
                <Grid item>
                  <Typography variant="body2" color="text.secondary">
                    Showing {filteredTeachers.length} of {teachers.length} teachers
                    {selectedMonth && ` for ${currentMonthName}`}
                  </Typography>
                </Grid>
                <Grid item>
                  <Card sx={{ backgroundColor: '#1976d2', color: 'white' }}>
                    <CardContent sx={{ py: 1, px: 3 }}>
                      <Typography variant="subtitle2" gutterBottom>
                        Monthly Total
                      </Typography>
                      <Typography variant="h5" fontWeight="bold">
                        Rs. {computedSummary.totalAmount.toLocaleString()}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
              </Grid>
            </Box>
          )}
        </CardContent>
      </Card>

      {/* Snackbar for notifications */}
      <Snackbar
        open={snack.open}
        autoHideDuration={4000}
        onClose={() => setSnack({ open: false, message: "", severity: "success" })}
        message={snack.message}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        sx={{
          '& .MuiSnackbarContent-root': {
            backgroundColor: snack.severity === 'error' ? '#d32f2f' : 
                            snack.severity === 'warning' ? '#ed6c02' : '#2e7d32'
          }
        }}
      />
    </Box>
  );
};

export default TeacherSalaries;