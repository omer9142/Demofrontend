import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Typography,
  Box,
  Divider,
  Chip,
  Grid,
  IconButton,
  Alert,
  CircularProgress,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import DownloadIcon from '@mui/icons-material/Download';

const ChallanGenerator = ({ open, onClose, fee, onSuccess, onError }) => {
  const [breakdown, setBreakdown] = useState({
    tuitionFee: '',
    annualFee: '',
    admissionFee: '',
    examFee: '',
    otherFee: '',
  });
  const [loading, setLoading] = useState(false);

  const originalAmount = parseFloat(fee?.amount) || 0;

  // Calculate total from breakdown
  const calculatedTotal = Object.values(breakdown).reduce((sum, val) => {
    const num = parseFloat(val) || 0;
    return sum + num;
  }, 0);

  const isMatchingTotal = Math.abs(calculatedTotal - originalAmount) < 0.01;
  
  // ✅ Check if fee was discounted
  const wasDiscounted = fee?.feeBreakdown && calculatedTotal > originalAmount;

  // ✅ Load breakdown from fee record OR auto-fill tuition
  useEffect(() => {
    if (open && fee) {
      // If fee has saved breakdown, use it
      if (fee.feeBreakdown) {
        console.log("📋 Loading saved breakdown:", fee.feeBreakdown);
        setBreakdown({
          tuitionFee: fee.feeBreakdown.tuitionFee?.toString() || '',
          annualFee: fee.feeBreakdown.annualFee?.toString() || '',
          admissionFee: fee.feeBreakdown.admissionFee?.toString() || '',
          examFee: fee.feeBreakdown.examFee?.toString() || '',
          otherFee: fee.feeBreakdown.otherFee?.toString() || '',
        });
      } else {
        // Old fee record (no breakdown) - auto-fill tuition with amount
        console.log("📋 No saved breakdown, auto-filling tuition");
        setBreakdown({
          tuitionFee: originalAmount.toString(),
          annualFee: '',
          admissionFee: '',
          examFee: '',
          otherFee: '',
        });
      }
    }
  }, [open, fee, originalAmount]);

  const handleInputChange = (field, value) => {
    // Only allow numbers and empty string
    if (value === '' || /^\d*\.?\d*$/.test(value)) {
      setBreakdown((prev) => ({
        ...prev,
        [field]: value,
      }));
    }
  };

  const handleGenerate = async () => {
    try {
      setLoading(true);

      // Prepare data for backend
      const challanData = {
        studentId: fee.student._id,
        feeId: fee._id,
        month: fee.month,
        dueDate: fee.dueDate,
        totalAmount: originalAmount,
        breakdown: {
          tuitionFee: parseFloat(breakdown.tuitionFee) || 0,
          annualFee: parseFloat(breakdown.annualFee) || 0,
          admissionFee: parseFloat(breakdown.admissionFee) || 0,
          examFee: parseFloat(breakdown.examFee) || 0,
          otherFee: parseFloat(breakdown.otherFee) || 0,
        },
      };

      // Call backend API
      const response = await fetch(`${process.env.REACT_APP_BASE_URL}/Challan/Generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(challanData),
      });

      if (!response.ok) {
        throw new Error('Failed to generate challan');
      }

      // Download the PDF
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `challan-${fee.student.rollNum}-${fee.month}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      onSuccess();
    } catch (err) {
      console.error('Challan generation error:', err);
      onError(err.message || 'Failed to generate challan');
    } finally {
      setLoading(false);
    }
  };

  if (!fee) return null;

  const studentName = fee.student?.name || 'N/A';
  const className = fee.student?.sclassName?.sclassName || fee.student?.sclassName || 'N/A';
  const rollNum = fee.student?.rollNum || 'N/A';
  const month = fee.month || 'N/A';

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle
        sx={{
          backgroundColor: '#1976d2',
          color: 'white',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <Typography variant="h6">Generate Fee Challan</Typography>
        <IconButton onClick={onClose} sx={{ color: 'white' }} size="small">
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers sx={{ p: 3 }}>
        {/* Student Info Section */}
        <Box sx={{ mb: 3, p: 2, backgroundColor: '#f5f5f5', borderRadius: 1 }}>
          <Typography variant="subtitle2" color="text.secondary" gutterBottom>
            Student Information
          </Typography>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={6}>
              <Typography variant="body2" color="text.secondary">
                Name:
              </Typography>
              <Typography variant="body1" fontWeight="600">
                {studentName}
              </Typography>
            </Grid>
            <Grid item xs={6}>
              <Typography variant="body2" color="text.secondary">
                Class:
              </Typography>
              <Typography variant="body1" fontWeight="600">
                {className}
              </Typography>
            </Grid>
            <Grid item xs={6}>
              <Typography variant="body2" color="text.secondary">
                Roll Number:
              </Typography>
              <Typography variant="body1" fontWeight="600">
                {rollNum}
              </Typography>
            </Grid>
            <Grid item xs={6}>
              <Typography variant="body2" color="text.secondary">
                Month:
              </Typography>
              <Typography variant="body1" fontWeight="600">
                {month}
              </Typography>
            </Grid>
          </Grid>
          <Box sx={{ mt: 2, pt: 2, borderTop: '1px solid #e0e0e0' }}>
            <Typography variant="body2" color="text.secondary">
              Amount to Pay:
            </Typography>
            <Typography variant="h5" fontWeight="bold" color="#1976d2">
              Rs. {originalAmount.toLocaleString()}
            </Typography>
<<<<<<< HEAD
           
=======
            {wasDiscounted && (
              <Chip 
                label={`Discounted from Rs. ${calculatedTotal.toLocaleString()}`} 
                color="success" 
                size="small" 
                sx={{ mt: 1 }}
              />
            )}
>>>>>>> 1267e91042ed438a6a74727bb3b197dc15d1b209
          </Box>
        </Box>

        <Divider sx={{ my: 2 }} />

        {/* Fee Breakdown Inputs */}
        <Typography variant="subtitle2" gutterBottom sx={{ mb: 2 }}>
          Fee Breakdown:
        </Typography>
        {fee?.feeBreakdown ? (
          <Alert severity="info" sx={{ mb: 2 }}>
            Breakdown loaded from fee record. You can modify if needed.
          </Alert>
        ) : (
          <Alert severity="warning" sx={{ mb: 2 }}>
            This is an old fee record. Tuition auto-filled with total amount.
          </Alert>
        )}

        <Grid container spacing={2}>
          <Grid item xs={12} sm={6}>
            <TextField
              label="Tuition Fee"
              value={breakdown.tuitionFee}
              onChange={(e) => handleInputChange('tuitionFee', e.target.value)}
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
              label="Annual Fee (Optional)"
              value={breakdown.annualFee}
              onChange={(e) => handleInputChange('annualFee', e.target.value)}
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
              value={breakdown.admissionFee}
              onChange={(e) => handleInputChange('admissionFee', e.target.value)}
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
              value={breakdown.examFee}
              onChange={(e) => handleInputChange('examFee', e.target.value)}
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
              value={breakdown.otherFee}
              onChange={(e) => handleInputChange('otherFee', e.target.value)}
              fullWidth
              size="small"
              placeholder="0"
              InputProps={{
                startAdornment: <Typography sx={{ mr: 1 }}>Rs.</Typography>,
              }}
            />
          </Grid>
        </Grid>

        {/* Calculated Total */}
        <Box
          sx={{
            mt: 3,
            p: 2,
            backgroundColor: '#e8f5e9',
            borderRadius: 1,
            border: '1px solid #4caf50',
          }}
        >
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              Total (from breakdown):
            </Typography>
            <Typography variant="h6" fontWeight="bold">
              Rs. {calculatedTotal.toLocaleString()}
            </Typography>
          </Box>
<<<<<<< HEAD
          
=======
          {wasDiscounted && (
            <Typography variant="caption" color="success.main" sx={{ mt: 1, display: 'block' }}>
              Note: This fee was discounted. The PDF will show the breakdown total, but student pays Rs. {originalAmount.toLocaleString()}
            </Typography>
          )}
>>>>>>> 1267e91042ed438a6a74727bb3b197dc15d1b209
        </Box>
      </DialogContent>

      <DialogActions sx={{ p: 2, gap: 1 }}>
        <Button onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button
          onClick={handleGenerate}
          variant="contained"
          startIcon={loading ? <CircularProgress size={20} /> : <DownloadIcon />}
          disabled={loading}
        >
          {loading ? 'Generating...' : 'Generate Challan'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ChallanGenerator;