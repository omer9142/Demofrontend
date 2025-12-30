import React, { useEffect, useState, useMemo, useCallback } from 'react';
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

// Constants outside component
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const PERIODS = [
  "Period 1",
  "Period 2", 
  "Period 3",
  "Period 4",
  "Period 5",
  "Period 6",
  "Period 7",
  "Period 8",
];
const SHORT_PERIODS = ["P1", "P2", "P3", "P4", "P5", "P6", "P7", "P8"];

const DAY_COLORS = {
  Monday: '#1976d2',
  Tuesday: '#388e3c',
  Wednesday: '#f57c00',
  Thursday: '#7b1fa2',
  Friday: '#d32f2f',
};

// Memoized components
const StatsCard = React.memo(({ icon: Icon, value, label, color, isMobile }) => (
  <Card sx={{ p: 1.5, display: 'flex', alignItems: 'center', height: '100%' }}>
    <Avatar sx={{ 
      bgcolor: `${color}15`, 
      mr: 1.5,
      width: { xs: 32, sm: 40 },
      height: { xs: 32, sm: 40 }
    }}>
      <Icon sx={{ color, fontSize: { xs: 18, sm: 24 } }} />
    </Avatar>
    <Box>
      <Typography variant={isMobile ? "h6" : "h5"} fontWeight="bold" color={color}>
        {value}
      </Typography>
      <Typography variant="caption" color="textSecondary">
        {label}
      </Typography>
    </Box>
  </Card>
));

const DesktopTableCell = React.memo(({ day, colIndex, timetable, isCurrentDay }) => {
  const subject = useMemo(() => {
    const entry = timetable?.find(
      (t) => t.day === day && t.periodNumber === colIndex + 1
    );
    return entry?.subjectName || null;
  }, [day, colIndex, timetable]);

  if (subject) {
    return (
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
    );
  }

  return (
    <Typography 
      variant="body2" 
      sx={{ 
        color: '#bdbdbd',
        fontStyle: 'italic'
      }}
    >
      Free Period
    </Typography>
  );
});

