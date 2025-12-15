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

// small CSV exporter
const exportToCsv = (filename, rows) => {
  if (!rows || !rows.length) return;
  const header = Object.keys(rows[0]);
  const csv = [
    header.join(","),
    ...rows.map((r) =>
      header.map((k) => {
        const val = r[k] === null || r[k] === undefined ? "" : `${r[k]}`.replace(/"/g, '""');
        return `"${val}"`;
      }).join(",")
    ),
  ].join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);
  link.setAttribute("href", url);
  link.setAttribute("download", filename);
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

const STATUS_OPTIONS = ["Paid", "Unpaid", "Overdue"];

const getStatusColor = (status, theme) => {
  switch (status) {
    case "Paid": return theme.palette.success.main;
    case "Unpaid": return theme.palette.warning.main;
    case "Overdue": return theme.palette.error.main;
    default: return theme.palette.grey[500];
  }
};

const getStatusIcon = (status) => {
  switch (status) {
    case "Paid": return <PaidIcon />;
    case "Unpaid": return <PendingIcon />;
    case "Overdue": return <WarningIcon />;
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


const FinanceHome = () => {
  const dispatch = useDispatch();
  const theme = useTheme();
  const { fees: feeDataWrapper = { fees: [] }, summary = {}, loading, error } = useSelector(
    (state) => state.fee
  ) || {};
  const fees = feeDataWrapper.fees || [];

  const { currentUser } = useSelector((state) => state.user);
  const { sclassesList = [] } = useSelector((state) => state.sclass) || {};

  // resolve adminID robustly
// At the top of FinanceHome.jsx, replace the adminID resolution section with this:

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

  // Improved search filter with client-side filtering
  const filteredFees = useMemo(() => {
    if (!search && !filterStatus) return fees;
    
    return fees.filter((fee) => {
      // Search filter
      const searchMatch = search ? 
        (fee.student?.name?.toLowerCase().includes(search.toLowerCase()) ||
         fee.student?.rollNum?.toString().includes(search)) : 
        true;
      
      // Status filter
      const statusMatch = filterStatus ? fee.status === filterStatus : true;
      
      return searchMatch && statusMatch;
    });
  }, [fees, search, filterStatus]);

  const applyFilters = () => {
    // Client-side filtering is automatic
  };

  const clearFilters = () => {
    setFilterStatus("");
    setSearch("");
  };

  const handleStatusChange = async (feeId, newStatus) => {
    try {
      setLoadingAction(true);
      const paymentDate = newStatus === "Paid" ? new Date().toISOString() : null;
      await dispatch(updateFee(feeId, { status: newStatus, paymentDate }));
      setSnack({ open: true, message: "Status updated" });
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

  const handleExportSelected = () => {
    const rows = filteredFees
      .filter((f) => selected.has(f._id))
      .map((f) => ({
        student: f.student?.name || "",
        class: getReadableClassName(f.student?.sclassName),
        roll: f.student?.rollNum || "",
        amount: f.amount || "",
        dueDate: f.dueDate ? new Date(f.dueDate).toLocaleDateString() : "",
        status: f.status || "",
        paymentDate: f.paymentDate ? new Date(f.paymentDate).toLocaleDateString() : "",
        remarks: f.remarks || "",
      }));
    exportToCsv(`fees_selected_${Date.now()}.csv`, rows);
  };

  const handleExportAll = () => {
    const rows = filteredFees.map((f) => ({
      student: f.student?.name || "",
      class: getReadableClassName(f.student?.sclassName),
      roll: f.student?.rollNum || "",
      amount: f.amount || "",
      dueDate: f.dueDate ? new Date(f.dueDate).toLocaleDateString() : "",
      status: f.status || "",
      paymentDate: f.paymentDate ? new Date(f.paymentDate).toLocaleDateString() : "",
      remarks: f.remarks || "",
    }));
    exportToCsv(`fees_all_${Date.now()}.csv`, rows);
  };

  const handleMarkOverdueNow = async () => {
    if (selected.size === 0) {
      setSnack({ open: true, message: "No rows selected" });
      return;
    }
    try {
      setLoadingAction(true);
      
      // Mark only selected fees as overdue
      await Promise.all(
        Array.from(selected).map((id) =>
          dispatch(updateFee(id, { status: "Overdue" }))
        )
      );
      
      setSnack({ open: true, message: "Selected fees marked as Overdue" });
      clearSelection();
      
      // Refresh data immediately
      await dispatch(fetchFees(adminID));
      await dispatch(fetchFeeSummary(adminID));
    } catch (err) {
      setSnack({ open: true, message: err.message || "Failed to mark overdue" });
    } finally {
      setLoadingAction(false);
    }
  };

  const studentCount = filteredFees.length;
  const totalFees = summary?.totalFees ?? 0;
  const paidCount = summary?.paidCount ?? 0;
  const unpaidCount = summary?.unpaidCount ?? 0;
  const overdueCount = summary?.overdueCount ?? 0;

  const paymentRate = totalFees > 0 ? (paidCount / totalFees) * 100 : 0;

  return (
    <Box sx={{ p: 3, backgroundColor: '#f8fafc', minHeight: '100vh' }}>
      {/* Header Section */}
      <Box sx={{ mb: 4 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <Avatar sx={{ bgcolor: 'primary.main', mr: 2, width: 56, height: 56 }}>
            <AccountBalanceWalletIcon />
          </Avatar>
          <Box>
            <Typography variant="h4" fontWeight="bold" color="primary">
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
      <Card sx={{ mb: 3, backgroundColor: 'white', boxShadow: 2 }}>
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
                  color="success" 
                  startIcon={<DoneAllIcon />} 
                  onClick={handleBulkMarkPaid}
                  disabled={selected.size === 0}
                  size="small"
                >
                  Mark Paid ({selected.size})
                </Button>
                <Button 
                  variant="outlined" 
                  startIcon={<DownloadIcon />} 
                  onClick={handleExportAll}
                  size="small"
                >
                  Export All
                </Button>
                <Button 
                  variant="outlined" 
                  color="warning"
                  onClick={handleMarkOverdueNow}
                  size="small"
                >
                  Mark Overdue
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
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ 
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: 'white',
            boxShadow: 3
          }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <GroupsIcon sx={{ fontSize: 40, opacity: 0.8, mr: 2 }} />
                <Box>
                  <Typography variant="h3" fontWeight="bold">
                    {totalFees}
                  </Typography>
                  <Typography variant="subtitle2" sx={{ opacity: 0.9 }}>
                    Total Fees
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ 
            background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
            color: 'white',
            boxShadow: 3
          }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <PaidIcon sx={{ fontSize: 40, opacity: 0.8, mr: 2 }} />
                <Box>
                  <Typography variant="h3" fontWeight="bold">
                    {paidCount}
                  </Typography>
                  <Typography variant="subtitle2" sx={{ opacity: 0.9 }}>
                    Paid Fees
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ 
            background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
            color: 'white',
            boxShadow: 3
          }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <PendingIcon sx={{ fontSize: 40, opacity: 0.8, mr: 2 }} />
                <Box>
                  <Typography variant="h3" fontWeight="bold">
                    {unpaidCount}
                  </Typography>
                  <Typography variant="subtitle2" sx={{ opacity: 0.9 }}>
                    Unpaid Fees
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ 
            background: 'linear-gradient(135deg, #fd746c 0%, #ff9068 100%)',
            color: 'white',
            boxShadow: 3
          }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <WarningIcon sx={{ fontSize: 40, opacity: 0.8, mr: 2 }} />
                <Box>
                  <Typography variant="h3" fontWeight="bold">
                    {overdueCount}
                  </Typography>
                  <Typography variant="subtitle2" sx={{ opacity: 0.9 }}>
                    Overdue Fees
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Payment Progress */}
      <Card sx={{ mb: 3, boxShadow: 2 }}>
        <CardContent>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
            <Typography variant="h6" fontWeight="600">
              Payment Collection Rate
            </Typography>
            <Typography variant="h6" color="primary" fontWeight="600">
              {paymentRate.toFixed(1)}%
            </Typography>
          </Box>
          <LinearProgress 
            variant="determinate" 
            value={paymentRate} 
            sx={{ 
              height: 8, 
              borderRadius: 4,
              backgroundColor: theme.palette.grey[200],
              '& .MuiLinearProgress-bar': {
                backgroundColor: paymentRate > 70 ? theme.palette.success.main : 
                                paymentRate > 40 ? theme.palette.warning.main : 
                                theme.palette.error.main,
                borderRadius: 4
              }
            }}
          />
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 1 }}>
            <Typography variant="caption" color="text.secondary">
              Collected: {paidCount} / {totalFees}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Pending: {unpaidCount + overdueCount}
            </Typography>
          </Box>
        </CardContent>
      </Card>

      {/* Fees Table */}
      <Card sx={{ boxShadow: 3 }}>
        <CardContent sx={{ p: 0 }}>
          <Box sx={{ 
            p: 2, 
            backgroundColor: 'primary.main', 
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
                    size="small" 
                    onClick={selectAllOnPage}
                    sx={{ color: 'white', borderColor: 'white' }}
                    variant="outlined"
                  >
                    Select All
                  </Button>
                  <Button 
                    size="small" 
                    onClick={clearSelection}
                    sx={{ color: 'white', borderColor: 'white' }}
                    variant="outlined"
                  >
                    Clear
                  </Button>
                </Stack>
              </Grid>
            </Grid>
          </Box>

          <TableContainer>
            <Table>
              <TableHead sx={{ backgroundColor: 'grey.50' }}>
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
                    <TableCell colSpan={10} align="center" sx={{ py: 8 }}>
                      <CircularProgress />
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                        Loading fee records...
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : filteredFees.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={10} align="center" sx={{ py: 8 }}>
                      <ReceiptLongIcon sx={{ fontSize: 64, color: 'grey.300', mb: 2 }} />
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
                    const isOverdue = fee.status === "Overdue";
                    
                    return (
                      <TableRow 
                        key={fee._id} 
                        hover 
                        selected={isSelected}
                        sx={{ 
                          backgroundColor: isSelected ? 'action.selected' : 'inherit',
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
                        <TableCell align="right">
                          <Typography variant="body2" fontWeight="500">
                            {fee.amount ? `${fee.amount}` : "—"}
                          </Typography>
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
                            onChange={(e) => handleStatusChange(fee._id, e.target.value)}
                            size="small"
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
                              <MenuItem key={s} value={s} sx={{ color: getStatusColor(s, theme) }}>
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
          backgroundColor: 'primary.main', 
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

      {/* Bulk create dialog - UPDATED WITH CLASS SELECTOR */}
      <Dialog open={bulkOpen} onClose={closeBulkDialog} fullWidth maxWidth="sm">
        <DialogTitle sx={{ 
          backgroundColor: 'secondary.main', 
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
          <Button onClick={handleBulkCreate} variant="contained" color="secondary">
            Generate Challans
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