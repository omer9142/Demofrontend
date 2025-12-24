// src/pages/finance/FinanceHome.jsx
import React, { useEffect, useState, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchFees,
  fetchFeeSummary,
  updateFee,
  deleteFee,
  createFee,
  createBulkFees,
  markOverdueFees,
} from "../../redux/feeRelated/feeHandle";
import { getAllSclasses } from "../../redux/sclassRelated/sclassHandle";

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
  Select,
  MenuItem,
  IconButton,
  Tooltip,
  CircularProgress,
  Snackbar,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Checkbox,
  FormControl,
  InputLabel,
  OutlinedInput,
  InputAdornment,
  Stack,
  Chip,
  LinearProgress,
  Divider,
  Avatar,
  useTheme,
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import AddIcon from "@mui/icons-material/Add";
import DownloadIcon from "@mui/icons-material/Download";
import FilterListIcon from "@mui/icons-material/FilterList";
import DoneAllIcon from "@mui/icons-material/DoneAll";
import SearchIcon from "@mui/icons-material/Search";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import PaidIcon from "@mui/icons-material/Paid";
import PendingIcon from "@mui/icons-material/Pending";
import WarningIcon from "@mui/icons-material/Warning";
import GroupsIcon from "@mui/icons-material/Groups";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";

const exportToCsv = (filename, rows) => {
  if (!rows || !rows.length) {
    console.warn("No data to export");
    return;
  }

  // Get headers from first row
  const headers = Object.keys(rows[0]);

  // Function to properly escape CSV values
  const escapeCSVValue = (value) => {
    if (value === null || value === undefined || value === '') {
      return '';
    }

    // Convert to string
    let stringValue = String(value);

    // Remove line breaks and trim
    stringValue = stringValue.replace(/(\r\n|\n|\r)/g, ' ').trim();

    // Always wrap in quotes to ensure Excel compatibility
    // Escape existing quotes by doubling them
    stringValue = stringValue.replace(/"/g, '""');
    return `"${stringValue}"`;
  };

  // Build CSV content
  const csvRows = [];

  // Add header row
  csvRows.push(headers.map(escapeCSVValue).join(','));

  // Add data rows
  rows.forEach(row => {
    const values = headers.map(header => escapeCSVValue(row[header]));
    csvRows.push(values.join(','));
  });

  const csvContent = csvRows.join('\r\n'); // Use Windows line endings for better Excel compatibility

  // Create blob with UTF-8 BOM for Excel compatibility
  const BOM = '\uFEFF';
  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });

  // Create download link
  const link = document.createElement('a');
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
};

const STATUS_OPTIONS = ["Paid", "Unpaid", "Discounted"];

// Helper to check if a fee is overdue
const isOverdueStatus = (fee) => {
  if (fee.status === "Paid" || fee.status === "Discounted") return false;
  if (!fee.dueDate) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dueDate = new Date(fee.dueDate);
  dueDate.setHours(0, 0, 0, 0);
  return today > dueDate;
};

// Get computed status (automatic overdue detection)
const getComputedStatus = (fee) => {
  if (fee.status === "Paid" || fee.status === "Discounted") return fee.status;
  if (isOverdueStatus(fee)) return "Overdue";
  return "Unpaid";
};

const getStatusColor = (status, theme) => {
  switch (status) {
    case "Paid": return theme.palette.success.main;
    case "Unpaid": return theme.palette.grey[600];
    case "Overdue": return theme.palette.error.main;
    case "Discounted": return "#1976d2"; // Blue for discounted
    default: return theme.palette.grey[500];
  }
};

const getStatusIcon = (status) => {
  switch (status) {
    case "Paid": return <PaidIcon />;
    case "Unpaid": return <PendingIcon />;
    case "Overdue": return <WarningIcon />;
    case "Discounted": return <PaidIcon />;
    default: return <PendingIcon />;
  }
};

// Helper function to get readable class name
const getReadableClassName = (sclassName, allClasses = []) => {
  if (!sclassName) return "—";

  // If it's a string that looks like an ObjectID (24 hex chars)
  if (typeof sclassName === "string" && sclassName.length === 24) {
    const foundClass = allClasses.find(cls => cls._id === sclassName);
    return foundClass ? getReadableClassName(foundClass.sclassName) : "—";
  }

  // If it's a string (direct value)
  if (typeof sclassName === "string") {
    return sclassName;
  }

  // If it's an object with sclassName property
  if (typeof sclassName === "object" && sclassName.sclassName) {
    return sclassName.sclassName;
  }

  // If it's an object with name property
  if (typeof sclassName === "object" && sclassName.name) {
    return sclassName.name;
  }

  return "—";
};

// Helper function to get display amount (shows discounted amount if available)
const getDisplayAmount = (fee) => {
  if (fee.status === "Discounted" && fee.discountedAmount) {
    return fee.discountedAmount; // Return the discounted amount
  }
  return fee.amount || "—";
};

