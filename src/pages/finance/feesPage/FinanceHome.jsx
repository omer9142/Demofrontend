import React, { useEffect, useState, useMemo, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchFees,
  fetchFeeSummary,
  updateFee,
  deleteFee,
  createFee,
  createBulkFees,
} from "../../../redux/feeRelated/feeHandle";
import { getAllSclasses } from "../../../redux/sclassRelated/sclassHandle";

import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Select,
  MenuItem,
  IconButton,
  Snackbar,
  Button,
  FormControl,
  InputLabel,
  OutlinedInput,
  InputAdornment,
  Stack,
  Divider,
  Avatar,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import DownloadIcon from "@mui/icons-material/Download";
import SearchIcon from "@mui/icons-material/Search";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import PaidIcon from "@mui/icons-material/Paid";
import PendingIcon from "@mui/icons-material/Pending";
import WarningIcon from "@mui/icons-material/Warning";
import GroupsIcon from "@mui/icons-material/Groups";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";

// Import the new components
import FeeTableSection from './FeeTableSection';
import FeeDialogs from './FeeDialogs';

const exportToCsv = (filename, rows) => {
  if (!rows || !rows.length) {
    console.warn("No data to export");
    return;
  }

  const headers = Object.keys(rows[0]);

  const escapeCSVValue = (value) => {
    if (value === null || value === undefined || value === '') {
      return '';
    }

    let stringValue = String(value);
    stringValue = stringValue.replace(/(\r\n|\n|\r)/g, ' ').trim();
    stringValue = stringValue.replace(/"/g, '""');
    return `"${stringValue}"`;
  };

  const csvRows = [];
  csvRows.push(headers.map(escapeCSVValue).join(','));

  rows.forEach(row => {
    const values = headers.map(header => escapeCSVValue(row[header]));
    csvRows.push(values.join(','));
  });

  const csvContent = csvRows.join('\r\n');
  const BOM = '\uFEFF';
  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });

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

// Helper to check if a fee is overdue
const isOverdueStatus = (fee) => {
  if (fee.status === "Paid") return false;
  if (!fee.dueDate) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dueDate = new Date(fee.dueDate);
  dueDate.setHours(0, 0, 0, 0);
  return today > dueDate;
};

// Get computed status (automatic overdue detection)
const getComputedStatus = (fee) => {
  if (fee.status === "Paid") return "Paid";
  if (isOverdueStatus(fee)) return "Overdue";
  return "Unpaid";
};

const getReadableClassName = (sclassName, allClasses = []) => {
  if (!sclassName) return "—";

  if (typeof sclassName === "string" && sclassName.length === 24) {
    const foundClass = allClasses.find(cls => cls._id === sclassName);
    return foundClass ? getReadableClassName(foundClass.sclassName) : "—";
  }

  if (typeof sclassName === "string") {
    return sclassName;
  }

  if (typeof sclassName === "object" && sclassName.sclassName) {
    return sclassName.sclassName;
  }

  if (typeof sclassName === "object" && sclassName.name) {
    return sclassName.name;
  }

  return "—";
};

