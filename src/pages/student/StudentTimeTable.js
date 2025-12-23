import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { getStudentTimetable } from '../../redux/studentRelated/studentHandle';
import {
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  Box,
  CircularProgress,
  Card,
  CardContent,
  Chip,
  Grid,
  Avatar,
  useTheme,
  useMediaQuery,
  Tabs,
  Tab,
  IconButton,
  AppBar,
  Toolbar,
} from '@mui/material';
import { 
  Schedule, 
  Class, 
  Person, 
  AccessTime,
  EventAvailable,
  CalendarToday,
  TrendingUp,
  ArrowBackIos,
  ArrowForwardIos 
} from '@mui/icons-material';
import ScrollToTop from '../../components/ScrollToTop';

const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const periods = [
  "Period 1",
  "Period 2", 
  "Period 3",
  "Period 4",
  "Period 5",
  "Period 6",
  "Period 7",
  "Period 8",
];

const shortPeriods = ["P1", "P2", "P3", "P4", "P5", "P6", "P7", "P8"];

const dayColors = {
  Monday: '#1976d2',
  Tuesday: '#388e3c',
  Wednesday: '#f57c00',
  Thursday: '#7b1fa2',
  Friday: '#d32f2f',
};

const StudentTimeTable = () => {
  const dispatch = useDispatch();
  const { loading, error, timetable } = useSelector((state) => state.student);
  const { currentUser } = useSelector((state) => state.user);
  const studentId = currentUser?._id;
  
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const isSmallMobile = useMediaQuery(theme.breakpoints.down('sm'));

  const [selectedDay, setSelectedDay] = useState(0);
  const [currentDayIndex, setCurrentDayIndex] = useState(0);

  useEffect(() => {
    console.log("StudentTimeTable mounted, studentId:", studentId);
    console.log("Current timetable data:", timetable);
    if (studentId) {
      dispatch(getStudentTimetable(studentId));
    }
  }, [dispatch, studentId]);

  useEffect(() => {
    const today = new Date().getDay();
    const adjustedIndex = today === 0 ? 0 : today - 1; // Monday is 0, Sunday is 6
    setCurrentDayIndex(adjustedIndex);
    setSelectedDay(adjustedIndex);
  }, []);

  const getCellData = (day, periodIndex) => {
    const entry = timetable?.find(
      (t) => t.day === day && t.periodNumber === periodIndex + 1
    );
    
    if (!entry) return null;
    return entry.subjectName || "Unknown Subject";
  };

  const getCurrentDay = () => {
    const today = new Date();
    const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    return dayNames[today.getDay()];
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

  // Calculate statistics
  const totalSlots = days.length * periods.length;
  const classSlots = timetable?.length || 0;
  const freeSlots = totalSlots - classSlots;
  const classDays = new Set(timetable?.map(slot => slot.day) || []).size;

  // Mobile Day View Component
  const MobileDayView = ({ day }) => (
    <Box>
      <Card sx={{ mb: 2, bgcolor: dayColors[day], color: 'white' }}>
        <CardContent sx={{ textAlign: 'center', py: 2 }}>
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
        const subject = getCellData(day, periodIndex);
        
        return (
          <Card 
            key={periodIndex}
            sx={{ 
              mb: 2,
              border: '1px solid',
              borderColor: 'divider',
              bgcolor: 'background.paper',
              boxShadow: 1,
            }}
          >
            <CardContent sx={{ p: 2 }}>
              <Box display="flex" justifyContent="space-between" alignItems="flex-start">
                <Box flex={1}>
                  <Typography variant="subtitle1" fontWeight="bold" color="primary">
                    {period}
                  </Typography>
                  {subject ? (
                    <Box mt={1}>
                      <Chip
                        label={subject}
                        size="small"
                        color="primary"
                        sx={{ mb: 1 }}
                      />
                      <Typography variant="body2" color="textSecondary">
                        {subject === 'Unknown Subject' ? 'Subject not specified' : 'Class in session'}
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
        sx={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}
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
      <Box sx={{ p: 4 }}>
        <Card sx={{ backgroundColor: '#ffebee', border: '1px solid #f44336' }}>
          <CardContent sx={{ textAlign: 'center' }}>
            <Typography color="error" variant="h6">
              Oops! Something went wrong
            </Typography>
            <Typography color="error" sx={{ mt: 1 }}>
              {error}
            </Typography>
          </CardContent>
        </Card>
      </Box>
    );
  }

  return (
    <>
      <ScrollToTop />
      <Box sx={{ 
        p: { xs: 1, sm: 2, md: 4 }, 
        background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)',
        minHeight: '100vh',
        marginTop: { xs: '-20px', md: '-64px'}
      }}>
        <br/>
        <br/>
        <br/>
        {/* Header Section */}
        <Card sx={{ mb: 1, background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white' }}>
          <CardContent sx={{ p: { xs: 2, sm: 3, md: 4 }}}>
           
            <Box display="flex" alignItems="center" gap={2} mb={2}>
              <Avatar sx={{ 
                bgcolor: 'rgba(255,255,255,0.2)', 
                width: { xs: 40, sm: 56 }, 
                height: { xs: 40, sm: 56 } 
              }}>
                <Schedule sx={{ fontSize: { xs: 24, sm: 32 } }} />
              </Avatar>
              <Box >
                <Typography variant={isMobile ? "h5" : "h4"} fontWeight="bold">
                  My Class Timetable
                </Typography>
                <Typography variant="body2" sx={{ opacity: 0.9, mt: 0.5 }}>
                  Welcome back, {currentUser?.name || 'Student'}! Here's your weekly schedule.
                </Typography>
              </Box>
            </Box>
            
            {getCurrentDay() !== 'Saturday' && getCurrentDay() !== 'Sunday' && (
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
                  {classSlots}
                </Typography>
                <Typography variant="caption" color="textSecondary">
                  Class Hours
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
                  {classDays}
                </Typography>
                <Typography variant="caption" color="textSecondary">
                  Class Days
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
              No Timetable Available
            </Typography>
            <Typography variant="body2" color="textSecondary">
              Your class timetable hasn't been created yet. Please contact your administrator.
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
                          minHeight: '40px'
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
          // Desktop View - Full Timetable
          <Card sx={{ borderRadius: 3, boxShadow: '0 8px 32px rgba(0,0,0,0.1)' }}>
            <CardContent sx={{ p: 0 }}>
              <TableContainer>
                <Table sx={{ '& .MuiTableCell-root': { borderColor: '#e0e0e0' } }}>
                  <TableHead>
                    <TableRow sx={{ bgcolor: '#fafafa' }}>
                      <TableCell 
                        sx={{ 
                          fontWeight: 'bold', 
                          fontSize: '1.1rem',
                          py: 2,
                          borderRight: '2px solid #e0e0e0'
                        }}
                      >
                        <Box display="flex" alignItems="center" gap={1}>
                          <Person sx={{ color: '#666' }} />
                          Day
                        </Box>
                      </TableCell>
                      {periods.map((period, index) => (
                        <TableCell 
                          key={index} 
                          align="center"
                          sx={{ 
                            fontWeight: 'bold', 
                            fontSize: '0.95rem',
                            py: 2,
                            minWidth: 120
                          }}
                        >
                          {period}
                        </TableCell>
                      ))}
                    </TableRow>
                  </TableHead>

                  <TableBody>
                    {days.map((day, rowIndex) => (
                      <TableRow 
                        key={rowIndex}
                        sx={{ 
                          '&:hover': { bgcolor: '#f8f9fa' },
                          bgcolor: getCurrentDay() === day ? 'rgba(25, 118, 210, 0.08)' : 'inherit'
                        }}
                      >
                        <TableCell 
                          sx={{ 
                            fontWeight: 'bold',
                            fontSize: '1rem',
                            py: 2.5,
                            borderRight: '2px solid #e0e0e0',
                            bgcolor: dayColors[day],
                            color: 'white',
                            position: 'relative'
                          }}
                        >
                          {day}
                          {getCurrentDay() === day && (
                            <Chip 
                              label="Today"
                              size="small"
                              sx={{ 
                                position: 'absolute',
                                bottom: 4,
                                right: 8,
                                bgcolor: 'rgba(255,255,255,0.3)',
                                color: 'white',
                                fontSize: '0.7rem'
                              }}
                            />
                          )}
                        </TableCell>
                        {periods.map((_, colIndex) => {
                          const subject = getCellData(day, colIndex);
                          
                          return (
                            <TableCell 
                              key={colIndex} 
                              align="center"
                              sx={{ 
                                py: 2.5,
                                position: 'relative'
                              }}
                            >
                              {subject ? (
                                <Box>
                                  <Chip
                                    label={subject}
                                    sx={{
                                      bgcolor: subject === 'Unknown Subject' ? '#ffebee' : '#e8f5e8',
                                      color: subject === 'Unknown Subject' ? '#d32f2f' : '#2e7d2e',
                                      fontWeight: 'medium',
                                      minWidth: 80,
                                      '&:hover': {
                                        transform: 'scale(1.05)',
                                        transition: 'transform 0.2s'
                                      }
                                    }}
                                  />
                                </Box>
                              ) : (
                                <Typography 
                                  variant="body2" 
                                  sx={{ 
                                    color: '#bdbdbd',
                                    fontStyle: 'italic'
                                  }}
                                >
                                  Free Period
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
          <CardContent sx={{ py: 2 }}>
            <Typography variant="body2" color="textSecondary" align="center">
              Timetable updates automatically. Contact your class teacher for any schedule changes.
            </Typography>
          </CardContent>
        </Card>
      </Box>
    </>
  );
};

export default StudentTimeTable;