const MobilePeriodCard = React.memo(({ period, periodIndex, day, timetable }) => {
  const subject = useMemo(() => {
    const entry = timetable?.find(
      (t) => t.day === day && t.periodNumber === periodIndex + 1
    );
    return entry?.subjectName || null;
  }, [day, periodIndex, timetable]);

  return (
    <Card 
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
});

const MobileDayView = React.memo(({ day, currentDay }) => (
  <Box>
    <Card sx={{ mb: 2, bgcolor: DAY_COLORS[day], color: 'white' }}>
      <CardContent sx={{ textAlign: 'center', py: 2 }}>
        <Typography variant="h6" fontWeight="bold">
          {day}
        </Typography>
        {day === currentDay && (
          <Typography variant="caption" sx={{ opacity: 0.9 }}>
            Today
          </Typography>
        )}
      </CardContent>
    </Card>
  </Box>
));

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

  // Memoize current day calculation
  const currentDay = useMemo(() => {
    const today = new Date();
    const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    return dayNames[today.getDay()];
  }, []);

  // Memoize statistics
  const stats = useMemo(() => {
    const totalSlots = DAYS.length * PERIODS.length;
    const classSlots = timetable?.length || 0;
    const freeSlots = totalSlots - classSlots;
    const classDays = new Set(timetable?.map(slot => slot.day) || []).size;
    
    return { totalSlots, classSlots, freeSlots, classDays };
  }, [timetable]);

  // Optimize cell data function
  const getCellData = useCallback((day, periodIndex) => {
    const entry = timetable?.find(
      (t) => t.day === day && t.periodNumber === periodIndex + 1
    );
    return entry?.subjectName || null;
  }, [timetable]);

  // Optimize handlers
  const handleDayChange = useCallback((event, newValue) => {
    setSelectedDay(newValue);
  }, []);

  const handleNextDay = useCallback(() => {
    setSelectedDay((prev) => (prev + 1) % DAYS.length);
  }, []);

  const handlePrevDay = useCallback(() => {
    setSelectedDay((prev) => (prev - 1 + DAYS.length) % DAYS.length);
  }, []);

  useEffect(() => {
    if (studentId) {
      dispatch(getStudentTimetable(studentId));
    }
  }, [dispatch, studentId]);

  useEffect(() => {
    const today = new Date().getDay();
    const adjustedIndex = today === 0 ? 0 : today - 1;
    setCurrentDayIndex(adjustedIndex);
    setSelectedDay(adjustedIndex);
  }, []);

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
              <Box>
                <Typography variant={isMobile ? "h5" : "h4"} fontWeight="bold">
                  My Class Timetable
                </Typography>
                <Typography variant="body2" sx={{ opacity: 0.9, mt: 0.5 }}>
                  Welcome back, {currentUser?.name || 'Student'}! Here's your weekly schedule.
                </Typography>
              </Box>
            </Box>
            
            {currentDay !== 'Saturday' && currentDay !== 'Sunday' && (
              <Chip 
                label={`Today is ${currentDay}`}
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
        {/* <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid item xs={6} sm={3}>
            <StatsCard
              icon={AccessTime}
              value={stats.classSlots}
              label="Class Hours"
              color="#1976d2"
              isMobile={isMobile}
            />
          </Grid>
          <Grid item xs={6} sm={3}>
            <StatsCard
              icon={EventAvailable}
              value={stats.freeSlots}
              label="Free Periods"
              color="#388e3c"
              isMobile={isMobile}
            />
          </Grid>
          <Grid item xs={6} sm={3}>
            <StatsCard
              icon={CalendarToday}
              value={stats.classDays}
              label="Class Days"
              color="#7b1fa2"
              isMobile={isMobile}
            />
          </Grid>
          <Grid item xs={6} sm={3}>
            <StatsCard
              icon={TrendingUp}
              value={DAYS.length}
              label="Total Days"
              color="#f57c00"
              isMobile={isMobile}
            />
          </Grid>
        </Grid> */}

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
                    {DAYS.map((day, index) => (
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

            {/* Mobile Day Header */}
            <MobileDayView day={DAYS[selectedDay]} currentDay={currentDay} />
            
            {/* Mobile Period Cards */}
            {PERIODS.map((period, periodIndex) => (
              <MobilePeriodCard
                key={periodIndex}
                period={period}
                periodIndex={periodIndex}
                day={DAYS[selectedDay]}
                timetable={timetable}
              />
            ))}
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
                      {PERIODS.map((period, index) => (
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
                    {DAYS.map((day, rowIndex) => {
                      const isCurrent = currentDay === day;
                      return (
                        <TableRow 
                          key={rowIndex}
                          sx={{ 
                            '&:hover': { bgcolor: '#f8f9fa' },
                            bgcolor: isCurrent ? 'rgba(25, 118, 210, 0.08)' : 'inherit'
                          }}
                        >
                          <TableCell 
                            sx={{ 
                              fontWeight: 'bold',
                              fontSize: '1rem',
                              py: 2.5,
                              borderRight: '2px solid #e0e0e0',
                              bgcolor: DAY_COLORS[day],
                              color: 'white',
                              position: 'relative'
                            }}
                          >
                            {day}
                            {isCurrent && (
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
                          {PERIODS.map((_, colIndex) => (
                            <TableCell 
                              key={colIndex} 
                              align="center"
                              sx={{ 
                                py: 2.5,
                                position: 'relative'
                              }}
                            >
                              <DesktopTableCell
                                day={day}
                                colIndex={colIndex}
                                timetable={timetable}
                                isCurrentDay={isCurrent}
                              />
                            </TableCell>
                          ))}
                        </TableRow>
                      );
                    })}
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

export default React.memo(StudentTimeTable);