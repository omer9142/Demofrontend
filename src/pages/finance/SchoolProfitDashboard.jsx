import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
    Paper, Box, Typography, Grid, Card, CardContent, FormControl,
    InputLabel, Select, MenuItem, Divider, CircularProgress
} from '@mui/material';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import ReceiptIcon from '@mui/icons-material/Receipt';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import CheckroomIcon from '@mui/icons-material/Checkroom';
import MoneyOffIcon from '@mui/icons-material/MoneyOff';
import PaidIcon from '@mui/icons-material/Paid';
import BadgeIcon from '@mui/icons-material/Badge';
import { getProfitSummary } from '../../redux/ProfitRelated/profitHandle';
import { fetchFees } from '../../redux/feeRelated/feeHandle';

// Month names constant (moved outside component to avoid dependency issues)
const MONTH_NAMES = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
];

// Helper function to format month label (moved outside component to avoid dependency issues)
const formatMonthLabel = (monthYear, monthNames, isCurrent = false) => {
    const [month, year] = monthYear.split('/').map(Number);
    const label = `${monthNames[month - 1]} ${year}`;
    return isCurrent ? `${label} (Current)` : label;
};

const SchoolProfitDashboard = () => {
    const dispatch = useDispatch();
    const { profitData, loading, error } = useSelector((state) => state.profit);
    const { currentUser } = useSelector((state) => state.user);
    
    // Get fee data to determine earliest month (fees are the main revenue source)
    const feeDataWrapper = useSelector((state) => state.fee) || {};
    
    // ✅ FIX: Wrap fees extraction in useMemo to avoid it changing on every render
    const fees = useMemo(() => {
        const wrapper = feeDataWrapper.fees || {};
        return wrapper.fees || [];
    }, [feeDataWrapper]);
    
    // Initialize with current month in "M/YYYY" format
    const [dateRange, setDateRange] = useState(() => {
        const currentDate = new Date();
        const currentMonth = currentDate.getMonth() + 1;
        const currentYear = currentDate.getFullYear();
        return `${currentMonth}/${currentYear}`;
    });

    // Get adminID helper (same as FinanceHome)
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

    // Fetch fees data on mount to determine earliest month
    useEffect(() => {
        if (!adminID) return;
        dispatch(fetchFees(adminID));
    }, [dispatch, adminID]);

    const loadProfitData = useCallback(() => {
        const filters = {};
        
        if (dateRange !== 'all') {
            // Parse the dateRange in "M/YYYY" format
            const [month, year] = dateRange.split('/').map(Number);
            const selectedMonth = month - 1; // Convert to 0-indexed
            
            // Create dates in local timezone to avoid timezone conversion issues
            const startDate = new Date(year, selectedMonth, 1);
            const endDate = new Date(year, selectedMonth + 1, 0);
            
            // Set time to beginning and end of day
            startDate.setHours(0, 0, 0, 0);
            endDate.setHours(23, 59, 59, 999);
            
            // Format dates in a way that backend can understand
            filters.startDate = startDate.toISOString();
            filters.endDate = endDate.toISOString();
            
            console.log('Selected month:', dateRange, 'Start:', startDate, 'End:', endDate);
        }
        
        // Check if currentUser is Finance or Admin
        const isFinanceUser = currentUser.role === 'Finance' || currentUser.school;
        
        console.log('Current User:', currentUser);
        
        if (isFinanceUser && currentUser.school) {
            // Finance user - use school name
            console.log('Using school name:', currentUser.school);
            dispatch(getProfitSummary(currentUser.school, filters, true)); // true = isSchoolName
        } else {
            // Admin user - use admin ID
            console.log('Using admin ID:', currentUser._id);
            dispatch(getProfitSummary(currentUser._id, filters, false)); // false = is ID
        }
    }, [dateRange, dispatch, currentUser]);

    useEffect(() => {
        loadProfitData();
    }, [loadProfitData]);

    // Generate month options starting from earliest fee data to current + 6 months
    // This matches the exact logic from FinanceHome
    const monthOptions = useMemo(() => {
        if (fees.length === 0) {
            // Fallback to current month if no fees
            const currentDate = new Date();
            const currentMonth = currentDate.getMonth() + 1;
            const currentYear = currentDate.getFullYear();
            return [{
                value: `${currentMonth}/${currentYear}`,
                label: formatMonthLabel(`${currentMonth}/${currentYear}`, MONTH_NAMES, true)
            }];
        }

        // Extract all months from fees (same logic as FinanceHome)
        const monthYears = fees
            .map(fee => {
                if (!fee.month && !fee.dueDate) return null;

                const monthNames = [
                    "january", "february", "march", "april", "may", "june",
                    "july", "august", "september", "october", "november", "december"
                ];

                let monthNum = null;
                let year = null;

                // Try to find month name in the fee.month string
                if (fee.month) {
                    const feeLower = fee.month.toLowerCase();
                    for (let i = 0; i < monthNames.length; i++) {
                        if (feeLower.includes(monthNames[i]) || feeLower.includes(monthNames[i].substring(0, 3))) {
                            monthNum = i + 1;
                            break;
                        }
                    }

                    // Try to extract year from the fee.month string
                    const yearMatch = fee.month.match(/\b(20\d{2})\b/);
                    if (yearMatch) {
                        year = parseInt(yearMatch[1]);
                    }
                }

                // If no year found in month string, get it from dueDate
                if (monthNum && !year && fee.dueDate) {
                    const dueDate = new Date(fee.dueDate);
                    year = dueDate.getFullYear();
                }

                // If still no month/year, try to get both from dueDate
                if (!monthNum && fee.dueDate) {
                    const dueDate = new Date(fee.dueDate);
                    monthNum = dueDate.getMonth() + 1;
                    year = dueDate.getFullYear();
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
            return [{
                value: `${currentMonth}/${currentYear}`,
                label: formatMonthLabel(`${currentMonth}/${currentYear}`, MONTH_NAMES, true)
            }];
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
                    label: formatMonthLabel(monthYearValue, MONTH_NAMES, isCurrent)
                });
            }

            tempMonth++;
            if (tempMonth > 12) {
                tempMonth = 1;
                tempYear++;
            }
        }

        return options;
    }, [fees]);

    // Get current month name for display
    const getCurrentMonthName = () => {
        if (dateRange) {
            const [month, year] = dateRange.split('/').map(Number);
            return `${MONTH_NAMES[month - 1]} ${year}`;
        }
        return '';
    };

    const currentMonthName = getCurrentMonthName();

    if (loading) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px' }}>
                <CircularProgress />
                <Typography sx={{ ml: 2 }}>Loading profit summary...</Typography>
            </Box>
        );
    }

    if (error) {
        return (
            <Box sx={{ p: 3, textAlign: 'center' }}>
                <Typography variant="h6" color="error">
                    Error loading profit summary: {error}
                </Typography>
            </Box>
        );
    }

    const revenue = profitData?.revenue || { 
        studentFees: { amount: 0, count: 0 }, 
        bookSalesProfit: { amount: 0, count: 0 }, 
        uniformSalesProfit: { amount: 0, count: 0 },
        total: 0 
    };
    const expenses = profitData?.expenses || { 
        schoolExpenses: { amount: 0, count: 0 }, 
        teacherSalaries: { amount: 0, count: 0 }, 
        workerSalaries: { amount: 0, count: 0 },
        total: 0 
    };
    const netProfit = profitData?.netProfit || 0;
    const profitMargin = profitData?.profitMargin || 0;

    const isProfit = netProfit >= 0;

    return (
        <Box sx={{ width: '100%', p: 3 }}>
            {/* Header */}
            <Box sx={{ mb: 4 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    <AccountBalanceWalletIcon sx={{ fontSize: 40, mr: 2, color: 'primary.main' }} />
                    <Typography variant="h4" sx={{ fontWeight: 600 }}>
                        School Profit Dashboard
                    </Typography>
                </Box>
                <Typography variant="body1" color="text.secondary">
                    Complete financial overview of school revenue, expenses, and net profit
                </Typography>
            </Box>

            {/* Date Range Filter */}
            <Paper sx={{ p: 3, mb: 3 }}>
                <FormControl sx={{ minWidth: 250 }}>
                    <InputLabel>Select Month</InputLabel>
                    <Select
                        value={dateRange}
                        label="Select Month"
                        onChange={(e) => setDateRange(e.target.value)}
                    >
                        {monthOptions.map((option) => (
                            <MenuItem key={option.value} value={option.value}>
                                {option.label}
                            </MenuItem>
                        ))}
                    </Select>
                </FormControl>
                <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                    Showing data for: {dateRange === 'all' ? 'All Time' : currentMonthName}
                </Typography>
            </Paper>

            {/* Main Summary Cards */}
            <Grid container spacing={3} sx={{ mb: 4 }}>
                {/* Total Revenue */}
                <Grid item xs={12} md={6} lg={3}>
                    <Card sx={{ 
                        bgcolor: '#e8f5e9', 
                        borderLeft: '6px solid #4caf50',
                        height: '100%'
                    }}>
                        <CardContent>
                            <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                                <TrendingUpIcon sx={{ color: '#4caf50', fontSize: 32, mr: 1 }} />
                                <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600 }}>
                                    Total Revenue
                                </Typography>
                            </Box>
                            <Typography variant="h4" sx={{ fontWeight: 700, color: '#4caf50', mb: 1 }}>
                                Rs. {revenue.total.toLocaleString()}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                                {currentMonthName}
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>

                {/* Total Expenses */}
                <Grid item xs={12} md={6} lg={3}>
                    <Card sx={{ 
                        bgcolor: '#ffebee', 
                        borderLeft: '6px solid #f44336',
                        height: '100%'
                    }}>
                        <CardContent>
                            <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                                <TrendingDownIcon sx={{ color: '#f44336', fontSize: 32, mr: 1 }} />
                                <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600 }}>
                                    Total Expenses
                                </Typography>
                            </Box>
                            <Typography variant="h4" sx={{ fontWeight: 700, color: '#f44336', mb: 1 }}>
                                Rs. {expenses.total.toLocaleString()}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                                {currentMonthName}
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>

                {/* Net Profit/Loss */}
                <Grid item xs={12} md={6} lg={3}>
                    <Card sx={{ 
                        bgcolor: isProfit ? '#e3f2fd' : '#fff3e0', 
                        borderLeft: `6px solid ${isProfit ? '#2196f3' : '#ff9800'}`,
                        height: '100%'
                    }}>
                        <CardContent>
                            <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                                <AccountBalanceWalletIcon sx={{ color: isProfit ? '#2196f3' : '#ff9800', fontSize: 32, mr: 1 }} />
                                <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600 }}>
                                    {isProfit ? 'Net Profit' : 'Net Loss'}
                                </Typography>
                            </Box>
                            <Typography variant="h4" sx={{ fontWeight: 700, color: isProfit ? '#2196f3' : '#ff9800', mb: 1 }}>
                                Rs. {Math.abs(netProfit).toLocaleString()}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                                {currentMonthName}
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>

                {/* Profit Margin */}
                <Grid item xs={12} md={6} lg={3}>
                    <Card sx={{ 
                        bgcolor: '#f3e5f5', 
                        borderLeft: '6px solid #9c27b0',
                        height: '100%'
                    }}>
                        <CardContent>
                            <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                                <TrendingUpIcon sx={{ color: '#9c27b0', fontSize: 32, mr: 1 }} />
                                <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600 }}>
                                    Profit Margin
                                </Typography>
                            </Box>
                            <Typography variant="h4" sx={{ fontWeight: 700, color: '#9c27b0', mb: 1 }}>
                                {profitMargin.toFixed(2)}%
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                                {currentMonthName}
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
            </Grid>

            <Divider sx={{ my: 4 }} />

            {/* Revenue Breakdown */}
            <Paper sx={{ p: 3, mb: 3 }}>
                <Typography variant="h5" sx={{ fontWeight: 600, mb: 3 }}>
                    Revenue Breakdown
                </Typography>
                <Grid container spacing={3}>
                    <Grid item xs={12} md={4}>
                        <Card sx={{ bgcolor: '#e3f2fd', height: '100%' }}>
                            <CardContent>
                                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                                    <ReceiptIcon sx={{ color: '#2196f3', mr: 1 }} />
                                    <Typography variant="h6" sx={{ fontWeight: 600 }}>
                                        Student Fees
                                    </Typography>
                                </Box>
                                <Typography variant="h4" sx={{ fontWeight: 700, color: '#2196f3', mb: 1 }}>
                                    Rs. {revenue.studentFees.amount.toLocaleString()}
                                </Typography>
                                <Typography variant="body2" color="text.secondary">
                                    {revenue.studentFees.count} fee payments
                                </Typography>
                            </CardContent>
                        </Card>
                    </Grid>

                    <Grid item xs={12} md={4}>
                        <Card sx={{ bgcolor: '#e8f5e9', height: '100%' }}>
                            <CardContent>
                                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                                    <MenuBookIcon sx={{ color: '#4caf50', mr: 1 }} />
                                    <Typography variant="h6" sx={{ fontWeight: 600 }}>
                                        Book Sales Profit
                                    </Typography>
                                </Box>
                                <Typography variant="h4" sx={{ fontWeight: 700, color: '#4caf50', mb: 1 }}>
                                    Rs. {revenue.bookSalesProfit.amount.toLocaleString()}
                                </Typography>
                                <Typography variant="body2" color="text.secondary">
                                    {revenue.bookSalesProfit.count} book sales
                                </Typography>
                            </CardContent>
                        </Card>
                    </Grid>

                    <Grid item xs={12} md={4}>
                        <Card sx={{ bgcolor: '#f3e5f5', height: '100%' }}>
                            <CardContent>
                                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                                    <CheckroomIcon sx={{ color: '#9c27b0', mr: 1 }} />
                                    <Typography variant="h6" sx={{ fontWeight: 600 }}>
                                        Uniform Sales Profit
                                    </Typography>
                                </Box>
                                <Typography variant="h4" sx={{ fontWeight: 700, color: '#9c27b0', mb: 1 }}>
                                    Rs. {revenue.uniformSalesProfit.amount.toLocaleString()}
                                </Typography>
                                <Typography variant="body2" color="text.secondary">
                                    {revenue.uniformSalesProfit.count} uniform sales
                                </Typography>
                            </CardContent>
                        </Card>
                    </Grid>
                </Grid>
            </Paper>

            {/* Expense Breakdown */}
            <Paper sx={{ p: 3 }}>
                <Typography variant="h5" sx={{ fontWeight: 600, mb: 3 }}>
                    Expense Breakdown
                </Typography>
                <Grid container spacing={3}>
                    <Grid item xs={12} md={4}>
                        <Card sx={{ bgcolor: '#fff3e0', height: '100%' }}>
                            <CardContent>
                                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                                    <MoneyOffIcon sx={{ color: '#ff9800', mr: 1 }} />
                                    <Typography variant="h6" sx={{ fontWeight: 600 }}>
                                        School Expenses
                                    </Typography>
                                </Box>
                                <Typography variant="h4" sx={{ fontWeight: 700, color: '#ff9800', mb: 1 }}>
                                    Rs. {expenses.schoolExpenses.amount.toLocaleString()}
                                </Typography>
                                <Typography variant="body2" color="text.secondary">
                                    {expenses.schoolExpenses.count} expense records
                                </Typography>
                            </CardContent>
                        </Card>
                    </Grid>

                    <Grid item xs={12} md={4}>
                        <Card sx={{ bgcolor: '#ffebee', height: '100%' }}>
                            <CardContent>
                                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                                    <PaidIcon sx={{ color: '#f44336', mr: 1 }} />
                                    <Typography variant="h6" sx={{ fontWeight: 600 }}>
                                        Teacher Salaries
                                    </Typography>
                                </Box>
                                <Typography variant="h4" sx={{ fontWeight: 700, color: '#f44336', mb: 1 }}>
                                    Rs. {expenses.teacherSalaries.amount.toLocaleString()}
                                </Typography>
                                <Typography variant="body2" color="text.secondary">
                                    {expenses.teacherSalaries.count} salary payments
                                </Typography>
                            </CardContent>
                        </Card>
                    </Grid>

                    <Grid item xs={12} md={4}>
                        <Card sx={{ bgcolor: '#e0f2f1', height: '100%' }}>
                            <CardContent>
                                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                                    <BadgeIcon sx={{ color: '#009688', mr: 1 }} />
                                    <Typography variant="h6" sx={{ fontWeight: 600 }}>
                                        Worker Salaries
                                    </Typography>
                                </Box>
                                <Typography variant="h4" sx={{ fontWeight: 700, color: '#009688', mb: 1 }}>
                                    Rs. {expenses.workerSalaries.amount.toLocaleString()}
                                </Typography>
                                <Typography variant="body2" color="text.secondary">
                                    {expenses.workerSalaries.count} salary payments
                                </Typography>
                            </CardContent>
                        </Card>
                    </Grid>
                </Grid>
            </Paper>
        </Box>
    );
};

export default SchoolProfitDashboard;