import React from 'react';
import {
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Typography,
  CircularProgress,
  IconButton,
  Box,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Checkbox,
  Chip,
  Grid,
  Divider,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import DownloadIcon from "@mui/icons-material/Download";
import ChallanGenerator from '../ChallanGenerator';

const FeeDialogs = ({
  // Discount Dialog Props
  discountDialogOpen,
  setDiscountDialogOpen,
  selectedFeeForDiscount,
  discountedAmount,
  setDiscountedAmount,
  handleDiscountSubmit,
  loadingAction,
  
  // Bulk Create Dialog Props
  bulkOpen,
  closeBulkDialog,
  bulkParams,
  setBulkParams,
  sclassesList,
  getReadableClassName,
  allMonths,
  handleBulkCreate,
  
  // Challan Dialog Props
  challanDialogOpen,
  handleCloseChallanDialog,
  selectedFeeForChallan,
  setSnack,
}) => {
  return (
    <>
      {/* Discount Amount Dialog */}
      <Dialog 
        open={discountDialogOpen} 
        onClose={() => setDiscountDialogOpen(false)} 
        fullWidth 
        maxWidth="sm"
      >
        <DialogTitle sx={{
          backgroundColor: '#1976d2',
          color: 'white',
          borderBottom: 1,
          borderColor: 'divider'
        }}>
          Apply Discount & Mark Paid
        </DialogTitle>
        <DialogContent dividers sx={{ p: 3 }}>
          {selectedFeeForDiscount && (
            <>
              <Typography variant="body1" gutterBottom>
                <strong>Student:</strong> {selectedFeeForDiscount.student?.name || "—"}
              </Typography>
              <Typography variant="body1" gutterBottom sx={{ mb: 2 }}>
                <strong>Current Amount:</strong> Rs. {selectedFeeForDiscount.amount}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                Enter the new discounted amount. This will replace the current fee amount and automatically mark it as "Paid". The discounted amount will be counted in the accumulated total.
              </Typography>

              <TextField
                label="Discounted Amount *"
                value={discountedAmount}
                onChange={(e) => setDiscountedAmount(e.target.value)}
                type="number"
                fullWidth
                margin="normal"
                variant="outlined"
                placeholder="Enter discounted amount"
                autoFocus
                inputProps={{
                  min: 0,
                  max: selectedFeeForDiscount.amount,
                  step: "0.01"
                }}
              />
              <Typography variant="caption" color="text.secondary">
                Note: This will update the fee amount to Rs. {discountedAmount || '0'} and mark it as paid.
              </Typography>
            </>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setDiscountDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleDiscountSubmit} variant="contained" disabled={loadingAction}>
            {loadingAction ? <CircularProgress size={24} /> : "Apply Discount & Mark Paid"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Bulk Create Dialog */}
      <Dialog open={bulkOpen} onClose={closeBulkDialog} fullWidth maxWidth="sm">
        <DialogTitle sx={{
          backgroundColor: '#1976d2',
          color: 'white',
          borderBottom: 1,
          borderColor: 'divider',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <Typography variant="h6" component="span">
            Generate Challans for Selected Classes
          </Typography>
          <IconButton
            onClick={closeBulkDialog}
            sx={{
              color: 'white',
              '&:hover': {
                backgroundColor: 'rgba(255, 255, 255, 0.1)'
              }
            }}
            size="small"
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers sx={{ p: 3 }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Select classes to create fee records and generate PDF challans. Multiple PDFs will be generated (one per class).
          </Typography>

          <FormControl fullWidth margin="normal">
            <InputLabel>Select Classes *</InputLabel>
            <Select
              label="Select Classes *"
              multiple
              value={bulkParams.classIds || []}
              onChange={(e) => {
                const value = e.target.value;
                if (value.includes('select-all')) {
                  if (bulkParams.classIds?.length === sclassesList.length) {
                    setBulkParams((p) => ({ ...p, classIds: [] }));
                  } else {
                    setBulkParams((p) => ({ 
                      ...p, 
                      classIds: sclassesList.map(cls => cls._id) 
                    }));
                  }
                } else {
                  setBulkParams((p) => ({ ...p, classIds: value }));
                }
              }}
              renderValue={(selected) => {
                if (selected.length === 0) return "-- Choose classes --";
                if (selected.length === sclassesList.length) return "All Classes Selected";
                
                const countText = selected.length === 1 
                  ? "1 class" 
                  : `${selected.length} classes`;
                
                return `Selected: ${countText}`;
              }}
              MenuProps={{
                PaperProps: {
                  sx: {
                    maxHeight: 300,
                    mt: 1,
                    '& .MuiMenu-paper': {
                      borderRadius: 2,
                      boxShadow: 3,
                    }
                  }
                },
                MenuListProps: {
                  sx: {
                    pt: 0,
                  }
                },
                slots: {
                  paper: ({ children, ...props }) => (
                    <Box 
                      component="div" 
                      {...props}
                      sx={{
                        position: 'relative',
                        ...props.sx
                      }}
                    >
                      <Box sx={{
                        position: 'sticky',
                        top: 0,
                        zIndex: 10,
                        backgroundColor: '#f5f5f5',
                        borderBottom: '1px solid #e0e0e0',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        px: 2,
                        py: 1,
                        borderRadius: '8px 8px 0 0'
                      }}>
                        <Typography variant="subtitle2" fontWeight="bold" color="text.primary">
                          Select Classes
                        </Typography>
                        <IconButton
                          size="small"
                          onClick={(e) => {
                            e.stopPropagation();
                            const selects = document.querySelectorAll('.MuiSelect-select');
                            selects.forEach(select => {
                              if (select.getAttribute('aria-expanded') === 'true') {
                                select.blur();
                              }
                            });
                          }}
                          sx={{
                            '&:hover': {
                              backgroundColor: 'rgba(0, 0, 0, 0.04)'
                            }
                          }}
                        >
                          <CloseIcon fontSize="small" />
                        </IconButton>
                      </Box>
                      {children}
                    </Box>
                  )
                }
              }}
            >
              <MenuItem 
                value="select-all"
                sx={{
                  borderBottom: '1px solid #e0e0e0',
                  backgroundColor: '#f9f9f9',
                  '&:hover': {
                    backgroundColor: '#f0f0f0'
                  }
                }}
              >
                <Checkbox 
                  checked={bulkParams.classIds?.length === sclassesList.length && sclassesList.length > 0}
                  indeterminate={bulkParams.classIds?.length > 0 && bulkParams.classIds?.length < sclassesList.length}
                />
                <Typography fontWeight="bold" color="primary">
                  Select All Classes
                </Typography>
              </MenuItem>
              
              {sclassesList && sclassesList.length > 0 ? (
                sclassesList.map((sclass) => (
                  <MenuItem 
                    key={sclass._id} 
                    value={sclass._id}
                    sx={{
                      '&:hover': {
                        backgroundColor: '#f0f7ff'
                      }
                    }}
                  >
                    <Checkbox checked={bulkParams.classIds?.indexOf(sclass._id) > -1} />
                    {getReadableClassName(sclass.sclassName)}
                  </MenuItem>
                ))
              ) : (
                <MenuItem disabled sx={{ py: 2, textAlign: 'center' }}>
                  <Typography variant="body2" color="text.secondary">
                    No classes available
                  </Typography>
                </MenuItem>
              )}
            </Select>
            
            {bulkParams.classIds && bulkParams.classIds.length > 0 && (
              <Box sx={{ mt: 1 }}>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                  {bulkParams.classIds.length === 1 
                    ? "1 class selected:" 
                    : `${bulkParams.classIds.length} classes selected:`}
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 0.5 }}>
                  {bulkParams.classIds.map(classId => {
                    const sclass = sclassesList.find(cls => cls._id === classId);
                    return sclass ? (
                      <Chip
                        key={classId}
                        label={getReadableClassName(sclass.sclassName)}
                        size="small"
                        variant="outlined"
                        sx={{ 
                          fontSize: '0.7rem',
                          height: 22,
                          '& .MuiChip-label': { px: 1 }
                        }}
                      />
                    ) : null;
                  })}
                </Box>
              </Box>
            )}
          </FormControl>

          <FormControl fullWidth margin="normal">
            <InputLabel>Month *</InputLabel>
            <Select
              label="Month *"
              value={bulkParams.month}
              onChange={(e) => setBulkParams((p) => ({ ...p, month: e.target.value }))}
            >
              <MenuItem value="">-- Select Month --</MenuItem>
              {allMonths.map((month) => (
                <MenuItem 
                  key={month} 
                  value={month}
                  sx={month === new Date().toLocaleString('default', { month: 'long' }) ? 
                    { fontWeight: 'bold', backgroundColor: '#e3f2fd' } : {}}
                >
                  {month}
                  {month === new Date().toLocaleString('default', { month: 'long' }) && 
                    " (Current)"}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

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

          <Divider sx={{ my: 3 }} />
          
          <Typography variant="subtitle2" gutterBottom sx={{ mb: 1 }}>
            Fee Breakdown (applies to all students):
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Tuition fee will be auto-filled with the amount above. Add other fees if needed.
          </Typography>

          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <TextField
                label="Tuition Fee"
                value={bulkParams.amount || ''}
                disabled
                fullWidth
                size="small"
                InputProps={{
                  startAdornment: <Typography sx={{ mr: 1 }}>Rs.</Typography>,
                }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                label="Annual Fee (Optional)"
                value={bulkParams.annualFee || ''}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === '' || /^\d*\.?\d*$/.test(val)) {
                    setBulkParams((p) => ({ ...p, annualFee: val }));
                  }
                }}
                fullWidth
                size="small"
                placeholder="0"
                InputProps={{
                  startAdornment: <Typography sx={{ mr: 1 }}>Rs.</Typography>,
                }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                label="Admission Fee (Optional)"
                value={bulkParams.admissionFee || ''}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === '' || /^\d*\.?\d*$/.test(val)) {
                    setBulkParams((p) => ({ ...p, admissionFee: val }));
                  }
                }}
                fullWidth
                size="small"
                placeholder="0"
                InputProps={{
                  startAdornment: <Typography sx={{ mr: 1 }}>Rs.</Typography>,
                }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                label="Examination Fee (Optional)"
                value={bulkParams.examFee || ''}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === '' || /^\d*\.?\d*$/.test(val)) {
                    setBulkParams((p) => ({ ...p, examFee: val }));
                  }
                }}
                fullWidth
                size="small"
                placeholder="0"
                InputProps={{
                  startAdornment: <Typography sx={{ mr: 1 }}>Rs.</Typography>,
                }}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                label="Other Fee (Optional)"
                value={bulkParams.otherFee || ''}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === '' || /^\d*\.?\d*$/.test(val)) {
                    setBulkParams((p) => ({ ...p, otherFee: val }));
                  }
                }}
                fullWidth
                size="small"
                placeholder="0"
                InputProps={{
                  startAdornment: <Typography sx={{ mr: 1 }}>Rs.</Typography>,
                }}
              />
            </Grid>
          </Grid>
          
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
          <Button 
            onClick={handleBulkCreate} 
            variant="contained"
            disabled={!bulkParams.classIds || bulkParams.classIds.length === 0 || loadingAction}
            startIcon={loadingAction ? <CircularProgress size={20} /> : <DownloadIcon />}
          >
            {loadingAction ? 'Generating...' : 'Generate Challans & Download PDFs'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Challan Generator Dialog */}
      {selectedFeeForChallan && (
        <ChallanGenerator
          open={challanDialogOpen}
          onClose={handleCloseChallanDialog}
          fee={selectedFeeForChallan}
          onSuccess={() => {
            setSnack({ open: true, message: 'Challan downloaded successfully' });
            handleCloseChallanDialog();
          }}
          onError={(message) => {
            setSnack({ open: true, message: message || 'Failed to download challan' });
          }}
        />
      )}
    </>
  );
};
//pushing to github
export default FeeDialogs;