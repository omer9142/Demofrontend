import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { getTeacherTimetable } from "../../redux/timetableRelated/timetableHandle";
import {
  Box,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  CircularProgress,
  Card,
  CardContent,
  Chip,
  Avatar,
  Grid,
  useMediaQuery,
  useTheme,
  Tabs,
  Tab,
  AppBar,
  Toolbar,
  IconButton
} from '@mui/material';
import {
  Schedule,
  Class,
  Person,
  AccessTime,
  EventAvailable,
  CalendarToday,
  TrendingUp,
  Menu as MenuIcon,
  ArrowBackIos,
  ArrowForwardIos
} from '@mui/icons-material';
import ScrollToTop from '../../components/ScrollToTop'; // Import ScrollToTop

const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const periods = [
  "P1", "P2", "P3", "P4", "P5", "P6", "P7", "P8"
];

const fullPeriods = [
  "Period 1", "Period 2", "Period 3", "Period 4", 
  "Period 5", "Period 6", "Period 7", "Period 8"
];

const TeacherTimetable = () => {
  const dispatch = useDispatch();
  const { timetable, loading, error } = useSelector((state) => state.timetable);
  const { currentUser } = useSelector((state) => state.user);
  const teacherId = currentUser?._id;
  const theme = useTheme();
  
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const isSmallMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isTablet = useMediaQuery(theme.breakpoints.between('sm', 'md'));

  const [selectedDay, setSelectedDay] = useState(0);
  const [currentDayIndex, setCurrentDayIndex] = useState(0);

  useEffect(() => {
    if (teacherId) {
      dispatch(getTeacherTimetable(teacherId));
    }
  }, [dispatch, teacherId]);

  useEffect(() => {
    const today = new Date().getDay();
    const adjustedIndex = today === 0 ? 0 : today - 1; // Monday is 0, Sunday is 6
    setCurrentDayIndex(adjustedIndex);
    setSelectedDay(adjustedIndex);
  }, []);

  // Create timetable grid
  const createTimetableGrid = () => {
    const grid = {};

    days.forEach(day => {
      grid[day] = {};
      periods.forEach((_, index) => {
        grid[day][index + 1] = { free: true };
      });
    });

    timetable.forEach(slot => {
      if (grid[slot.day] && grid[slot.day][slot.periodNumber]) {
        grid[slot.day][slot.periodNumber] = {
          free: false,
          subject: slot.subjectName,
          className: slot.classId?.sclassName || "N/A",
          period: slot.periodNumber
        };
      }
    });

    return grid;
  };

  const timetableGrid = createTimetableGrid();
  const totalSlots = days.length * periods.length;
  const teachingSlots = timetable.length;
  const freeSlots = totalSlots - teachingSlots;
  const teachingDays = new Set(timetable.map(slot => slot.day)).size;

  const getCurrentDay = () => {
    const today = new Date();
    const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    return dayNames[today.getDay()];
  };

  const getCurrentPeriod = () => {
    const now = new Date();
    const hour = now.getHours();
    
    if (hour >= 8 && hour < 9) return 1;
    if (hour >= 9 && hour < 10) return 2;
    if (hour >= 10 && hour < 11) return 3;
    if (hour >= 11 && hour < 12) return 4;
    if (hour >= 13 && hour < 14) return 5;
    if (hour >= 14 && hour < 15) return 6;
    if (hour >= 15 && hour < 16) return 7;
    if (hour >= 16 && hour < 17) return 8;
    return null;
  };

  const isCurrentSlot = (day, periodIndex) => {
    const currentDay = getCurrentDay();
    const currentPeriod = getCurrentPeriod();
    return day === currentDay && (periodIndex + 1) === currentPeriod;
  };

  const getCellData = (day, periodIndex) => {
    const periodNumber = periodIndex + 1;
    const slot = timetableGrid[day] && timetableGrid[day][periodNumber];
    
    if (!slot || slot.free) return null;
    return {
      subject: slot.subject,
      className: slot.className
    };
  };

  const handleDayChange = (event, newValue) => {
    setSelectedDay(newValue);
  };

  const handleNextDay = () => {
    setSelectedDay((prev) => (prev + 1) % days.length);
  };

  const handlePrevDay = () => {
    setSelectedDay((prev) => (prev - 1 + days.length) % days.length);
  };

  // Mobile Day View Component
  const MobileDayView = ({ day }) => (
    <Box>
      <Card sx={{ mb: 2, bgcolor: 'primary.main', color: 'white' }}>
        <CardContent sx={{mt:2 , textAlign: 'center', py: 2 }}>
          <Typography variant="h6" fontWeight="bold">
            {day}
          </Typography>
          {day === getCurrentDay() && (
            <Typography variant="caption" sx={{ opacity: 0.9 }}>
              Today
            </Typography>
          )}
        </CardContent>
      </Card>

      {periods.map((period, periodIndex) => {
        const cellData = getCellData(day, periodIndex);
        const isCurrent = isCurrentSlot(day, periodIndex);
        
        return (
          <Card 
            key={periodIndex}
            sx={{ 
              mb: 2,
              border: isCurrent ? '2px solid' : '1px solid',
              borderColor: isCurrent ? 'primary.main' : 'divider',
              bgcolor: isCurrent ? 'primary.light' : 'background.paper'
            }}
          >
            <CardContent sx={{ p: 2 }}>
              <Box display="flex" justifyContent="space-between" alignItems="flex-start">
                <Box>
                  <Typography variant="subtitle1" fontWeight="bold">
                    {fullPeriods[periodIndex]}
                  </Typography>
                  {cellData ? (
                    <Box mt={1}>
                      <Chip
                        label={cellData.subject}
                        size="small"
                        color="primary"
                        sx={{ mb: 1 }}
                      />
                      <Typography variant="body2" color="textSecondary">
                        Class: {cellData.className}
                      </Typography>
                    </Box>
                  ) : (
                    <Typography 
                      variant="body2" 
                      color="textSecondary"
                      fontStyle="italic"
                      mt={1}
                    >
                      Free Period
                    </Typography>
                  )}
                </Box>
                {isCurrent && (
                  <Chip 
                    label="Now" 
                    size="small" 
                    color="secondary" 
                    variant="filled"
                  />
                )}
              </Box>
            </CardContent>
          </Card>
        );
      })}
    </Box>
  );

  if (loading) {
    return (
      <Box 
        display="flex" 
        flexDirection="column" 
        alignItems="center" 
        justifyContent="center" 
        minHeight="400px"
        sx={{ background: 'black' }}
      >
        <CircularProgress size={60} sx={{ color: 'white', mb: 2 }} />
        <Typography variant="h6" sx={{ color: 'white' }}>
          Loading your timetable...
        </Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ p: 2 }}>
        <Card sx={{ backgroundColor: '#ffebee', border: '1px solid #f44336' }}>
          <CardContent sx={{ textAlign: 'center', p: 3 }}>
            <Typography color="error" variant="h6" gutterBottom>
              Oops! Something went wrong
            </Typography>
            <Typography color="error" variant="body2">
              {error}
            </Typography>
          </CardContent>
        </Card>
      </Box>
    );
  }

  return (
    <>
      <ScrollToTop /> {/* Add ScrollToTop here */}
      <Box sx={{ 
        p: { xs: 1, sm: 2, md: 4 }, 
        background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)',
        minHeight: '100vh'
      }}>
        {/* Header Section */}
        <Card sx={{ mb: 3, background: 'black', color: 'white' }}>
          <CardContent sx={{ p: { xs: 2, sm: 3, md: 4 } }}>
            <Box display="flex" alignItems="center" gap={2} mb={2}>
              <Avatar sx={{ 
                bgcolor: 'rgba(255,255,255,0.2)', 
                width: { xs: 40, sm: 56 }, 
                height: { xs: 40, sm: 56 } 
              }}>
                <Schedule sx={{ fontSize: { xs: 24, sm: 32 } }} />
              </Avatar>
              <Box>
                <Typography variant={isMobile ? "h5" : "h4"} fontWeight="bold">
                  Teaching Schedule
                </Typography>
                <Typography variant="body2" sx={{ opacity: 0.9, mt: 0.5 }}>
                  Weekly timetable for {currentUser?.name}
                </Typography>
              </Box>
            </Box>
            
            {getCurrentDay() !== 'Sunday' && (
              <Chip 
                label={`Today is ${getCurrentDay()}`}
                size={isMobile ? "small" : "medium"}
                sx={{ 
                  bgcolor: 'rgba(255,255,255,0.2)', 
                  color: 'white',
                  fontWeight: 'bold'
                }}
              />
            )}
          </CardContent>
        </Card>

        {/* Stats Cards */}
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid item xs={6} sm={3}>
            <Card sx={{ p: 1.5, display: 'flex', alignItems: 'center', height: '100%' }}>
              <Avatar sx={{ 
                bgcolor: '#e3f2fd', 
                mr: 1.5,
                width: { xs: 32, sm: 40 },
                height: { xs: 32, sm: 40 }
              }}>
                <AccessTime sx={{ color: '#1976d2', fontSize: { xs: 18, sm: 24 } }} />
              </Avatar>
              <Box>
                <Typography variant={isMobile ? "h6" : "h5"} fontWeight="bold" color="primary">
                  {teachingSlots}
                </Typography>
                <Typography variant="caption" color="textSecondary">
                  Teaching Hours
                </Typography>
              </Box>
            </Card>
          </Grid>
          <Grid item xs={6} sm={3}>
            <Card sx={{ p: 1.5, display: 'flex', alignItems: 'center', height: '100%' }}>
              <Avatar sx={{ 
                bgcolor: '#e8f5e8', 
                mr: 1.5,
                width: { xs: 32, sm: 40 },
                height: { xs: 32, sm: 40 }
              }}>
                <EventAvailable sx={{ color: '#388e3c', fontSize: { xs: 18, sm: 24 } }} />
              </Avatar>
              <Box>
                <Typography variant={isMobile ? "h6" : "h5"} fontWeight="bold" color="#388e3c">
                  {freeSlots}
                </Typography>
                <Typography variant="caption" color="textSecondary">
                  Free Periods
                </Typography>
              </Box>
            </Card>
          </Grid>
          <Grid item xs={6} sm={3}>
            <Card sx={{ p: 1.5, display: 'flex', alignItems: 'center', height: '100%' }}>
              <Avatar sx={{ 
                bgcolor: '#f3e5f5', 
                mr: 1.5,
                width: { xs: 32, sm: 40 },
                height: { xs: 32, sm: 40 }
              }}>
                <CalendarToday sx={{ color: '#7b1fa2', fontSize: { xs: 18, sm: 24 } }} />
              </Avatar>
              <Box>
                <Typography variant={isMobile ? "h6" : "h5"} fontWeight="bold" color="#7b1fa2">
                  {teachingDays}
                </Typography>
                <Typography variant="caption" color="textSecondary">
                  Teaching Days
                </Typography>
              </Box>
            </Card>
          </Grid>
          <Grid item xs={6} sm={3}>
            <Card sx={{ p: 1.5, display: 'flex', alignItems: 'center', height: '100%' }}>
              <Avatar sx={{ 
                bgcolor: '#fff3e0', 
                mr: 1.5,
                width: { xs: 32, sm: 40 },
                height: { xs: 32, sm: 40 }
              }}>
                <TrendingUp sx={{ color: '#f57c00', fontSize: { xs: 18, sm: 24 } }} />
              </Avatar>
              <Box>
                <Typography variant={isMobile ? "h6" : "h5"} fontWeight="bold" color="#f57c00">
                  {days.length}
                </Typography>
                <Typography variant="caption" color="textSecondary">
                  Total Days
                </Typography>
              </Box>
            </Card>
          </Grid>
        </Grid>

        {(!timetable || timetable.length === 0) ? (
          <Card sx={{ textAlign: 'center', p: { xs: 3, sm: 6 } }}>
            <Class sx={{ fontSize: { xs: 60, sm: 80 }, color: '#bdbdbd', mb: 2 }} />
            <Typography variant={isMobile ? "h6" : "h5"} color="textSecondary" gutterBottom>
              No Timetable Assigned
            </Typography>
            <Typography variant="body2" color="textSecondary">
              Your teaching schedule will appear here once assigned.
            </Typography>
          </Card>
        ) : isMobile ? (
          // Mobile View - Single Day at a time
          <Box>
            {/* Day Navigation */}
            <Card sx={{ mb: 2 }}>
              <CardContent sx={{ p: 2 }}>
                <Box display="flex" alignItems="center" justifyContent="space-between">
                  <IconButton onClick={handlePrevDay} size="small">
                    <ArrowBackIos fontSize="small" />
                  </IconButton>
                  
                  <Tabs
                    value={selectedDay}
                    onChange={handleDayChange}
                    variant="scrollable"
                    scrollButtons="auto"
                    sx={{ minHeight: 'auto' }}
                  >
                    {days.map((day, index) => (
                      <Tab 
                        key={index}
                        label={day.substring(0, 3)}
                        sx={{ 
                          minWidth: 'auto', 
                          px: 1.5,
                          fontSize: '0.8rem',
                          minHeight: '40px',
                        }}
                      />
                    ))}
                  </Tabs>
                  
                  <IconButton onClick={handleNextDay} size="small">
                    <ArrowForwardIos fontSize="small" />
                  </IconButton>
                </Box>
              </CardContent>
            </Card>

            {/* Mobile Day Schedule */}
            <MobileDayView day={days[selectedDay]} />
          </Box>
        ) : (
          // Desktop/Tablet View - Full Timetable
          <Card sx={{ borderRadius: 2, boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }}>
            <CardContent sx={{ p: 0 }}>
              <TableContainer sx={{ maxHeight: isTablet ? 500 : 'none' }}>
                <Table 
                  sx={{ 
                    '& .MuiTableCell-root': { 
                      borderColor: '#e0e0e0',
                      py: { xs: 1, sm: 1.5, md: 2.5 }
                  } 
                }}
                size={isTablet ? "small" : "medium"}
              >
                <TableHead>
                  <TableRow sx={{ bgcolor: '#fafafa' }}>
                    <TableCell 
                      sx={{ 
                        fontWeight: 'bold', 
                        fontSize: { xs: '0.8rem', sm: '0.9rem', md: '1.1rem' },
                        py: 2,
                        borderRight: '2px solid #e0e0e0',
                        minWidth: { xs: 80, sm: 100, md: 120 }
                      }}
                    >
                      <Box display="flex" alignItems="center" gap={0.5}>
                        <Person sx={{ fontSize: { xs: 16, sm: 20 }, color: '#666' }} />
                        <Typography variant="inherit">
                          Day / Period
                        </Typography>
                      </Box>
                    </TableCell>
                    {periods.map((period, index) => (
                      <TableCell 
                        key={index} 
                        align="center"
                        sx={{ 
                          fontWeight: 'bold', 
                          fontSize: { xs: '0.7rem', sm: '0.8rem', md: '0.95rem' },
                          py: 2,
                          minWidth: { xs: 60, sm: 80, md: 100 }
                        }}
                      >
                        {isTablet ? period : fullPeriods[index]}
                      </TableCell>
                    ))}
                  </TableRow>
                </TableHead>

                <TableBody>
                  {days.map((day, dayIndex) => (
                    <TableRow 
                      key={dayIndex}
                      sx={{ 
                        '&:hover': { bgcolor: '#f8f9fa' }
                      }}
                    >
                      <TableCell 
                        sx={{ 
                          fontWeight: 'bold',
                          fontSize: { xs: '0.8rem', sm: '0.9rem', md: '1rem' },
                          py: 2,
                          borderRight: '2px solid #e0e0e0',
                          bgcolor: '#f5f5f5'
                        }}
                      >
                        {day}
                      </TableCell>
                      {periods.map((period, periodIndex) => {
                        const cellData = getCellData(day, periodIndex);
                        const isCurrent = isCurrentSlot(day, periodIndex);
                        
                        return (
                          <TableCell 
                            key={periodIndex} 
                            align="center"
                            sx={{ 
                              py: 2,
                              position: 'relative',
                              bgcolor: isCurrent ? '#e3f2fd' : 'inherit',
                              border: isCurrent ? '2px solid #1976d2' : 'inherit'
                            }}
                          >
                            {cellData ? (
                              <Box>
                                <Chip
                                  label={cellData.subject}
                                  size={isTablet ? "small" : "medium"}
                                  sx={{
                                    bgcolor: '#e8f5e8',
                                    color: '#2e7d32',
                                    fontWeight: 'medium',
                                    mb: 0.5,
                                    fontSize: { xs: '0.7rem', sm: '0.8rem' },
                                    maxWidth: '100%',
                                    '& .MuiChip-label': {
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis'
                                    }
                                  }}
                                />
                                <Typography 
                                  variant="caption" 
                                  display="block" 
                                  color="textSecondary"
                                  sx={{ fontSize: { xs: '0.6rem', sm: '0.7rem' } }}
                                >
                                  {cellData.className}
                                </Typography>
                                {isCurrent && (
                                  <Typography 
                                    variant="caption" 
                                    sx={{ 
                                      display: 'block', 
                                      mt: 0.5, 
                                      color: '#000000ff',
                                      fontWeight: 'bold',
                                      fontSize: { xs: '0.6rem', sm: '0.7rem' }
                                    }}
                                  >
                                    Current
                                  </Typography>
                                )}
                              </Box>
                            ) : (
                              <Typography 
                                variant="body2" 
                                sx={{ 
                                  color: '#bdbdbd',
                                  fontStyle: 'italic',
                                  fontSize: { xs: '0.7rem', sm: '0.8rem' }
                                }}
                              >
                                Free
                              </Typography>
                            )}
                          </TableCell>
                        );
                      })}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </CardContent>
        </Card>
      )}
      
      {/* Footer Info */}
      <Card sx={{ mt: 3, bgcolor: '#f8f9fa' }}>
        <CardContent sx={{ py: 1.5 }}>
          <Typography 
            variant="body2" 
            color="textSecondary" 
            align="center"
            sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}
          >
            Timetable updates automatically. Contact administration for any schedule changes.
          </Typography>
        </CardContent>
      </Card>
      </Box>
    </>
  );
};

export default TeacherTimetable;