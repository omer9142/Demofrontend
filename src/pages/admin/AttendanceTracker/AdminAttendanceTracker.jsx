import React, { useEffect, useState } from "react";
import {
  Box,
  Typography,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  CircularProgress,
  Card,
  CardContent,
  Chip,
  Alert,
  Grid,
  TextField,
  useTheme,
  useMediaQuery,
  alpha,
  Container,
  IconButton,
  Tooltip,
} from "@mui/material";
import {
  CheckCircle,
  Cancel,
  CalendarToday,
  School,
  Person,
  AccessTime,
  Refresh,
  TrendingUp,
} from "@mui/icons-material";

import { useSelector, useDispatch } from "react-redux";
import { getDailyAttendanceTracker } from "../../../redux/AttendanceTracker/attendanceTrackerHandle";

const AdminAttendanceTracker = () => {
  const dispatch = useDispatch();
  const { dailyTracker, loading, error } = useSelector(
    (state) => state.attendanceTracker
  );
  const theme = useTheme();
  const isMobile = useMediaQuery("(max-width: 768px)");

  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split("T")[0]
  );

  useEffect(() => {
    dispatch(getDailyAttendanceTracker(selectedDate));
  }, [dispatch, selectedDate]);

  const handleRefresh = () => {
    dispatch(getDailyAttendanceTracker(selectedDate));
  };

  const takenCount = dailyTracker.filter((c) => c.status === "Taken").length;
  const notTakenCount = dailyTracker.filter((c) => c.status === "Not Taken").length;
  const totalClasses = dailyTracker.length;
  const completionRate = totalClasses > 0 
    ? Math.round((takenCount / totalClasses) * 100) 
    : 0;

  const formattedDate = new Date(selectedDate).toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  if (loading) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="60vh"
      >
        <CircularProgress size={60} />
      </Box>
    );
  }

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      {/* Header */}
      <Card
        sx={{
          mb: 3,
          background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
          color: "white",
          boxShadow: theme.shadows[8],
        }}
      >
        <CardContent sx={{ p: 4 }}>
          <Box display="flex" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={2}>
            <Box display="flex" alignItems="center">
              <TrendingUp sx={{ fontSize: 40, mr: 2 }} />
              <Box>
                <Typography variant="h4" fontWeight="bold">
                  Attendance Tracker
                </Typography>
                <Typography variant="body2" sx={{ opacity: 0.9, mt: 0.5 }}>
                  Monitor daily attendance across all classes
                </Typography>
              </Box>
            </Box>
            <Tooltip title="Refresh Data">
              <IconButton
                onClick={handleRefresh}
                sx={{
                  bgcolor: "rgba(255,255,255,0.2)",
                  color: "white",
                  "&:hover": { bgcolor: "rgba(255,255,255,0.3)" },
                }}
              >
                <Refresh />
              </IconButton>
            </Tooltip>
          </Box>
        </CardContent>
      </Card>

      {/* Date Selector & Stats */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} md={3}>
          <Card sx={{ height: "100%", boxShadow: theme.shadows[2] }}>
            <CardContent>
              <Box display="flex" alignItems="center" mb={2}>
                <CalendarToday sx={{ mr: 1, color: theme.palette.primary.main }} />
                <Typography variant="subtitle2" fontWeight="bold">
                  Select Date
                </Typography>
              </Box>
              <TextField
                type="date"
                fullWidth
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                InputLabelProps={{ shrink: true }}
                size="small"
              />
              <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: "block" }}>
                {formattedDate}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

    

       

       
      </Grid>

      {/* Error Alert */}
      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* Classes Table */}
      <Card sx={{ boxShadow: theme.shadows[3] }}>
        <CardContent sx={{ p: 0 }}>
          <Box
            sx={{
              p: 3,
              borderBottom: 1,
              borderColor: "divider",
              bgcolor: alpha(theme.palette.primary.main, 0.05),
            }}
          >
            <Typography variant="h6" fontWeight="bold">
              Classes Overview
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {totalClasses} total classes
            </Typography>
          </Box>

          <Box sx={{ width: "100%", overflowX: "auto" }}>
            <Table size={isMobile ? "small" : "medium"}>
              <TableHead sx={{ bgcolor: alpha(theme.palette.grey[500], 0.1) }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: "bold" }}>Class Name</TableCell>
                  <TableCell sx={{ fontWeight: "bold" }}>
                    <Box display="flex" alignItems="center" gap={0.5}>
                      <Person fontSize="small" />
                      Class Teacher
                    </Box>
                  </TableCell>
                  <TableCell align="center" sx={{ fontWeight: "bold" }}>
                    Status
                  </TableCell>
                  <TableCell sx={{ fontWeight: "bold" }}>
                    <Box display="flex" alignItems="center" gap={0.5}>
                      <AccessTime fontSize="small" />
                      Marked At
                    </Box>
                  </TableCell>
                  <TableCell align="center" sx={{ fontWeight: "bold" }}>
                    Count
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {dailyTracker.length > 0 ? (
                  dailyTracker.map((classData) => (
                    <TableRow
                      key={classData.classId}
                      sx={{
                        "&:hover": {
                          bgcolor: alpha(theme.palette.primary.main, 0.05),
                        },
                      }}
                    >
                      <TableCell>
                        <Box display="flex" alignItems="center" gap={1}>
                          <School color="primary" fontSize="small" />
                          <Typography variant="body2" fontWeight="medium">
                            {classData.className}
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" color="text.secondary">
                          {classData.classTeacher}
                        </Typography>
                      </TableCell>
                      <TableCell align="center">
                        {classData.status === "Taken" ? (
                          <Chip
                            icon={<CheckCircle />}
                            label="Taken"
                            color="success"
                            size="small"
                            sx={{ fontWeight: "bold" }}
                          />
                        ) : (
                          <Chip
                            icon={<Cancel />}
                            label="Not Taken"
                            color="error"
                            size="small"
                            sx={{ fontWeight: "bold" }}
                          />
                        )}
                      </TableCell>
                      <TableCell>
                        {classData.markedAt ? (
                          <Typography variant="body2" color="text.secondary">
                            {new Date(classData.markedAt).toLocaleTimeString(
                              "en-US",
                              {
                                hour: "2-digit",
                                minute: "2-digit",
                              }
                            )}
                          </Typography>
                        ) : (
                          <Typography variant="body2" color="text.disabled">
                            —
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell align="center">
                        <Chip
                          label={classData.attendanceCount || 0}
                          size="small"
                          variant="outlined"
                          color="primary"
                        />
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 8 }}>
                      <School
                        sx={{
                          fontSize: 64,
                          color: "text.disabled",
                          mb: 2,
                        }}
                      />
                      <Typography variant="h6" color="text.secondary">
                        No classes found
                      </Typography>
                      <Typography variant="body2" color="text.disabled">
                        There are no classes registered in the system
                      </Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </Box>
        </CardContent>
      </Card>
    </Container>
  );
};

export default AdminAttendanceTracker;