const FinanceHome = () => {
  const dispatch = useDispatch();
  const { fees: feeDataWrapper = { fees: [] }, summary = {}, loading, error } = useSelector(
    (state) => state.fee
  ) || {};
  const fees = feeDataWrapper.fees || [];

  const { currentUser } = useSelector((state) => state.user);
  const { sclassesList = [] } = useSelector((state) => state.sclass) || {};

  // Local state synced with Redux fees
  const [localFees, setLocalFees] = useState([]);
  
  // Track pending updates to show loading state
  const [pendingUpdates, setPendingUpdates] = useState(new Set());

  // UI state
  const [snack, setSnack] = useState({ open: false, message: "" });
  const [bulkOpen, setBulkOpen] = useState(false);
  const [discountDialogOpen, setDiscountDialogOpen] = useState(false);
  const [selectedFeeForDiscount, setSelectedFeeForDiscount] = useState(null);
  const [challanDialogOpen, setChallanDialogOpen] = useState(false);
  const [selectedFeeForChallan, setSelectedFeeForChallan] = useState(null);
  const [discountedAmount, setDiscountedAmount] = useState("");
  const [bulkParams, setBulkParams] = useState({ 
    classIds: [],  
    amount: "", 
    dueDate: "",
    month: new Date().toLocaleString('default', { month: 'long' }), 
    remarks: "",
    annualFee: "",
    admissionFee: "",
    examFee: "",
    otherFee: ""
  });
  const [selected, setSelected] = useState(new Set());
  const [filterStatus, setFilterStatus] = useState("");
  const [search, setSearch] = useState("");
  const [loadingAction, setLoadingAction] = useState(false);

  const [selectedMonth, setSelectedMonth] = useState(() => {
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth() + 1;
    const currentYear = currentDate.getFullYear();
    return `${currentMonth}/${currentYear}`;
  });

  const [isInitialLoad, setIsInitialLoad] = useState(true);

  const getAdminID = () => {
    if (currentUser?.adminID) {
      return currentUser.adminID;
    }

    if (currentUser?._id) {
      return currentUser._id;
    }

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

  useEffect(() => {
    if (!adminID) {
      setSnack({ open: true, message: "adminID not provided — please re-login" });
      return;
    }
    dispatch(fetchFees(adminID));
    dispatch(fetchFeeSummary(adminID));
    dispatch(getAllSclasses(adminID, "sclass"));
  }, [dispatch, adminID]);

  // Sync local state with Redux fees (after server updates)
  useEffect(() => {
    setLocalFees(fees);
  }, [fees]);

  useEffect(() => {
    if (!isInitialLoad || fees.length === 0) return;
    setIsInitialLoad(false);
  }, [fees, isInitialLoad]);

  useEffect(() => {
    if (error) setSnack({ open: true, message: error });
  }, [error]);
  
  const MONTH_NAMES = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];
  const MONTH_SHORT = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
  ];

  const formatMonthForCSV = (monthYear) => {
    if (!monthYear) return "N/A";
    const [month, year] = monthYear.split("/").map(Number);
    if (!month || !year) return monthYear;
    return `${MONTH_SHORT[month - 1]}-${year}`;
  };

  const formatMonthLabel = (monthYear, isCurrent = false) => {
    const [month, year] = monthYear.split('/').map(Number);
    const label = `${MONTH_NAMES[month - 1]} ${year}`;
    return isCurrent ? `${label} (Current)` : label;
  };

  const monthOptions = useMemo(() => {
    if (fees.length === 0) {
      const currentDate = new Date();
      const currentMonth = currentDate.getMonth() + 1;
      const currentYear = currentDate.getFullYear();
      return [{ value: `${currentMonth}/${currentYear}`, label: `${currentMonth}/${currentYear} (Current)` }];
    }

    const monthYears = fees
      .map(fee => {
        if (!fee.month && !fee.dueDate) return null;

        const monthNames = [
          "january", "february", "march", "april", "may", "june",
          "july", "august", "september", "october", "november", "december"
        ];

        let monthNum = null;
        let year = null;

        if (fee.month) {
          const feeLower = fee.month.toLowerCase();
          for (let i = 0; i < monthNames.length; i++) {
            if (feeLower.includes(monthNames[i]) || feeLower.includes(monthNames[i].substring(0, 3))) {
              monthNum = i + 1;
              break;
            }
          }

          const yearMatch = fee.month.match(/\b(20\d{2})\b/);
          if (yearMatch) {
            year = parseInt(yearMatch[1]);
          }
        }

        if (monthNum && !year && fee.dueDate) {
          const dueDate = new Date(fee.dueDate);
          year = dueDate.getFullYear();
        }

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
      return [{ value: `${currentMonth}/${currentYear}`, label: `${currentMonth}/${currentYear} (Current)` }];
    }

    monthYears.sort((a, b) => {
      if (a.year !== b.year) return a.year - b.year;
      return a.month - b.month;
    });

    const earliestMonth = monthYears[0].month;
    const earliestYear = monthYears[0].year;

    const currentDate = new Date();
    const currentMonth = currentDate.getMonth() + 1;
    const currentYear = currentDate.getFullYear();

    const uniqueMonthYears = new Set();
    monthYears.forEach(my => {
      uniqueMonthYears.add(`${my.month}/${my.year}`);
    });

    const options = [];
    let tempMonth = earliestMonth;
    let tempYear = earliestYear;

    while (tempYear < currentYear || (tempYear === currentYear && tempMonth <= currentMonth + 6)) {
      const monthYearValue = `${tempMonth}/${tempYear}`;
      const isCurrent = tempMonth === currentMonth && tempYear === currentYear;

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
  }, [fees]);

  const allMonths = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  // Filter and sort fees based on current filters
  const filteredFees = useMemo(() => {
    let filtered = localFees;

    // Only filter by month if selectedMonth exists AND is not empty string
    if (selectedMonth && selectedMonth !== "") {
      const [month, year] = selectedMonth.split('/').map(Number);
      const monthNames = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
      ];
      const monthName = monthNames[month - 1];

      filtered = filtered.filter((fee) => {
        if (!fee.month) return false;

        const feeMonth = fee.month.toLowerCase();
        const checkMonth = monthName.toLowerCase();

        return feeMonth.includes(checkMonth) ||
          feeMonth.includes(checkMonth.substring(0, 3)) ||
          feeMonth.includes(year.toString());
      });
    }

    if (search || filterStatus) {
      filtered = filtered.filter((fee) => {
        const searchMatch = search ?
          (fee.student?.name?.toLowerCase().includes(search.toLowerCase()) ||
            fee.student?.rollNum?.toString().includes(search)) :
          true;

        const status = fee.status || "Unpaid";
        const displayStatus = getComputedStatus(fee);

        let statusMatch = true;
        if (filterStatus) {
          if (filterStatus === "Paid") {
            statusMatch = status === "Paid";
          } else if (filterStatus === "Unpaid") {
            statusMatch = status === "Unpaid";
          } else if (filterStatus === "Overdue") {
            statusMatch = displayStatus === "Overdue";
          }
        }

        return searchMatch && statusMatch;
      });
    }

    // Sort the filtered fees by class order, then roll number, then name
    // First, prepare the classes array sorted by creation date
    const sortedClasses = sclassesList.length > 0 
      ? [...sclassesList].sort((a, b) => {
          if (a.createdAt && b.createdAt) {
            return new Date(a.createdAt) - new Date(b.createdAt);
          }
          if (a._id && b._id) {
            return a._id.localeCompare(b._id);
          }
          return 0;
        }).map(sclass => sclass?.sclassName).filter(Boolean)
      : [];

    return [...filtered].sort((a, b) => {
      const getClassName = (fee) => {
        const sclass = fee.student?.sclassName;
        if (!sclass) return "Not Assigned";
        
        if (typeof sclass === 'string' && sclass.length === 24) {
          const foundClass = sclassesList.find(cls => cls._id === sclass);
          return foundClass ? foundClass.sclassName : "Not Assigned";
        }
        
        if (typeof sclass === 'object' && sclass.sclassName) {
          return sclass.sclassName;
        }
        
        if (typeof sclass === 'string') {
          return sclass;
        }
        
        return "Not Assigned";
      };

      const classNameA = getClassName(a);
      const classNameB = getClassName(b);
      
      const classIndexA = sortedClasses.findIndex(cls => cls === classNameA);
      const classIndexB = sortedClasses.findIndex(cls => cls === classNameB);
      
      if (classIndexA !== -1 && classIndexB !== -1) {
        if (classIndexA !== classIndexB) {
          return classIndexA - classIndexB;
        }
      } else if (classIndexA !== -1 && classIndexB === -1) {
        return -1;
      } else if (classIndexA === -1 && classIndexB !== -1) {
        return 1;
      } else if (classNameA === "Not Assigned" && classNameB !== "Not Assigned") {
        return 1;
      } else if (classNameA !== "Not Assigned" && classNameB === "Not Assigned") {
        return -1;
      } else {
        return classNameA.localeCompare(classNameB);
      }
      
      const rollA = parseInt(a.student?.rollNum) || 0;
      const rollB = parseInt(b.student?.rollNum) || 0;
      
      if (rollA !== rollB) {
        return rollA - rollB;
      }
      
      const nameA = a.student?.name || "";
      const nameB = b.student?.name || "";
      return nameA.localeCompare(nameB);
    });
  }, [localFees, search, filterStatus, selectedMonth, sclassesList]);

  const computedSummary = useMemo(() => {
    const filteredByMonth = selectedMonth
      ? localFees.filter(fee => {
          if (!fee.month) return false;
          const [month, year] = selectedMonth.split('/').map(Number);
          const monthNames = [
            "January", "February", "March", "April", "May", "June",
            "July", "August", "September", "October", "November", "December"
          ];
          const feeMonth = fee.month.toLowerCase();
          const checkMonth = monthNames[month - 1].toLowerCase();
          return feeMonth.includes(checkMonth) || feeMonth.includes(checkMonth.substring(0,3)) || feeMonth.includes(year.toString());
        })
      : localFees;

    const totalFees = filteredByMonth.length;
    let paidCount = 0;
    let unpaidCount = 0;
    let overdueCount = 0;

    filteredByMonth.forEach((fee) => {
      const status = fee.status || "Unpaid";
      const displayStatus = getComputedStatus(fee);

      if (status === "Paid") paidCount++;
      if (displayStatus === "Overdue") overdueCount++;
      if (status === "Unpaid" && displayStatus !== "Overdue") unpaidCount++;
    });

    return { totalFees, paidCount, unpaidCount, overdueCount };
  }, [localFees, selectedMonth]);

  const getTotalAccumulatedAmount = useMemo(() => {
    const filteredByMonth = selectedMonth
      ? localFees.filter(fee => {
          if (!fee.month) return false;
          const [month, year] = selectedMonth.split('/').map(Number);
          const monthNames = [
            "January", "February", "March", "April", "May", "June",
            "July", "August", "September", "October", "November", "December"
          ];
          const feeMonth = fee.month.toLowerCase();
          const checkMonth = monthNames[month - 1].toLowerCase();
          return feeMonth.includes(checkMonth) || feeMonth.includes(checkMonth.substring(0,3)) || feeMonth.includes(year.toString());
        })
      : localFees;

    const totalAmount = filteredByMonth.reduce((sum, fee) => {
      return sum + (parseFloat(fee.amount) || 0);
    }, 0);

    const accumulatedAmount = filteredByMonth.reduce((sum, fee) => {
      const status = fee.status || "Unpaid";

      if (status === "Paid") {
        return sum + (parseFloat(fee.amount) || 0);
      }
      return sum;
    }, 0);

    return {
      totalAmount: totalAmount,
      accumulatedAmount: accumulatedAmount,
      count: filteredByMonth.length
    };
  }, [localFees, selectedMonth]);

  const applyFilters = () => {
    // Client-side filtering is automatic
  };

  const clearFilters = () => {
    setFilterStatus("");
    setSearch("");
  };

  // Debounced summary refresh to avoid excessive API calls
  const debouncedRefreshSummary = useCallback(
    (() => {
      let timeoutId;
      return () => {
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => {
          dispatch(fetchFeeSummary(adminID));
        }, 2000);
      };
    })(),
    [dispatch, adminID]
  );

  const handleOpenChallanDialog = (fee) => {
    setSelectedFeeForChallan(fee);
    setChallanDialogOpen(true);
  };

  const handleCloseChallanDialog = () => {
    setSelectedFeeForChallan(null);
    setChallanDialogOpen(false);
  };

  const handleStatusChange = async (feeId, newStatus, fee) => {
    const paymentDate = newStatus === "Paid" ? new Date().toISOString() : null;
    
    setPendingUpdates(prev => new Set(prev).add(feeId));

    try {
      await dispatch(updateFee(feeId, { status: newStatus, paymentDate }));
      
      await dispatch(fetchFees(adminID));
      debouncedRefreshSummary();
      
      setSnack({ open: true, message: "Status updated" });
    } catch (err) {
      setSnack({ open: true, message: err.message || "Failed to update" });
    } finally {
      setPendingUpdates(prev => {
        const newSet = new Set(prev);
        newSet.delete(feeId);
        return newSet;
      });
    }
  };

  const handleDiscountClick = (fee) => {
    setSelectedFeeForDiscount(fee);
    setDiscountedAmount("");
    setDiscountDialogOpen(true);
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

      await dispatch(updateFee(selectedFeeForDiscount._id, {
        amount: parseFloat(discountedAmount),
        status: "Paid",
        paymentDate
      }));

      setSnack({ open: true, message: "Discount applied and marked as paid successfully!" });
      setDiscountDialogOpen(false);
      setSelectedFeeForDiscount(null);
      setDiscountedAmount("");

      await dispatch(fetchFees(adminID));
      debouncedRefreshSummary();
    } catch (err) {
      console.error("Error applying discount:", err);
      setSnack({ open: true, message: err.message || "Failed to apply discount" });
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
      
      await dispatch(fetchFees(adminID));
      debouncedRefreshSummary();
    } catch (err) {
      setSnack({ open: true, message: err.message || "Failed to delete" });
    } finally {
      setLoadingAction(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selected.size === 0) {
      setSnack({ open: true, message: "No rows selected" });
      return;
    }

    if (!window.confirm(`Delete ${selected.size} selected fee record(s)? This action cannot be undone.`)) {
      return;
    }

    try {
      setLoadingAction(true);

      await Promise.all(
        Array.from(selected).map((id) => dispatch(deleteFee(id)))
      );

      setSnack({ open: true, message: `${selected.size} record(s) deleted successfully` });
      clearSelection();

      await dispatch(fetchFees(adminID));
      debouncedRefreshSummary();
    } catch (err) {
      setSnack({ open: true, message: err.message || "Bulk delete failed" });
    } finally {
      setLoadingAction(false);
    }
  };

  const openBulkDialog = () => setBulkOpen(true);
  const closeBulkDialog = () => {
    setBulkOpen(false);
    setBulkParams({ 
      classIds: [], 
      amount: "", 
      dueDate: "", 
      month: "", 
      remarks: "",
      annualFee: "",
      admissionFee: "",
      examFee: "",
      otherFee: ""
    });
  };

  const handleBulkCreate = async () => {
    if (!bulkParams.classIds || bulkParams.classIds.length === 0) {
      setSnack({ open: true, message: "Please select at least one class" });
      return;
    }
    
    if (!bulkParams.amount || !bulkParams.dueDate || !bulkParams.month) {
      setSnack({ open: true, message: "Please provide amount, due date, and month" });
      return;
    }
    
    try {
      setLoadingAction(true);

      const breakdown = {
        tuitionFee: parseFloat(bulkParams.amount) || 0,
        annualFee: parseFloat(bulkParams.annualFee) || 0,
        admissionFee: parseFloat(bulkParams.admissionFee) || 0,
        examFee: parseFloat(bulkParams.examFee) || 0,
        otherFee: parseFloat(bulkParams.otherFee) || 0,
      };

      const feePayload = {
        adminID,
        classIds: bulkParams.classIds,
        amount: bulkParams.amount,
        dueDate: bulkParams.dueDate,
        month: bulkParams.month,
        remarks: bulkParams.remarks,
        feeBreakdown: breakdown,
      };
      
      const result = await dispatch(createBulkFees(feePayload));
      
      const classCount = bulkParams.classIds.length;
      const studentCount = result?.createdCount || 0;

      for (const classId of bulkParams.classIds) {
        const className = sclassesList.find(c => c._id === classId)?.sclassName || 'Unknown';
        
        try {
          const pdfPayload = {
            classId: classId,
            month: bulkParams.month,
            dueDate: bulkParams.dueDate,
            totalAmount: parseFloat(bulkParams.amount),
            breakdown: breakdown
          };

          const response = await fetch(`${process.env.REACT_APP_BASE_URL}/Challan/GenerateBulk`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(pdfPayload),
          });

          if (response.ok) {
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `challans-${className.replace(/\s+/g, '-')}-${bulkParams.month}.pdf`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);
          }
        } catch (pdfErr) {
          console.error(`Failed to generate PDF for ${className}:`, pdfErr);
        }
      }
      
      setSnack({ 
        open: true, 
        message: `Successfully created ${studentCount} fee record(s) for ${classCount} class${classCount > 1 ? 'es' : ''} and generated ${classCount} PDF${classCount > 1 ? 's' : ''}` 
      });
      
      closeBulkDialog();
      
      await dispatch(fetchFees(adminID));
      debouncedRefreshSummary();
    } catch (err) {
      setSnack({ open: true, message: err.message || "Failed to create bulk fees" });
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

      await Promise.all(
        Array.from(selected).map((id) =>
          dispatch(updateFee(id, { status: "Paid", paymentDate }))
        )
      );

      setSnack({ open: true, message: "Selected marked Paid" });
      clearSelection();

      await dispatch(fetchFees(adminID));
      debouncedRefreshSummary();
    } catch (err) {
      setSnack({ open: true, message: err.message || "Bulk update failed" });
    } finally {
      setLoadingAction(false);
    }
  };

  const handleExportSelected = () => {
    const selectedFees = filteredFees.filter((f) => selected.has(f._id));

    if (selectedFees.length === 0) {
      setSnack({ open: true, message: "No fees selected for export" });
      return;
    }

    const rows = selectedFees.map((fee) => {
      const studentName = fee.student?.name || "N/A";
      const rollNum = fee.student?.rollNum?.toString() || "N/A";
      const className = getReadableClassName(fee.student?.sclassName, sclassesList);
      const phoneNumber = fee.student?.phoneNumber || "N/A";
      const emergencyContact = fee.student?.emergencyContact || "N/A";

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
      const status = getComputedStatus(fee);

      return {
        "Student Name": studentName,
        "Class": className,
        "Roll Number": rollNum,
        "Phone Number": phoneNumber,
        "Emergency Contact": emergencyContact,
        "Month": selectedMonth
          ? formatMonthForCSV(selectedMonth)
          : fee.month || "N/A",
        "Amount": fee.amount || "",
        "Due Date": dueDate,
        "Status": status,
        "Payment Date": paymentDate,
      };
    });

    let filenameMonth = '';
    if (selectedMonth) {
      const [month, year] = selectedMonth.split('/');
      filenameMonth = `${month.padStart(2, '0')}-${year}`;
    } else {
      const date = new Date();
      filenameMonth = `${String(date.getMonth() + 1).padStart(2, '0')}-${date.getFullYear()}`;
    }

    exportToCsv(`selected_fees_${filenameMonth}.csv`, rows);
    setSnack({ open: true, message: `${selectedFees.length} record(s) exported successfully` });
  };

  const handleExportAll = () => {
    if (filteredFees.length === 0) {
      setSnack({ open: true, message: "No fee records to export" });
      return;
    }

    const rows = filteredFees.map((fee) => {
      const studentName = fee.student?.name || "N/A";
      const rollNum = fee.student?.rollNum?.toString() || "N/A";
      const className = getReadableClassName(fee.student?.sclassName, sclassesList);
      const phoneNumber = fee.student?.phoneNumber || "N/A";
      const emergencyContact = fee.student?.emergencyContact || "N/A";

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
      const status = getComputedStatus(fee);

      return {
        "Student Name": studentName,
        "Class": className,
        "Roll Number": rollNum,
        "Phone Number": phoneNumber,
        "Emergency Contact": emergencyContact,
        "Month": selectedMonth
          ? formatMonthForCSV(selectedMonth)
          : fee.month || "N/A",
        "Amount": fee.amount || "",
        "Due Date": dueDate,
        "Status": status,
        "Payment Date": paymentDate,
      };
    });

    let filenameMonth = '';
    if (selectedMonth) {
      const [month, year] = selectedMonth.split('/');
      filenameMonth = formatMonthForCSV(selectedMonth);
    } else {
      const date = new Date();
      filenameMonth = `${String(date.getMonth() + 1).padStart(2, '0')}-${date.getFullYear()}`;
    }

    exportToCsv(`all_fees_${filenameMonth}.csv`, rows);
    setSnack({ open: true, message: `${rows.length} record(s) exported successfully` });
  };

  const totalFees = computedSummary.totalFees;
  const paidCount = computedSummary.paidCount;
  const unpaidCount = computedSummary.unpaidCount;
  const overdueCount = computedSummary.overdueCount;

  const getCurrentMonthName = () => {
    if (selectedMonth) {
      const [month, year] = selectedMonth.split('/').map(Number);
      const monthNames = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
      ];
      return `${monthNames[month - 1]} ${year}`;
    }

    const currentDate = new Date();
    const monthNames = [
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December"
    ];
    return monthNames[currentDate.getMonth()];
  };

  const currentMonthName = getCurrentMonthName();
  const accumulatedData = getTotalAccumulatedAmount;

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
              </Stack>
            </Grid>
            <Grid item xs={12} md={6}>
              <Box sx={{ 
                display: 'flex', 
                gap: 1, 
                flexWrap: 'wrap',
                justifyContent: 'flex-end'
              }}>
                <FormControl size="small" sx={{ minWidth: 140 }}>
                  <InputLabel>Select Month</InputLabel>
                  <Select
                    label="Select Month"
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(e.target.value)}
                  >
                    {monthOptions.map((option) => (
                      <MenuItem key={option.value} value={option.value}>
                        {option.label}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Box>
            </Grid>
          </Grid>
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
                    Total Students
                  </Typography>
                  <Typography variant="h4" fontWeight="bold" color="#1976d2">
                    {totalFees}
                  </Typography>
                  {selectedMonth && (
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                      {currentMonthName}
                    </Typography>
                  )}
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
                    Paid Fees
                  </Typography>
                  <Typography variant="h4" fontWeight="bold" color="#2e7d32">
                    {paidCount}
                  </Typography>
                  {selectedMonth && (
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                      {currentMonthName}
                    </Typography>
                  )}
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
                    Unpaid Fees
                  </Typography>
                  <Typography variant="h4" fontWeight="bold" color="#616161">
                    {unpaidCount}
                  </Typography>
                  {selectedMonth && (
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                      {currentMonthName}
                    </Typography>
                  )}
                </Box>
                <PendingIcon sx={{ fontSize: 48, color: '#616161', opacity: 0.3 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{
            backgroundColor: 'white',
            borderLeft: '4px solid #d32f2f',
            boxShadow: 1,
            height: '100%',
            minHeight: 140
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
                  {selectedMonth && (
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                      {currentMonthName}
                    </Typography>
                  )}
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
            Payment Collection Rate {selectedMonth ? `- ${currentMonthName}` : "(All Months)"}
          </Typography>

          <Grid container spacing={3}>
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
                        {selectedMonth ? "Selected Month" : "Current Month"}
                      </Typography>
                      <Typography variant="h4" fontWeight="bold" color="#1976d2">
                        {currentMonthName}
                      </Typography>
                      {selectedMonth && (
                        <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                          Showing data for selected month
                        </Typography>
                      )}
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
                      {selectedMonth ? selectedMonth.split('/')[0] : new Date().getMonth() + 1}
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} md={6}>
              <Card sx={{
                backgroundColor: '#e8f5e9',
                borderLeft: '4px solid #2e7d32',
                height: '100%'
              }}>
                <CardContent>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    Fee Collection for {selectedMonth ? currentMonthName : "All Months"}
                  </Typography>

                  <Box sx={{ mb: 2 }}>
                    <Typography variant="caption" color="text.secondary">
                      Total Amount
                    </Typography>
                    <Typography variant="h5" fontWeight="bold" color="#616161">
                      Rs. {accumulatedData.totalAmount.toLocaleString()}
                    </Typography>
                  </Box>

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
                    {accumulatedData.count} fee record(s) {selectedMonth && `for ${currentMonthName}`}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          <Box sx={{
            mt: 3,
            pt: 2,
            borderTop: '1px solid #e0e0e0',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 2
          }}>
            <Box sx={{ display: 'flex', gap: 3, alignItems: 'center', flex: 1 }}>
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Collected
                </Typography>
                <Typography variant="body1" fontWeight="600" color="#2e7d32">
                  {paidCount} / {totalFees}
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

            <Box sx={{
              display: 'flex',
              gap: 2,
              alignItems: 'center',
              flexWrap: 'wrap'
            }}>
              <OutlinedInput
                placeholder="Search by name or roll number..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                size="small"
                sx={{ minWidth: 200 }}
                endAdornment={
                  <InputAdornment position="end">
                    {search ? (
                      <IconButton
                        onClick={() => setSearch('')}
                        edge="end"
                        size="small"
                        sx={{ padding: '4px' }}
                      >
                        <CloseIcon />
                      </IconButton>
                    ) : (
                      <IconButton
                        onClick={applyFilters}
                        edge="end"
                        size="small"
                        sx={{ padding: '4px' }}
                      >
                        <SearchIcon />
                      </IconButton>
                    )}
                  </InputAdornment>
                }
              />
              <FormControl size="small" sx={{ minWidth: 140 }}>
                <InputLabel>Status Filter</InputLabel>
                <Select
                  label="Status Filter"
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                >
                  <MenuItem value="">All Status</MenuItem>
                  <MenuItem value="Paid">Paid</MenuItem>
                  <MenuItem value="Unpaid">Unpaid</MenuItem>
                  <MenuItem value="Overdue">Overdue</MenuItem>
                </Select>
              </FormControl>

              <Button
                variant="outlined"
                startIcon={<DownloadIcon />}
                onClick={handleExportAll}
                size="small"
              >
                Export All
              </Button>
            </Box>
          </Box>
        </CardContent>
      </Card>

      {/* Fee Table Section - Using the new component */}
      <FeeTableSection
        filteredFees={filteredFees}
        loading={loading}
        selectedMonth={selectedMonth}
        currentMonthName={currentMonthName}
        selected={selected}
        setSelected={setSelected}
        toggleSelect={toggleSelect}
        selectAllOnPage={selectAllOnPage}
        clearSelection={clearSelection}
        handleBulkMarkPaid={handleBulkMarkPaid}
        handleBulkDelete={handleBulkDelete}
        handleStatusChange={handleStatusChange}
        handleOpenChallanDialog={handleOpenChallanDialog}
        handleDiscountClick={handleDiscountClick}
        handleDelete={handleDelete}
        pendingUpdates={pendingUpdates}
        sclassesList={sclassesList}
        getReadableClassName={getReadableClassName}
        getComputedStatus={getComputedStatus}
      />

      {/* Fee Dialogs - Using the new component */}
      <FeeDialogs
        discountDialogOpen={discountDialogOpen}
        setDiscountDialogOpen={setDiscountDialogOpen}
        selectedFeeForDiscount={selectedFeeForDiscount}
        discountedAmount={discountedAmount}
        setDiscountedAmount={setDiscountedAmount}
        handleDiscountSubmit={handleDiscountSubmit}
        loadingAction={loadingAction}
        bulkOpen={bulkOpen}
        closeBulkDialog={closeBulkDialog}
        bulkParams={bulkParams}
        setBulkParams={setBulkParams}
        sclassesList={sclassesList}
        getReadableClassName={getReadableClassName}
        allMonths={allMonths}
        handleBulkCreate={handleBulkCreate}
        challanDialogOpen={challanDialogOpen}
        handleCloseChallanDialog={handleCloseChallanDialog}
        selectedFeeForChallan={selectedFeeForChallan}
        setSnack={setSnack}
      />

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