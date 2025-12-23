import React, { useEffect, useState } from "react";
import { Container, Grid, Paper, Typography, Box, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Chip, CircularProgress } from "@mui/material";
import { useDispatch, useSelector } from "react-redux";
import { calculateOverallAttendancePercentage } from "../../components/attendanceCalculator";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Legend,
  Tooltip,
} from "recharts";
import { getUserDetails } from "../../redux/userRelated/userHandle";
import { getSubjectList } from "../../redux/sclassRelated/sclassHandle";
import { getStudentAttendance, getStudentTimetable } from "../../redux/studentRelated/studentHandle";
import styled from "styled-components";
import SeeNotice from "../../components/SeeNotice";
import WelcomeImage from "../../assets/student-welcome.png";
import ScrollToTop from "../../components/ScrollToTop";

const COLORS = ["#1e4f8fff", "#c51e1eff"];

const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const periods = ["Period 1", "Period 2", "Period 3", "Period 4", "Period 5", "Period 6", "Period 7", "Period 8"];

const dayColors = {
  Monday: '#1976d2',
  Tuesday: '#388e3c',
  Wednesday: '#f57c00',
  Thursday: '#7b1fa2',
  Friday: '#d32f2f',
};

const StudentHomePage = () => {
  const dispatch = useDispatch();

  const { userDetails, currentUser, loading, response } = useSelector((state) => state.user);
  const { subjectsList } = useSelector((state) => state.sclass);
  const { attendance, timetable, loading: timetableLoading } = useSelector((state) => state.student);

  const [subjectAttendance, setSubjectAttendance] = useState([]);

  const classID = currentUser.sclassName._id;
  const studentId = currentUser?._id;

  useEffect(() => {
    if (currentUser?._id) {
      dispatch(getUserDetails(currentUser._id, "Student"));
      dispatch(getSubjectList(classID, "ClassSubjects"));
      dispatch(getStudentAttendance(currentUser._id));
      dispatch(getStudentTimetable(currentUser._id));
    }
  }, [dispatch, currentUser?._id, classID]);

  useEffect(() => {
    if (attendance && attendance.length > 0) {
      setSubjectAttendance(attendance);
    }
  }, [attendance]);

  // Timetable helper functions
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

  const overallAttendancePercentage = calculateOverallAttendancePercentage(subjectAttendance);
  const overallAbsentPercentage = 100 - overallAttendancePercentage;

  const chartData = [
    { name: "Present", value: overallAttendancePercentage },
    { name: "Absent", value: overallAbsentPercentage },
  ];

  return (
    <>
      <ScrollToTop />
      <Container maxWidth="lg" sx={{ mt: 1, mb: 4,mt:4  }}>
        <Grid container spacing={3}>
          {/* Welcome Card */}
          <Grid item xs={12}>
            <WelcomeCard>
              <WelcomeContent>
                <div>
                  <Typography variant="h4" sx={{ fontWeight: "bold", mb: 1, mt:-1, color: "black" }}>
                    Hey {currentUser?.name || "Student"}
                  </Typography>
                  <Typography variant="subtitle1" sx={{ color: "#666", fontFamily: "poppins" }}>
                    Welcome!
                  </Typography>
                </div>
                <StudentAvatar>
                  <img
                    src={WelcomeImage}
                    alt="Welcome"
                    style={{ width: "100px", height: "140px", objectFit: "cover" }}
                  />
                </StudentAvatar>
              </WelcomeContent>
            </WelcomeCard>
          </Grid>

          {/* Attendance Chart */}
          <Grid item xs={12} md={6}>
            <AttendanceCard>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: "bold" }}>
                Attendance Overview
              </Typography>
              <ChartContainer>
                {response ? (
                  <Typography variant="body1" sx={{ textAlign: "center" }}>
                    No Attendance Found
                  </Typography>
                ) : loading ? (
                  <Typography variant="body1" sx={{ textAlign: "center" }}>
                    Loading...
                  </Typography>
                ) : subjectAttendance && subjectAttendance.length > 0 ? (
                  <>
                    <ResponsiveContainer width="100%" height={300}>
                      <PieChart>
                        <Pie
                          data={chartData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={80}
                          paddingAngle={5}
                          dataKey="value"
                          label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                        >
                          {chartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value) => [`${value}%`, "Percentage"]} />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                    <Box sx={{ textAlign: "center", mt: 2 }}>
                      <Typography variant="h6" color="textSecondary">
                        Overall Attendance: {overallAttendancePercentage}%
                      </Typography>
                    </Box>
                  </>
                ) : (
                  <Typography variant="body1" sx={{ textAlign: "center" }}>
                    No Attendance Found
                  </Typography>
                )}
              </ChartContainer>
            </AttendanceCard>
          </Grid>

          {/* Notifications Panel */}
          <Grid item xs={12} md={6}>
            <NotificationCard>
              <NoticeContainer>
                <SeeNotice />
              </NoticeContainer>
            </NotificationCard>
          </Grid>

          {/* Timetable Section */}
          <Grid item xs={12}>
            <TimetableCard>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: "bold", px: 3, pt: 2 }}>
                Weekly Timetable
              </Typography>
              {timetableLoading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                  <CircularProgress />
                </Box>
              ) : (!timetable || timetable.length === 0) ? (
                <Box sx={{ textAlign: 'center', py: 4 }}>
                  <Typography variant="body1" color="textSecondary">
                    No timetable available yet
                  </Typography>
                </Box>
              ) : (
                <TableContainer>
                  <Table sx={{ '& .MuiTableCell-root': { borderColor: '#e0e0e0' } }}>
                    <TableHead>
                      <TableRow sx={{ bgcolor: '#fafafa' }}>
                        <TableCell 
                          sx={{ 
                            fontWeight: 'bold', 
                            fontSize: '1rem',
                            py: 2,
                            borderRight: '2px solid #e0e0e0'
                          }}
                        >
                          Day
                        </TableCell>
                        {periods.map((period, index) => (
                          <TableCell 
                            key={index} 
                            align="center"
                            sx={{ 
                              fontWeight: 'bold', 
                              fontSize: '0.85rem',
                              py: 2,
                              minWidth: 100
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
                              fontSize: '0.95rem',
                              py: 2,
                              borderRight: '2px solid #e0e0e0',
                              bgcolor: dayColors[day],
                              color: 'white'
                            }}
                          >
                            {day}
                          </TableCell>
                          {periods.map((_, colIndex) => {
                            const subject = getCellData(day, colIndex);
                            const isCurrent = isCurrentSlot(day, colIndex);
                            
                            return (
                              <TableCell 
                                key={colIndex} 
                                align="center"
                                sx={{ 
                                  py: 2,
                                  bgcolor: isCurrent ? '#e3f2fd' : 'inherit',
                                  border: isCurrent ? '2px solid #1976d2' : 'inherit'
                                }}
                              >
                                {subject ? (
                                  <Box>
                                    <Chip
                                      label={subject}
                                      size="small"
                                      sx={{
                                        bgcolor: subject === 'Unknown Subject' ? '#ffebee' : '#e8f5e8',
                                        color: subject === 'Unknown Subject' ? '#d32f2f' : '#2e7d2e',
                                        fontWeight: 'medium',
                                        fontSize: '0.75rem'
                                      }}
                                    />
                                    {isCurrent && (
                                      <Typography 
                                        variant="caption" 
                                        sx={{ 
                                          display: 'block', 
                                          mt: 0.5, 
                                          color: '#1976d2',
                                          fontWeight: 'bold',
                                          fontSize: '0.7rem'
                                        }}
                                      >
                                        Now
                                      </Typography>
                                    )}
                                  </Box>
                                ) : (
                                  <Typography 
                                    variant="body2" 
                                    sx={{ 
                                      color: '#bdbdbd',
                                      fontStyle: 'italic',
                                      fontSize: '0.75rem'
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
              )}
            </TimetableCard>
          </Grid>
        </Grid>
      </Container>
    </>
  );
};

const WelcomeCard = styled(Paper)`
  padding: 24px;
  border-radius: 12px;
  margin-bottom: 8px;
`;

const WelcomeContent = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
`;

const StudentAvatar = styled.div`
  display: flex;
  align-items: center;
`;

const AttendanceCard = styled(Paper)`
  padding: 24px;
  height: 100%;
  min-height: 350px;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  display: flex;
  flex-direction: column;
`;

const ChartContainer = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
`;

const NotificationCard = styled(Paper)`
  padding: 24px;
  height: 100%;
  min-height: 350px;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  overflow: hidden;
  display: flex;
  flex-direction: column;
`;

const NoticeContainer = styled.div`
  flex: 1;
  overflow-y: auto;
`;

const TimetableCard = styled(Paper)`
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  overflow: hidden;
`;

export default StudentHomePage;