// src/pages/finance/Expenses.jsx
import React, { useState, useEffect, useMemo } from "react";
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
  Divider,
  Avatar,
  Chip,
  Stack,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  OutlinedInput,
  InputAdornment,
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import AddIcon from "@mui/icons-material/Add";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import ReceiptIcon from "@mui/icons-material/Receipt";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import EditIcon from "@mui/icons-material/Edit";
import SearchIcon from "@mui/icons-material/Search";
import FilterListIcon from "@mui/icons-material/FilterList";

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

const Expenses = () => {
  const [expenses, setExpenses] = useState([]);
  const [openDialog, setOpenDialog] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [currentExpense, setCurrentExpense] = useState(null);
  const [newExpense, setNewExpense] = useState({
    item: "",
    price: "",
    date: new Date().toISOString().split('T')[0],
    category: "",
    description: ""
  });
  const [snack, setSnack] = useState({ open: false, message: "" });
  const [loading, setLoading] = useState(false);
  const [monthFilter, setMonthFilter] = useState("");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");

  // Load expenses from localStorage on mount
  useEffect(() => {
    const savedExpenses = localStorage.getItem("schoolExpenses");
    if (savedExpenses) {
      try {
        const parsedExpenses = JSON.parse(savedExpenses);
        setExpenses(parsedExpenses);
      } catch (error) {
        console.error("Error loading expenses:", error);
      }
    }
  }, []);

  // Save expenses to localStorage whenever they change
  useEffect(() => {
    if (expenses.length > 0) {
      localStorage.setItem("schoolExpenses", JSON.stringify(expenses));
    } else {
      localStorage.removeItem("schoolExpenses");
    }
  }, [expenses]);

  /* ===================== SMART MONTH LOGIC ===================== */

  const firstExpenseMonth = useMemo(() => {
    if (!expenses.length) {
      // If no expenses exist, start from current month
      const now = new Date();
      return formatMonthYear(now);
    }

    const dates = expenses
      .map(exp => new Date(exp.date))
      .filter(date => !isNaN(date.getTime()));

    if (!dates.length) {
      const now = new Date();
      return formatMonthYear(now);
    }

    const earliest = dates.sort((a, b) => a - b)[0];
    return formatMonthYear(earliest);
  }, [expenses]);

  const monthOptions = useMemo(() => {
    const startDate = parseMonthYear(firstExpenseMonth);
    const list = [];

    // Generate 8 months starting from the earliest expense month
    for (let i = 0; i < 8; i++) {
      const d = new Date(startDate);
      d.setMonth(d.getMonth() + i);
      list.push(formatMonthYear(d));
    }

    return list;
  }, [firstExpenseMonth]);

  // Set initial month filter
  useEffect(() => {
    if (!monthFilter && monthOptions.length) {
      setMonthFilter(monthOptions[0]);
    }
  }, [monthOptions, monthFilter]);

  /* ===================== FILTERED EXPENSES ===================== */

  const filteredExpenses = useMemo(() => {
    return expenses.filter(expense => {
      // Month filter
      const expenseDate = new Date(expense.date);
      const expenseMonthYear = formatMonthYear(expenseDate);
      const monthMatch = monthFilter ? expenseMonthYear === monthFilter : true;

      // Search filter
      const searchMatch = search
        ? expense.item?.toLowerCase().includes(search.toLowerCase()) ||
          expense.description?.toLowerCase().includes(search.toLowerCase()) ||
          expense.category?.toLowerCase().includes(search.toLowerCase())
        : true;

      // Category filter
      const categoryMatch = categoryFilter
        ? expense.category === categoryFilter
        : true;

      return monthMatch && searchMatch && categoryMatch;
    });
  }, [expenses, monthFilter, search, categoryFilter]);

  /* ===================== SUMMARY CALCULATIONS ===================== */

  const getTotalExpenses = useMemo(() => {
    return filteredExpenses.reduce((sum, exp) => sum + parseFloat(exp.price || 0), 0);
  }, [filteredExpenses]);

  const getSelectedMonthExpenses = useMemo(() => {
    if (!monthFilter) return 0;
    
    return expenses
      .filter(exp => {
        const expenseDate = new Date(exp.date);
        const expenseMonthYear = formatMonthYear(expenseDate);
        return expenseMonthYear === monthFilter;
      })
      .reduce((sum, exp) => sum + parseFloat(exp.price || 0), 0);
  }, [expenses, monthFilter]);

  const getUniqueCategories = useMemo(() => {
    const categories = new Set();
    filteredExpenses.forEach(exp => {
      if (exp.category) categories.add(exp.category);
    });
    return Array.from(categories);
  }, [filteredExpenses]);

  /* ===================== HANDLERS ===================== */

  const handleOpenDialog = () => {
    setEditMode(false);
    setCurrentExpense(null);
    setNewExpense({
      item: "",
      price: "",
      date: new Date().toISOString().split('T')[0],
      category: "",
      description: ""
    });
    setOpenDialog(true);
  };

  const handleEditExpense = (expense) => {
    setEditMode(true);
    setCurrentExpense(expense);
    setNewExpense({
      item: expense.item,
      price: expense.price,
      date: expense.date,
      category: expense.category || "",
      description: expense.description || ""
    });
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditMode(false);
    setCurrentExpense(null);
    setNewExpense({
      item: "",
      price: "",
      date: new Date().toISOString().split('T')[0],
      category: "",
      description: ""
    });
  };

  const handleAddExpense = () => {
    if (!newExpense.item || !newExpense.price) {
      setSnack({ open: true, message: "Please fill in item name and price" });
      return;
    }

    if (parseFloat(newExpense.price) <= 0) {
      setSnack({ open: true, message: "Price must be greater than 0" });
      return;
    }

    setLoading(true);

    setTimeout(() => {
      if (editMode && currentExpense) {
        // Update existing expense
        const updatedExpenses = expenses.map(exp =>
          exp.id === currentExpense.id
            ? { ...exp, ...newExpense }
            : exp
        );
        setExpenses(updatedExpenses);
        setSnack({ open: true, message: "Expense updated successfully" });
      } else {
        // Add new expense
        const expense = {
          id: Date.now(),
          ...newExpense,
          createdAt: new Date().toISOString()
        };
        setExpenses([expense, ...expenses]);
        setSnack({ open: true, message: "Expense added successfully" });
      }

      setLoading(false);
      handleCloseDialog();
    }, 500);
  };

  const handleDeleteExpense = (id) => {
    if (!window.confirm("Are you sure you want to delete this expense?")) {
      return;
    }

    setLoading(true);
    setTimeout(() => {
      const updatedExpenses = expenses.filter(exp => exp.id !== id);
      setExpenses(updatedExpenses);
      setSnack({ open: true, message: "Expense deleted successfully" });
      setLoading(false);
    }, 300);
  };

  const formatDate = (dateStr) => {
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric' 
      });
    } catch (error) {
      return dateStr;
    }
  };

  return (
    <Box sx={{ p: 3, backgroundColor: '#f5f5f5', minHeight: '100vh' }}>
      {/* Header Section */}
      <Box sx={{ mb: 4 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <Avatar sx={{ bgcolor: '#1976d2', mr: 2, width: 56, height: 56 }}>
            <ShoppingCartIcon />
          </Avatar>
          <Box>
            <Typography variant="h4" fontWeight="bold" color="#1976d2">
              School Expenses
            </Typography>
            <Typography variant="subtitle1" color="text.secondary">
              Track and manage all school expenditures
            </Typography>
          </Box>
        </Box>
        <Divider />
      </Box>

      {/* Filters Row */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} md={8}>
          <Card sx={{ backgroundColor: 'white', boxShadow: 1 }}>
            <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
                <FormControl size="small" sx={{ minWidth: 180 }}>
                  <InputLabel>Month</InputLabel>
                  <Select
                    label="Month"
                    value={monthFilter}
                    onChange={(e) => setMonthFilter(e.target.value)}
                  >
                    {monthOptions.map(m => (
                      <MenuItem key={m} value={m}>{m}</MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <FormControl size="small" sx={{ minWidth: 150 }}>
                  <InputLabel>Category</InputLabel>
                  <Select
                    label="Category"
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                  >
                    <MenuItem value="">All Categories</MenuItem>
                    {getUniqueCategories.map(cat => (
                      <MenuItem key={cat} value={cat}>{cat}</MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <OutlinedInput
                  placeholder="Search expenses..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  size="small"
                  sx={{ minWidth: 200 }}
                  endAdornment={
                    <InputAdornment position="end">
                      <SearchIcon />
                    </InputAdornment>
                  }
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} md={4}>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleOpenDialog}
            fullWidth
            size="large"
            sx={{ 
              height: '100%',
              backgroundColor: '#1976d2',
              '&:hover': { backgroundColor: '#1565c0' }
            }}
          >
            Add New Expense
          </Button>
        </Grid>
      </Grid>

      {/* Summary Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={4}>
          <Card sx={{
            backgroundColor: 'white',
            borderLeft: '4px solid #1976d2',
            boxShadow: 1
          }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    Total Expenses
                  </Typography>
                  <Typography variant="h4" fontWeight="bold" color="#1976d2">
                    Rs. {getTotalExpenses.toLocaleString()}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {filteredExpenses.length} items
                  </Typography>
                </Box>
                <ReceiptIcon sx={{ fontSize: 48, color: '#1976d2', opacity: 0.3 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={4}>
          <Card sx={{
            backgroundColor: 'white',
            borderLeft: '4px solid #2e7d32',
            boxShadow: 1
          }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    {monthFilter || "Selected Month"}
                  </Typography>
                  <Typography variant="h4" fontWeight="bold" color="#2e7d32">
                    Rs. {getSelectedMonthExpenses.toLocaleString()}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    For selected month
                  </Typography>
                </Box>
                <TrendingUpIcon sx={{ fontSize: 48, color: '#2e7d32', opacity: 0.3 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={4}>
          <Card sx={{
            backgroundColor: 'white',
            borderLeft: '4px solid #616161',
            boxShadow: 1
          }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    All-Time Total
                  </Typography>
                  <Typography variant="h4" fontWeight="bold" color="#616161">
                    Rs. {expenses.reduce((sum, exp) => sum + parseFloat(exp.price || 0), 0).toLocaleString()}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {expenses.length} total items
                  </Typography>
                </Box>
                <ShoppingCartIcon sx={{ fontSize: 48, color: '#616161', opacity: 0.3 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Expenses Table */}
      <Card sx={{ boxShadow: 2 }}>
        <CardContent sx={{ p: 0 }}>
          <Box sx={{
            p: 2,
            backgroundColor: '#1976d2',
            color: 'white',
            borderTopLeftRadius: 8,
            borderTopRightRadius: 8,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <Typography variant="h6" fontWeight="600">
              Expense Records {filteredExpenses.length > 0 && `(${filteredExpenses.length})`}
            </Typography>
            {monthFilter && (
              <Chip 
                label={`Viewing: ${monthFilter}`}
                size="small"
                sx={{ backgroundColor: 'rgba(255,255,255,0.2)', color: 'white' }}
              />
            )}
          </Box>

          <TableContainer>
            <Table>
              <TableHead sx={{ backgroundColor: '#fafafa' }}>
                <TableRow>
                  <TableCell><strong>Date</strong></TableCell>
                  <TableCell><strong>Item Name</strong></TableCell>
                  <TableCell><strong>Category</strong></TableCell>
                  <TableCell><strong>Description</strong></TableCell>
                  <TableCell align="right"><strong>Price (Rs.)</strong></TableCell>
                  <TableCell align="center"><strong>Actions</strong></TableCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {loading && filteredExpenses.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 8 }}>
                      <CircularProgress />
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                        Loading expenses...
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : filteredExpenses.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 8 }}>
                      <ShoppingCartIcon sx={{ fontSize: 64, color: '#bdbdbd', mb: 2 }} />
                      <Typography variant="h6" color="text.secondary">
                        No expenses found
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                        {search || categoryFilter || monthFilter !== monthOptions[0] 
                          ? 'Try adjusting your filters' 
                          : 'Click "Add New Expense" to get started'}
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredExpenses.map((expense) => (
                    <TableRow 
                      key={expense.id}
                      hover
                      sx={{ '&:last-child td': { borderBottom: 0 } }}
                    >
                      <TableCell>
                        <Chip 
                          label={formatDate(expense.date)}
                          size="small"
                          variant="outlined"
                        />
                      </TableCell>
                      <TableCell>
                        <Typography variant="subtitle2" fontWeight="500">
                          {expense.item}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip 
                          label={expense.category || "Uncategorized"}
                          size="small"
                          variant="outlined"
                          color={expense.category ? "primary" : "default"}
                        />
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" color="text.secondary">
                          {expense.description || "—"}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Typography variant="body1" fontWeight="600" color="#1976d2">
                          Rs. {parseFloat(expense.price).toLocaleString()}
                        </Typography>
                      </TableCell>
                      <TableCell align="center">
                        <Stack direction="row" spacing={1} justifyContent="center">
                          <Tooltip title="Edit expense">
                            <IconButton
                              onClick={() => handleEditExpense(expense)}
                              size="small"
                              color="primary"
                            >
                              <EditIcon />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Delete expense">
                            <IconButton
                              onClick={() => handleDeleteExpense(expense.id)}
                              size="small"
                              color="error"
                            >
                              <DeleteIcon />
                            </IconButton>
                          </Tooltip>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>

          {filteredExpenses.length > 0 && (
            <Box sx={{ 
              p: 3, 
              backgroundColor: '#f5f5f5',
              borderTop: '2px solid #e0e0e0'
            }}>
              <Grid container justifyContent="space-between" alignItems="center">
                <Grid item>
                  <Typography variant="body2" color="text.secondary">
                    Showing {filteredExpenses.length} of {expenses.length} expenses
                    {monthFilter && ` for ${monthFilter}`}
                  </Typography>
                </Grid>
                <Grid item>
                  <Card sx={{ backgroundColor: '#1976d2', color: 'white' }}>
                    <CardContent sx={{ py: 1, px: 3 }}>
                      <Typography variant="subtitle2" gutterBottom>
                        Filtered Total
                      </Typography>
                      <Typography variant="h5" fontWeight="bold">
                        Rs. {getTotalExpenses.toLocaleString()}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
              </Grid>
            </Box>
          )}
        </CardContent>
      </Card>

      {/* Add/Edit Expense Dialog */}
      <Dialog 
        open={openDialog} 
        onClose={handleCloseDialog} 
        fullWidth 
        maxWidth="sm"
      >
        <DialogTitle sx={{
          backgroundColor: '#1976d2',
          color: 'white',
          borderBottom: 1,
          borderColor: 'divider'
        }}>
          {editMode ? 'Edit Expense' : 'Add New Expense'}
        </DialogTitle>
        <DialogContent dividers sx={{ p: 3 }}>
          <TextField
            label="Item Name *"
            value={newExpense.item}
            onChange={(e) => setNewExpense({ ...newExpense, item: e.target.value })}
            fullWidth
            margin="normal"
            variant="outlined"
            placeholder="e.g., Stationery, Electricity Bill"
          />
          <TextField
            label="Price (Rs.) *"
            value={newExpense.price}
            onChange={(e) => setNewExpense({ ...newExpense, price: e.target.value })}
            type="number"
            fullWidth
            margin="normal"
            variant="outlined"
            inputProps={{ min: 0, step: "0.01" }}
          />
          <TextField
            label="Date *"
            type="date"
            InputLabelProps={{ shrink: true }}
            value={newExpense.date}
            onChange={(e) => setNewExpense({ ...newExpense, date: e.target.value })}
            fullWidth
            margin="normal"
            variant="outlined"
          />
          <TextField
            label="Category"
            value={newExpense.category}
            onChange={(e) => setNewExpense({ ...newExpense, category: e.target.value })}
            fullWidth
            margin="normal"
            variant="outlined"
            placeholder="e.g., Utilities, Supplies, Maintenance"
          />
          <TextField
            label="Description"
            value={newExpense.description}
            onChange={(e) => setNewExpense({ ...newExpense, description: e.target.value })}
            fullWidth
            margin="normal"
            variant="outlined"
            multiline
            rows={3}
            placeholder="Additional details about this expense"
          />
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={handleCloseDialog} disabled={loading}>
            Cancel
          </Button>
          <Button 
            onClick={handleAddExpense} 
            variant="contained"
            disabled={loading}
            startIcon={loading ? <CircularProgress size={20} /> : null}
          >
            {editMode ? 'Update Expense' : 'Add Expense'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar for notifications */}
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

export default Expenses;