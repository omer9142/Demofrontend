import React from 'react';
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
  Select,
  MenuItem,
  IconButton,
  Tooltip,
  CircularProgress,
  Button,
  Checkbox,
  Stack,
  Chip,
  useTheme,
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import DownloadIcon from "@mui/icons-material/Download";
import DoneAllIcon from "@mui/icons-material/DoneAll";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import DiscountIcon from "@mui/icons-material/Discount";

const STATUS_OPTIONS = ["Paid", "Unpaid"];

const getStatusColor = (status, theme) => {
  switch (status) {
    case "Paid": return theme.palette.success.main;
    case "Unpaid": return theme.palette.grey[600];
    case "Overdue": return theme.palette.error.main;
    default: return theme.palette.grey[500];
  }
};

const getStatusIcon = (status) => {
  const PaidIcon = () => <span>✓</span>;
  const PendingIcon = () => <span>⏱</span>;
  const WarningIcon = () => <span>⚠</span>;
  
  switch (status) {
    case "Paid": return <PaidIcon />;
    case "Unpaid": return <PendingIcon />;
    case "Overdue": return <WarningIcon />;
    default: return <PendingIcon />;
  }
};

const FeeTableSection = ({
  filteredFees,
  loading,
  selectedMonth,
  currentMonthName,
  selected,
  setSelected,
  toggleSelect,
  selectAllOnPage,
  clearSelection,
  handleBulkMarkPaid,
  handleBulkDelete,
  handleStatusChange,
  handleOpenChallanDialog,
  handleDiscountClick,
  handleDelete,
  pendingUpdates,
  sclassesList,
  getReadableClassName,
  getComputedStatus,
}) => {
  const theme = useTheme();

  return (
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
                Student Fee Records {selectedMonth ? `- ${currentMonthName}` : ""} {filteredFees.length > 0 && `(${filteredFees.length})`}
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
                  variant="contained"
                  startIcon={<DeleteIcon />}
                  onClick={handleBulkDelete}
                  disabled={selected.size === 0}
                  size="small"
                  sx={{
                    backgroundColor: selected.size > 0 ? '#f44336' : '#ffebee',
                    color: selected.size > 0 ? 'white' : '#757575',
                    '&:hover': selected.size > 0 ? {
                      backgroundColor: '#d32f2f',
                    } : {},
                    '&.Mui-disabled': {
                      backgroundColor: '#f5f5f5',
                      color: '#bdbdbd',
                    }
                  }}
                >
                  Delete Selected ({selected.size})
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
                <TableCell><strong>Month</strong></TableCell>
                <TableCell><strong>Due Date</strong></TableCell>
                <TableCell><strong>Status</strong></TableCell>
                <TableCell><strong>Payment Date</strong></TableCell>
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
                    <ReceiptLongIcon sx={{ fontSize: 64, color: '#bdbdbd', mb: 2 }} />
                    <Typography variant="h6" color="text.secondary">
                      No fee records found
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                      {selectedMonth ? `No records for ${currentMonthName}` : 'Start by generating fee challans'}
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                filteredFees.map((fee) => {
                  const isSelected = selected.has(fee._id);
                  const actualStatus = fee.status || "Unpaid";
                  const displayStatus = getComputedStatus(fee);
                  const isOverdue = displayStatus === "Overdue";
                  const isPending = pendingUpdates.has(fee._id);

                  return (
                    <TableRow
                      key={fee._id}
                      hover
                      selected={isSelected}
                      sx={{
                        backgroundColor: isSelected ? '#e3f2fd' : 'inherit',
                        '&:last-child td': { borderBottom: 0 },
                        opacity: isPending ? 0.6 : 1,
                        transition: 'opacity 0.3s ease'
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
                        <Typography variant="body2" fontWeight="600">
                          {fee.amount || "—"}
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
                          value={actualStatus}
                          onChange={(e) => handleStatusChange(fee._id, e.target.value, fee)}
                          size="small"
                          disabled={isPending}
                          sx={{
                            minWidth: 120,
                            backgroundColor: getStatusColor(actualStatus, theme) + '15',
                            '& .MuiSelect-select': {
                              display: 'flex',
                              alignItems: 'center',
                              color: getStatusColor(actualStatus, theme)
                            }
                          }}
                        >
                          {STATUS_OPTIONS.map((s) => (
                            <MenuItem
                              key={s}
                              value={s}
                              sx={{ color: getStatusColor(s, theme) }}
                            >
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                {getStatusIcon(s)}
                                {s}
                              </Box>
                            </MenuItem>
                          ))}
                        </Select>
                        {isPending && (
                          <CircularProgress size={16} sx={{ ml: 1 }} />
                        )}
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
                      <TableCell align="center">
                        <Stack direction="row" spacing={1} justifyContent="center">
                          <Tooltip title="Download Challan">
                            <IconButton
                              onClick={() => handleOpenChallanDialog(fee)}
                              size="small"
                              color="success"
                            >
                              <DownloadIcon />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Apply Discount">
                            <IconButton
                              onClick={() => handleDiscountClick(fee)}
                              size="small"
                              color="primary"
                              disabled={actualStatus === "Paid"}
                            >
                              <DiscountIcon />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Delete record">
                            <IconButton
                              onClick={() => handleDelete(fee._id)}
                              size="small"
                              color="error"
                            >
                              <DeleteIcon />
                            </IconButton>
                          </Tooltip>
                        </Stack>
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
  );
};
//pushing to github
export default FeeTableSection;