const FinanceHome = () => {
  const dispatch = useDispatch();
  const theme = useTheme();
  const { fees: feeDataWrapper = { fees: [] }, summary = {}, loading, error } = useSelector(
    (state) => state.fee
  ) || {};
  const fees = feeDataWrapper.fees || [];

  const { currentUser } = useSelector((state) => state.user);
  const { sclassesList = [] } = useSelector((state) => state.sclass) || {};

  // resolve adminID - works for both Admin and Finance users
  const getAdminID = () => {
    // For Finance users: they have adminID field pointing to their school
    if (currentUser?.adminID) {
      return currentUser.adminID;
    }

    // For Admin users: their own _id is the adminID
    if (currentUser?._id) {
      return currentUser._id;
    }

    // Fallback to localStorage
    const userInfo = JSON.parse(localStorage.getItem("userInfo") || "{}");
    if (userInfo?.adminID) {
      return userInfo.adminID;
    }
    if (userInfo?._id) {
      return userInfo._id;
    }
    if (userInfo?.user?.adminID) {
      return userInfo.user.adminID;
    }
    if (userInfo?.user?._id) {
      return userInfo.user._id;
    }

    return null;
  };

  const adminID = getAdminID();

  // UI state
  const [snack, setSnack] = useState({ open: false, message: "" });
  const [createOpen, setCreateOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [discountDialogOpen, setDiscountDialogOpen] = useState(false);
  const [selectedFeeForDiscount, setSelectedFeeForDiscount] = useState(null);
  const [discountedAmount, setDiscountedAmount] = useState("");
  const [newFee, setNewFee] = useState({ student: "", amount: "", dueDate: "", remarks: "" });
  const [bulkParams, setBulkParams] = useState({ classId: "", amount: "", dueDate: "", month: "", remarks: "" });
  const [selected, setSelected] = useState(new Set());
  const [filterStatus, setFilterStatus] = useState("");
  const [search, setSearch] = useState("");
  const [loadingAction, setLoadingAction] = useState(false);

  // initial fetch & summary + classes
  useEffect(() => {
    if (!adminID) {
      setSnack({ open: true, message: "adminID not provided — please re-login" });
      return;
    }
    dispatch(fetchFees(adminID));
    dispatch(fetchFeeSummary(adminID));
    dispatch(getAllSclasses(adminID, "sclass"));
  }, [dispatch, adminID]);

  useEffect(() => {
    if (error) setSnack({ open: true, message: error });
  }, [error]);

  // Improved search filter with client-side filtering and automatic overdue detection
  const filteredFees = useMemo(() => {
    if (!search && !filterStatus) return fees;

    return fees.filter((fee) => {
      // Search filter
      const searchMatch = search ?
        (fee.student?.name?.toLowerCase().includes(search.toLowerCase()) ||
          fee.student?.rollNum?.toString().includes(search)) :
        true;

      // Status filter with computed status
      const computedStatus = getComputedStatus(fee);
      const statusMatch = filterStatus ? computedStatus === filterStatus : true;

      return searchMatch && statusMatch;
    });
  }, [fees, search, filterStatus]);

  // Calculate summary with automatic overdue detection
  const computedSummary = useMemo(() => {
    const totalFees = fees.length;
    let paidCount = 0;
    let unpaidCount = 0;
    let overdueCount = 0;
    let discountedCount = 0;

    fees.forEach((fee) => {
      const status = getComputedStatus(fee);
      if (status === "Paid") paidCount++;
      else if (status === "Overdue") overdueCount++;
      else if (status === "Discounted") discountedCount++;
      else unpaidCount++;
    });

    return { totalFees, paidCount, unpaidCount, overdueCount, discountedCount };
  }, [fees]);

  const applyFilters = () => {
    // Client-side filtering is automatic
  };

  const clearFilters = () => {
    setFilterStatus("");
    setSearch("");
  };

  const handleStatusChange = async (feeId, newStatus, fee) => {
    // If Discounted is selected, open dialog to enter discounted amount
    if (newStatus === "Discounted") {
      setSelectedFeeForDiscount(fee);
      setDiscountedAmount("");
      setDiscountDialogOpen(true);
      return;
    }

    try {
      setLoadingAction(true);
      const paymentDate = newStatus === "Paid" ? new Date().toISOString() : null;
      const updateData = {
        status: newStatus,
        paymentDate
      };

      // If changing from Discounted to another status, clear discounted amount
      if (fee.status === "Discounted" && newStatus !== "Discounted") {
        updateData.discountedAmount = null;
        updateData.originalAmount = null;
      }

      await dispatch(updateFee(feeId, updateData));
      setSnack({ open: true, message: "Status updated" });
      await dispatch(fetchFeeSummary(adminID));
      await dispatch(fetchFees(adminID));
    } catch (err) {
      setSnack({ open: true, message: err.message || "Failed to update" });
    } finally {
      setLoadingAction(false);
    }
  };

 const handleDiscountSubmit = async () => {
  if (!discountedAmount || discountedAmount <= 0) {
    setSnack({ open: true, message: "Please enter a valid amount" });
    return;
  }

  if (parseFloat(discountedAmount) > parseFloat(selectedFeeForDiscount.amount)) {
    setSnack({ open: true, message: "Discounted amount cannot exceed original amount" });
    return;
  }

  try {
    setLoadingAction(true);
    const paymentDate = new Date().toISOString();
    
    // FIXED: Do NOT update the 'amount' field
    // Only update discountedAmount and paidAmount
    await dispatch(updateFee(selectedFeeForDiscount._id, {
      status: "Discounted",
      paymentDate,
      discountedAmount: parseFloat(discountedAmount),
      paidAmount: parseFloat(discountedAmount), // This is what was actually paid
      originalAmount: selectedFeeForDiscount.amount // Store original for reference
      // DO NOT include: amount: parseFloat(discountedAmount)
    }));
    
    setSnack({ open: true, message: "Discounted fee recorded successfully" });
    setDiscountDialogOpen(false);
    setSelectedFeeForDiscount(null);
    setDiscountedAmount("");
    await dispatch(fetchFeeSummary(adminID));
    await dispatch(fetchFees(adminID));
  } catch (err) {
    setSnack({ open: true, message: err.message || "Failed to update" });
  } finally {
    setLoadingAction(false);
  }
};

  const handleDelete = async (feeId) => {
    if (!window.confirm("Delete this fee record?")) return;
    try {
      setLoadingAction(true);
      await dispatch(deleteFee(feeId));
      setSnack({ open: true, message: "Deleted" });
      await dispatch(fetchFeeSummary(adminID));
      await dispatch(fetchFees(adminID));
    } catch (err) {
      setSnack({ open: true, message: err.message || "Failed to delete" });
    } finally {
      setLoadingAction(false);
    }
  };

  const openCreateDialog = () => setCreateOpen(true);
  const closeCreateDialog = () => {
    setCreateOpen(false);
    setNewFee({ student: "", amount: "", dueDate: "", remarks: "" });
  };

  const handleCreateSubmit = async () => {
    if (!newFee.student || !newFee.amount || !newFee.dueDate) {
      setSnack({ open: true, message: "Please fill required fields" });
      return;
    }
    try {
      setLoadingAction(true);
      await dispatch(createFee(newFee));
      setSnack({ open: true, message: "Fee record created" });
      closeCreateDialog();
      await dispatch(fetchFeeSummary(adminID));
      await dispatch(fetchFees(adminID));
    } catch (err) {
      setSnack({ open: true, message: err.message || "Failed to create" });
    } finally {
      setLoadingAction(false);
    }
  };

  // Bulk generate
  const openBulkDialog = () => setBulkOpen(true);
  const closeBulkDialog = () => {
    setBulkOpen(false);
    setBulkParams({ classId: "", amount: "", dueDate: "", month: "", remarks: "" });
  };

  const handleBulkCreate = async () => {
    if (!bulkParams.classId || !bulkParams.amount || !bulkParams.dueDate || !bulkParams.month) {
      setSnack({ open: true, message: "Please select class, month, provide amount and due date" });
      return;
    }
    try {
      setLoadingAction(true);
      const payload = {
        adminID,
        classId: bulkParams.classId,
        amount: bulkParams.amount,
        dueDate: bulkParams.dueDate,
        month: bulkParams.month,
        remarks: bulkParams.remarks,
      };
      await dispatch(createBulkFees(payload));
      setSnack({ open: true, message: "Bulk fees created for selected class" });
      closeBulkDialog();
      await dispatch(fetchFeeSummary(adminID));
      await dispatch(fetchFees(adminID));
    } catch (err) {
      setSnack({ open: true, message: err.message || "Failed to create bulk" });
    } finally {
      setLoadingAction(false);
    }
  };

  const toggleSelect = (id) => {
    const s = new Set(selected);
    if (s.has(id)) s.delete(id);
    else s.add(id);
    setSelected(s);
  };

  const selectAllOnPage = () => {
    const s = new Set();
    filteredFees.forEach((f) => s.add(f._id));
    setSelected(s);
  };
  const clearSelection = () => setSelected(new Set());

  const handleBulkMarkPaid = async () => {
    if (selected.size === 0) {
      setSnack({ open: true, message: "No rows selected" });
      return;
    }
    try {
      setLoadingAction(true);
      const paymentDate = new Date().toISOString();

      // Update all selected fees
      await Promise.all(
        Array.from(selected).map((id) =>
          dispatch(updateFee(id, { status: "Paid", paymentDate }))
        )
      );

      setSnack({ open: true, message: "Selected marked Paid" });
      clearSelection();

      // Refresh data immediately
      await dispatch(fetchFees(adminID));
      await dispatch(fetchFeeSummary(adminID));
    } catch (err) {
      setSnack({ open: true, message: err.message || "Bulk update failed" });
    } finally {
      setLoadingAction(false);
    }
  };
  const getDisplayAmount = (fee) => {
    if (fee.status === "Discounted" && fee.discountedAmount) {
      return fee.discountedAmount;
    }
    return fee.amount || "—";
  };
  const getPaidAmount = (fee) => {
  const status = getComputedStatus(fee);
  
  // If status is Paid or Discounted, return the amount that was actually paid
  if (status === "Paid" || status === "Discounted") {
    // FIXED: Check paidAmount first, then fall back to amount
    return fee.paidAmount || fee.discountedAmount || fee.amount || "—";
  }
  
  // For Unpaid or Overdue, show 0
  return "0";
};

  const handleExportSelected = () => {
    const selectedFees = filteredFees.filter((f) => selected.has(f._id));

    if (selectedFees.length === 0) {
      setSnack({ open: true, message: "No fees selected for export" });
      return;
    }

    const rows = selectedFees.map((fee) => {
      // Get student details
      const studentName = fee.student?.name || "N/A";
      const rollNum = fee.student?.rollNum?.toString() || "N/A";

      // Get class name
      const className = getReadableClassName(fee.student?.sclassName, sclassesList);

      // Get amounts - handle discounted fees properly
      let originalAmount = "";
      let discountedAmount = "";
      let amountPaid = "";

      if (fee.status === "Discounted") {
        originalAmount = fee.originalAmount || fee.amount || "";
        discountedAmount = fee.discountedAmount || "";
        amountPaid = fee.discountedAmount || fee.amount || "";
      } else {
        originalAmount = fee.amount || "";
        discountedAmount = "";
        amountPaid = fee.amount || "";
      }

      // Format dates properly
      const formatDate = (dateStr) => {
        if (!dateStr) return "";
        try {
          const date = new Date(dateStr);
          const month = String(date.getMonth() + 1).padStart(2, '0');
          const day = String(date.getDate()).padStart(2, '0');
          const year = date.getFullYear();
          return `${month}/${day}/${year}`;
        } catch (e) {
          return "";
        }
      };

      const dueDate = formatDate(fee.dueDate);
      const paymentDate = formatDate(fee.paymentDate);

      // Get computed status
      const status = getComputedStatus(fee);

      // Clean remarks
      const remarks = fee.remarks ? fee.remarks.replace(/[\r\n]+/g, ' ').trim() : "";

      // Return clean object with consistent field order
      return {
        "Student Name": studentName,
        "Class": className,
        "Roll Number": rollNum,
        "Month": fee.month || "N/A",
        "Original Amount": originalAmount,
        "Discounted Amount": discountedAmount,
        "Amount Paid": amountPaid,
        "Due Date": dueDate,
        "Status": status,
        "Payment Date": paymentDate,
        "Remarks": remarks,
      };
    });

    const timestamp = new Date().toISOString().split('T')[0];
    exportToCsv(`selected_fees_${timestamp}.csv`, rows);
    setSnack({ open: true, message: `${selectedFees.length} record(s) exported successfully` });
  };


  const handleExportAll = () => {
    if (filteredFees.length === 0) {
      setSnack({ open: true, message: "No fee records to export" });
      return;
    }

    const rows = filteredFees.map((fee) => {
      // Get student details
      const studentName = fee.student?.name || "N/A";
      const rollNum = fee.student?.rollNum?.toString() || "N/A";

      // Get class name
      const className = getReadableClassName(fee.student?.sclassName, sclassesList);

      // Get amounts - handle discounted fees properly
      let originalAmount = "";
      let discountedAmount = "";
      let amountPaid = "";

      if (fee.status === "Discounted") {
        originalAmount = fee.originalAmount || fee.amount || "";
        discountedAmount = fee.discountedAmount || "";
        amountPaid = fee.discountedAmount || fee.amount || "";
      } else {
        originalAmount = fee.amount || "";
        discountedAmount = "";
        amountPaid = fee.amount || "";
      }

      // Format dates properly
      const formatDate = (dateStr) => {
        if (!dateStr) return "";
        try {
          const date = new Date(dateStr);
          const month = String(date.getMonth() + 1).padStart(2, '0');
          const day = String(date.getDate()).padStart(2, '0');
          const year = date.getFullYear();
          return `${month}/${day}/${year}`;
        } catch (e) {
          return "";
        }
      };

      const dueDate = formatDate(fee.dueDate);
      const paymentDate = formatDate(fee.paymentDate);

      // Get computed status
      const status = getComputedStatus(fee);

      // Clean remarks
      const remarks = fee.remarks ? fee.remarks.replace(/[\r\n]+/g, ' ').trim() : "";

      // Return clean object with consistent field order
      return {
        "Student Name": studentName,
        "Class": className,
        "Roll Number": rollNum,
        "Month": fee.month || "N/A",
        "Original Amount": originalAmount,
        "Discounted Amount": discountedAmount,
        "Amount Paid": amountPaid,
        "Due Date": dueDate,
        "Status": status,
        "Payment Date": paymentDate,
        "Remarks": remarks,
      };
    });

    const timestamp = new Date().toISOString().split('T')[0];
    exportToCsv(`all_fees_${timestamp}.csv`, rows);
    setSnack({ open: true, message: `${rows.length} record(s) exported successfully` });
  };

  const studentCount = filteredFees.length;
  const totalFees = computedSummary.totalFees;
  const paidCount = computedSummary.paidCount;
  const unpaidCount = computedSummary.unpaidCount;
  const overdueCount = computedSummary.overdueCount;
  const discountedCount = computedSummary.discountedCount;

  const paymentRate = totalFees > 0 ? ((paidCount + discountedCount) / totalFees) * 100 : 0;
  const getCurrentMonthName = () => {
    const months = [
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December"
    ];
    const currentDate = new Date();
    return months[currentDate.getMonth()];
  };

const getTotalAccumulatedAmount = () => {
  const currentMonth = getCurrentMonthName();
  const currentYear = new Date().getFullYear();
  
  // Filter fees for current month
  const currentMonthFees = fees.filter((fee) => {
    if (!fee.month) return false;
    
    // Check if fee month matches current month (case-insensitive, partial match)
    const feeMonth = fee.month.toLowerCase();
    const checkMonth = currentMonth.toLowerCase();
    
    // Match patterns like "January", "Jan", "January 2024", "Jan-2024", etc.
    return feeMonth.includes(checkMonth) || feeMonth.includes(checkMonth.substring(0, 3));
  });
  
  // Calculate total amount generated (ALL fees - sum of 'amount' field)
  // This is the total fee generated regardless of payment status
  const totalAmount = currentMonthFees.reduce((sum, fee) => {
    const amount = parseFloat(fee.amount) || 0;
    return sum + amount;
  }, 0);
  
  // Calculate accumulated amount (what has actually been collected - sum of 'paidAmount')
  // Only count fees with Paid or Discounted status
  const accumulatedAmount = currentMonthFees.reduce((sum, fee) => {
    const status = getComputedStatus(fee);
    if (status === "Paid" || status === "Discounted") {
      // Use paidAmount if available, otherwise fall back to amount
      const paid = parseFloat(fee.paidAmount || fee.amount) || 0;
      return sum + paid;
    }
    return sum;
  }, 0);
  
  return {
    totalAmount: totalAmount,
    accumulatedAmount: accumulatedAmount,
    count: currentMonthFees.length
  };
};

  const currentMonthName = getCurrentMonthName();
  const accumulatedData = getTotalAccumulatedAmount();
  return (
    <Box sx={{ p: 3, backgroundColor: '#f5f5f5', minHeight: '100vh' }}>
      {/* Header Section */}
      <Box sx={{ mb: 4 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <Avatar sx={{ bgcolor: '#1976d2', mr: 2, width: 56, height: 56 }}>
            <AccountBalanceWalletIcon />
          </Avatar>
          <Box>
            <Typography variant="h4" fontWeight="bold" color="#1976d2">
              Fee Management
            </Typography>
            <Typography variant="subtitle1" color="text.secondary">
              Manage student fee accounts and payment tracking
            </Typography>
          </Box>
        </Box>
        <Divider />
      </Box>

      {/* Quick Actions Bar */}
      <Card sx={{ mb: 3, backgroundColor: 'white', boxShadow: 1 }}>
        <CardContent>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={6}>
              <Typography variant="h6" fontWeight="600" gutterBottom>
                Quick Actions
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                <Button
                  variant="contained"
                  startIcon={<ReceiptLongIcon />}
                  onClick={openBulkDialog}
                  size="small"
                >
                  Generate Challans
                </Button>

                <Button
                  variant="outlined"
                  startIcon={<DownloadIcon />}
                  onClick={handleExportAll}
                  size="small"
                >
                  Export All
                </Button>
              </Stack>
            </Grid>
            <Grid item xs={12} md={6}>
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                <FormControl size="small" sx={{ minWidth: 140 }}>
                  <InputLabel>Status Filter</InputLabel>
                  <Select
                    label="Status Filter"
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                  >
                    <MenuItem value="">All Status</MenuItem>
                    {STATUS_OPTIONS.map((s) => (
                      <MenuItem key={s} value={s}>
                        {s}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <OutlinedInput
                  placeholder="Search by name or roll number..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  size="small"
                  sx={{ minWidth: 200 }}
                  endAdornment={
                    <InputAdornment position="end">
                      <IconButton onClick={applyFilters} edge="end">
                        <SearchIcon />
                      </IconButton>
                    </InputAdornment>
                  }
                />

                <Button variant="outlined" onClick={applyFilters} size="small">
                  Apply
                </Button>
                <Button onClick={clearFilters} size="small">
                  Clear
                </Button>
              </Box>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Summary Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={2.4}>
          <Card sx={{
            backgroundColor: 'white',
            borderLeft: '4px solid #1976d2',
            boxShadow: 1
          }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    Total Students
                  </Typography>
                  <Typography variant="h4" fontWeight="bold" color="#1976d2">
                    {totalFees}
                  </Typography>
                </Box>
                <GroupsIcon sx={{ fontSize: 48, color: '#1976d2', opacity: 0.3 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={2.4}>
          <Card sx={{
            backgroundColor: 'white',
            borderLeft: '4px solid #2e7d32',
            boxShadow: 1
          }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    Paid Fees
                  </Typography>
                  <Typography variant="h4" fontWeight="bold" color="#2e7d32">
                    {paidCount}
                  </Typography>
                </Box>
                <PaidIcon sx={{ fontSize: 48, color: '#2e7d32', opacity: 0.3 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={2.4}>
          <Card sx={{
            backgroundColor: 'white',
            borderLeft: '4px solid #1976d2',
            boxShadow: 1
          }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    Discounted
                  </Typography>
                  <Typography variant="h4" fontWeight="bold" color="#1976d2">
                    {discountedCount}
                  </Typography>
                </Box>
                <PaidIcon sx={{ fontSize: 48, color: '#1976d2', opacity: 0.3 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={2.4}>
          <Card sx={{
            backgroundColor: 'white',
            borderLeft: '4px solid #616161',
            boxShadow: 1
          }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    Unpaid Fees
                  </Typography>
                  <Typography variant="h4" fontWeight="bold" color="#616161">
                    {unpaidCount}
                  </Typography>
                </Box>
                <PendingIcon sx={{ fontSize: 48, color: '#616161', opacity: 0.3 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={2.4}>
          <Card sx={{
            backgroundColor: 'white',
            borderLeft: '4px solid #d32f2f',
            boxShadow: 1
          }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    Overdue Students
                  </Typography>
                  <Typography variant="h4" fontWeight="bold" color="#d32f2f">
                    {overdueCount}
                  </Typography>
                </Box>
                <WarningIcon sx={{ fontSize: 48, color: '#d32f2f', opacity: 0.3 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Payment Progress */}
      <Card sx={{ mb: 3, boxShadow: 1 }}>
        <CardContent>
          <Typography variant="h6" fontWeight="600" gutterBottom sx={{ mb: 3 }}>
            Payment Collection Rate
          </Typography>

          <Grid container spacing={3}>
            {/* Current Month Box */}
            <Grid item xs={12} md={6}>
              <Card sx={{
                backgroundColor: '#e3f2fd',
                borderLeft: '4px solid #1976d2',
                height: '100%'
              }}>
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Box>
                      <Typography variant="body2" color="text.secondary" gutterBottom>
                        Current Month
                      </Typography>
                      <Typography variant="h4" fontWeight="bold" color="#1976d2">
                        {currentMonthName}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                        {new Date().getFullYear()}
                      </Typography>
                    </Box>
                    <Box sx={{
                      width: 60,
                      height: 60,
                      borderRadius: '50%',
                      backgroundColor: '#1976d2',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'white',
                      fontSize: '1.5rem',
                      fontWeight: 'bold'
                    }}>
                      {new Date().getMonth() + 1}
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </Grid>

            {/* Total Accumulated Amount Box */}
 <Grid item xs={12} md={6}>
  <Card sx={{ 
    backgroundColor: '#e8f5e9',
    borderLeft: '4px solid #2e7d32',
    height: '100%'
  }}>
    <CardContent>
      <Typography variant="body2" color="text.secondary" gutterBottom>
        Fee Collection for {currentMonthName}
      </Typography>
      
      {/* Total Amount */}
      <Box sx={{ mb: 2 }}>
        <Typography variant="caption" color="text.secondary">
          Total Amount
        </Typography>
        <Typography variant="h5" fontWeight="bold" color="#616161">
          Rs. {accumulatedData.totalAmount.toLocaleString()}
        </Typography>
      </Box>
      
      {/* Accumulated Amount */}
      <Box sx={{ mb: 1 }}>
        <Typography variant="caption" color="text.secondary">
          Accumulated Amount (Collected)
        </Typography>
        <Typography variant="h4" fontWeight="bold" color="#2e7d32">
          Rs. {accumulatedData.accumulatedAmount.toLocaleString()}
        </Typography>
      </Box>
      
      <Divider sx={{ my: 1.5 }} />
      
     
      
      <Typography variant="caption" color="text.secondary" sx={{ mt: 1.5, display: 'block' }}>
        {accumulatedData.count} fee record(s) for {currentMonthName}
      </Typography>
    </CardContent>
  </Card>
</Grid>
          </Grid>

          {/* Collection Statistics */}
          <Box sx={{
            mt: 3,
            pt: 2,
            borderTop: '1px solid #e0e0e0',
            display: 'flex',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 2
          }}>
            <Box>
              <Typography variant="caption" color="text.secondary">
                Collected
              </Typography>
              <Typography variant="body1" fontWeight="600" color="#2e7d32">
                {paidCount + discountedCount} / {totalFees}
              </Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary">
                Pending
              </Typography>
              <Typography variant="body1" fontWeight="600" color="#616161">
                {unpaidCount + overdueCount}
              </Typography>
            </Box>

          </Box>
        </CardContent>
      </Card>

      {/* Fees Table */}
    <Card sx={{ boxShadow: 2 }}>
        <CardContent sx={{ p: 0 }}>
          <Box sx={{
            p: 2,
            backgroundColor: '#1976d2',
            color: 'white',
            borderTopLeftRadius: 8,
            borderTopRightRadius: 8
          }}>
            <Grid container alignItems="center" justifyContent="space-between">
              <Grid item>
                <Typography variant="h6" fontWeight="600">
                  Student Fee Records {filteredFees.length > 0 && `(${filteredFees.length})`}
                </Typography>
              </Grid>
              <Grid item>
                <Stack direction="row" spacing={1}>
                  <Button
                    variant="contained"
                    startIcon={<DoneAllIcon />}
                    onClick={handleBulkMarkPaid}
                    disabled={selected.size === 0}
                    size="small"
                    sx={{
                      backgroundColor: selected.size > 0 ? '#4caf50' : '#e0f2e9',
                      color: selected.size > 0 ? 'white' : '#757575',
                      '&:hover': selected.size > 0 ? {
                        backgroundColor: '#388e3c',
                      } : {},
                      '&.Mui-disabled': {
                        backgroundColor: '#f5f5f5',
                        color: '#bdbdbd',
                      }
                    }}
                  >
                    Mark Paid ({selected.size})
                  </Button>

                  <Button
                    size="small"
                    onClick={filteredFees.length > 0 && selected.size === filteredFees.length ? clearSelection : selectAllOnPage}
                    sx={{ color: 'white', borderColor: 'white' }}
                    variant="outlined"
                  >
                    {filteredFees.length > 0 && selected.size === filteredFees.length ? 'Deselect All' : 'Select All'}
                  </Button>
                </Stack>
              </Grid>
            </Grid>
          </Box>

          <TableContainer>
            <Table>
              <TableHead sx={{ backgroundColor: '#fafafa' }}>
                <TableRow>
                  <TableCell padding="checkbox">
                    <Checkbox
                      indeterminate={selected.size > 0 && selected.size < filteredFees.length}
                      checked={filteredFees.length > 0 && selected.size === filteredFees.length}
                      onChange={selected.size === filteredFees.length ? clearSelection : selectAllOnPage}
                    />
                  </TableCell>
                  <TableCell><strong>Student</strong></TableCell>
                  <TableCell><strong>Class</strong></TableCell>
                  <TableCell><strong>Roll No.</strong></TableCell>
                  <TableCell align="right"><strong>Amount</strong></TableCell>
                  <TableCell align="right"><strong>Paid Amount</strong></TableCell> {/* NEW COLUMN */}
                  <TableCell><strong>Month</strong></TableCell>
                  <TableCell><strong>Due Date</strong></TableCell>
                  <TableCell><strong>Status</strong></TableCell>
                  <TableCell><strong>Payment Date</strong></TableCell>
                  <TableCell><strong>Remarks</strong></TableCell>
                  <TableCell align="center"><strong>Actions</strong></TableCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={12} align="center" sx={{ py: 8 }}> {/* Updated colSpan */}
                      <CircularProgress />
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                        Loading fee records...
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : filteredFees.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={12} align="center" sx={{ py: 8 }}> {/* Updated colSpan */}
                      <ReceiptLongIcon sx={{ fontSize: 64, color: '#bdbdbd', mb: 2 }} />
                      <Typography variant="h6" color="text.secondary">
                        No fee records found
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                        {filterStatus || search ? 'Try adjusting your filters' : 'Start by generating fee challans'}
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredFees.map((fee) => {
                    const isSelected = selected.has(fee._id);
                    const computedStatus = getComputedStatus(fee);
                    const displayAmount = getDisplayAmount(fee);
                    const paidAmount = getPaidAmount(fee); // Get paid amount
                    const isOverdue = computedStatus === "Overdue";

                    return (
                      <TableRow
                        key={fee._id}
                        hover
                        selected={isSelected}
                        sx={{
                          backgroundColor: isSelected ? '#e3f2fd' : 'inherit',
                          '&:last-child td': { borderBottom: 0 }
                        }}
                      >
                        <TableCell padding="checkbox">
                          <Checkbox
                            checked={isSelected}
                            onChange={() => toggleSelect(fee._id)}
                          />
                        </TableCell>
                        <TableCell>
                          <Typography variant="subtitle2" fontWeight="500">
                            {fee.student?.name ?? "—"}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" fontWeight="500">
                            {getReadableClassName(fee.student?.sclassName, sclassesList)}
                          </Typography>
                        </TableCell>
                        <TableCell>{fee.student?.rollNum ?? "—"}</TableCell>
                        
                        {/* Original/Display Amount Column */}
                        <TableCell align="right">
                          <Box>
                            {fee.status === "Discounted" && fee.originalAmount && (
                              <Typography
                                variant="caption"
                                sx={{
                                  textDecoration: 'line-through',
                                  color: 'text.secondary',
                                  display: 'block',
                                  lineHeight: 1
                                }}
                              >
                                {fee.originalAmount}
                              </Typography>
                            )}
                            <Typography
                              variant="body2"
                              fontWeight="600"
                              color={fee.status === "Discounted" ? "#1976d2" : "inherit"}
                              sx={{ lineHeight: 1.2 }}
                            >
                              {displayAmount}
                            </Typography>
                            {fee.status === "Discounted" && fee.discountedAmount && (
                              <Typography
                                variant="caption"
                                color="success.main"
                                sx={{ display: 'block', lineHeight: 1 }}
                              >
                                (Discounted)
                              </Typography>
                            )}
                          </Box>
                        </TableCell>
                        
                        {/* NEW: Paid Amount Column */}
                        <TableCell align="right">
                          <Box>
                            <Typography
                              variant="body2"
                              fontWeight="600"
                              color={computedStatus === "Paid" || computedStatus === "Discounted" ? "#2e7d32" : "inherit"}
                            >
                              {paidAmount}
                            </Typography>
                            {computedStatus !== "Paid" && computedStatus !== "Discounted" && (
                              <Typography
                                variant="caption"
                                color="text.secondary"
                                sx={{ fontStyle: 'italic' }}
                              >
                                Not paid
                              </Typography>
                            )}
                          </Box>
                        </TableCell>
                        
                        <TableCell>
                          <Typography variant="body2">
                            {fee.month || "—"}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={fee.dueDate ? new Date(fee.dueDate).toLocaleDateString() : "-"}
                            variant={isOverdue ? "filled" : "outlined"}
                            color={isOverdue ? "error" : "default"}
                            size="small"
                          />
                        </TableCell>
                        <TableCell>
                          <Select
                            value={fee.status}
                            onChange={(e) => handleStatusChange(fee._id, e.target.value, fee)}
                            size="small"
                            disabled={computedStatus === "Overdue"}
                            sx={{
                              minWidth: 120,
                              backgroundColor: getStatusColor(fee.status, theme) + '15',
                              '& .MuiSelect-select': {
                                display: 'flex',
                                alignItems: 'center',
                                color: getStatusColor(fee.status, theme)
                              }
                            }}
                          >
                            {STATUS_OPTIONS.map((s) => (
                              <MenuItem
                                key={s}
                                value={s}
                                disabled={s === "Overdue"}
                                sx={{ color: getStatusColor(s, theme) }}
                              >
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                  {getStatusIcon(s)}
                                  {s}
                                </Box>
                              </MenuItem>
                            ))}
                          </Select>
                        </TableCell>
                        <TableCell>
                          {fee.paymentDate ? (
                            <Chip
                              label={new Date(fee.paymentDate).toLocaleDateString()}
                              variant="outlined"
                              color="success"
                              size="small"
                            />
                          ) : (
                            <Typography variant="body2" color="text.secondary">-</Typography>
                          )}
                        </TableCell>
                        <TableCell>
                          <Typography
                            variant="body2"
                            sx={{
                              maxWidth: 200,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap'
                            }}
                          >
                            {fee.remarks || "-"}
                          </Typography>
                        </TableCell>
                        <TableCell align="center">
                          <Tooltip title="Delete record">
                            <IconButton
                              onClick={() => handleDelete(fee._id)}
                              size="small"
                              color="error"
                            >
                              <DeleteIcon />
                            </IconButton>
                          </Tooltip>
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


      {/* Create single fee dialog */}
      <Dialog open={createOpen} onClose={closeCreateDialog} fullWidth maxWidth="sm">
        <DialogTitle sx={{
          backgroundColor: '#1976d2',
          color: 'white',
          borderBottom: 1,
          borderColor: 'divider'
        }}>
          Create Fee Record
        </DialogTitle>
        <DialogContent dividers sx={{ p: 3 }}>
          <TextField
            label="Student ID"
            value={newFee.student}
            onChange={(e) => setNewFee((p) => ({ ...p, student: e.target.value }))}
            fullWidth
            margin="normal"
            variant="outlined"
          />
          <TextField
            label="Amount"
            value={newFee.amount}
            onChange={(e) => setNewFee((p) => ({ ...p, amount: e.target.value }))}
            type="number"
            fullWidth
            margin="normal"
            variant="outlined"
          />
          <TextField
            label="Due Date"
            type="date"
            InputLabelProps={{ shrink: true }}
            value={newFee.dueDate}
            onChange={(e) => setNewFee((p) => ({ ...p, dueDate: e.target.value }))}
            fullWidth
            margin="normal"
            variant="outlined"
          />
          <TextField
            label="Remarks"
            value={newFee.remarks}
            onChange={(e) => setNewFee((p) => ({ ...p, remarks: e.target.value }))}
            fullWidth
            margin="normal"
            variant="outlined"
            multiline
            rows={3}
          />
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={closeCreateDialog}>Cancel</Button>
          <Button onClick={handleCreateSubmit} variant="contained">
            Create Fee Record
          </Button>
        </DialogActions>
      </Dialog>

      {/* Bulk create dialog */}
      <Dialog open={bulkOpen} onClose={closeBulkDialog} fullWidth maxWidth="sm">
        <DialogTitle sx={{
          backgroundColor: '#1976d2',
          color: 'white',
          borderBottom: 1,
          borderColor: 'divider'
        }}>
          Generate Challans for Selected Class
        </DialogTitle>
        <DialogContent dividers sx={{ p: 3 }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Select a class to create fee records for all active students in that class with the specified amount and due date.
          </Typography>

          {/* Class Selector */}
          <FormControl fullWidth margin="normal">
            <InputLabel>Select Class *</InputLabel>
            <Select
              label="Select Class *"
              value={bulkParams.classId}
              onChange={(e) => setBulkParams((p) => ({ ...p, classId: e.target.value }))}
            >
              <MenuItem value="">-- Choose a class --</MenuItem>
              {sclassesList && sclassesList.length > 0 ? (
                sclassesList.map((sclass) => (
                  <MenuItem key={sclass._id} value={sclass._id}>
                    {getReadableClassName(sclass.sclassName)}
                  </MenuItem>
                ))
              ) : (
                <MenuItem disabled>No classes available</MenuItem>
              )}
            </Select>
          </FormControl>

          <TextField
            label="Month *"
            value={bulkParams.month}
            onChange={(e) => setBulkParams((p) => ({ ...p, month: e.target.value }))}
            fullWidth
            margin="normal"
            variant="outlined"
            placeholder="e.g., January 2024 or Jan-2024"
          />

          <TextField
            label="Amount per Student"
            value={bulkParams.amount}
            onChange={(e) => setBulkParams((p) => ({ ...p, amount: e.target.value }))}
            type="number"
            fullWidth
            margin="normal"
            variant="outlined"
          />
          <TextField
            label="Due Date"
            type="date"
            InputLabelProps={{ shrink: true }}
            value={bulkParams.dueDate}
            onChange={(e) => setBulkParams((p) => ({ ...p, dueDate: e.target.value }))}
            fullWidth
            margin="normal"
            variant="outlined"
          />
          <TextField
            label="Remarks (optional)"
            value={bulkParams.remarks}
            onChange={(e) => setBulkParams((p) => ({ ...p, remarks: e.target.value }))}
            fullWidth
            margin="normal"
            variant="outlined"
            multiline
            rows={2}
          />
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={closeBulkDialog}>Cancel</Button>
          <Button onClick={handleBulkCreate} variant="contained">
            Generate Challans
          </Button>
        </DialogActions>
      </Dialog>

      {/* Discount Amount Dialog */}
      <Dialog open={discountDialogOpen} onClose={() => setDiscountDialogOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle sx={{
          backgroundColor: '#1976d2',
          color: 'white',
          borderBottom: 1,
          borderColor: 'divider'
        }}>
          Apply Discounted Fee
        </DialogTitle>
        <DialogContent dividers sx={{ p: 3 }}>
          {selectedFeeForDiscount && (
            <>
              <Typography variant="body1" gutterBottom>
                <strong>Student:</strong> {selectedFeeForDiscount.student?.name || "—"}
              </Typography>
              <Typography variant="body1" gutterBottom>
                <strong>Original Amount:</strong> {selectedFeeForDiscount.amount}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                Enter the discounted amount that the student will pay for this fee.
              </Typography>

              <TextField
                label="Discounted Amount *"
                value={discountedAmount}
                onChange={(e) => setDiscountedAmount(e.target.value)}
                type="number"
                fullWidth
                margin="normal"
                variant="outlined"
                placeholder="Enter amount paid"
                autoFocus
                inputProps={{
                  min: 0,
                  max: selectedFeeForDiscount.amount,
                  step: "0.01"
                }}
              />
              <Typography variant="caption" color="text.secondary">
                Note: This amount should be less than or equal to the original amount.
              </Typography>
            </>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setDiscountDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleDiscountSubmit} variant="contained" disabled={loadingAction}>
            {loadingAction ? <CircularProgress size={24} /> : "Apply Discount"}
          </Button>
        </DialogActions>
      </Dialog>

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

export default FinanceHome;