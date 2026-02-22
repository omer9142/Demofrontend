import React, { useEffect, useMemo, useState } from 'react';
import { Container, Grid, Paper, Box, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Chip, useMediaQuery, useTheme } from '@mui/material';
import SeeNotice from '../../components/SeeNotice';
import CountUp from 'react-countup';
import styled, { keyframes } from 'styled-components';
import Students from "../../assets/img1.png";
import SubjectsIcon from "../../assets/subjects.svg";
import ClassesIcon from "../../assets/classroomIcon.png";
import { getClassStudents, getClassDetails } from '../../redux/sclassRelated/sclassHandle';
import { useDispatch, useSelector } from 'react-redux';
import WelcomeImage from "../../assets/student-welcome.png";
import { getTeacherTimetable } from '../../redux/timetableRelated/timetableHandle';
import { Person, Schedule } from '@mui/icons-material';
import ScrollToTop from '../../components/ScrollToTop';

const TeacherHomePage = () => {
  const dispatch = useDispatch();
  const { currentUser } = useSelector((state) => state.user);
  const { sclassStudents } = useSelector((state) => state.sclass);
  const { timetable, loading } = useSelector((state) => state.timetable);
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const isTablet = useMediaQuery(theme.breakpoints.between('sm', 'md'));

  // ── Demo Popup ────────────────────────────────────────────────────────────
  const [showDemoPopup, setShowDemoPopup] = useState(false);

  useEffect(() => {
    const POPUP_KEY = 'demoPopupShown_v2';
    const alreadyShown = sessionStorage.getItem(POPUP_KEY);
    if (!alreadyShown) {
      setShowDemoPopup(true);
      sessionStorage.setItem(POPUP_KEY, 'true');
    }
  }, []);
  // ─────────────────────────────────────────────────────────────────────────

  // Teacher classes
  const teacherClasses = useMemo(() => {
    if (!currentUser) return [];
    const raw = currentUser.teachSclass;
    if (!raw) return [];
    return Array.isArray(raw) ? raw : [raw];
  }, [currentUser]);

  const classIDs = useMemo(
    () => teacherClasses.map(c => (typeof c === 'string' ? c : (c._id || c))).filter(Boolean),
    [teacherClasses]
  );

  const [selectedClassId, setSelectedClassId] = useState(classIDs[0] || null);

  useEffect(() => {
    if (!selectedClassId && classIDs.length > 0) setSelectedClassId(classIDs[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classIDs.join(',')]);

  useEffect(() => {
    if (selectedClassId) {
      dispatch(getClassStudents(selectedClassId));
      dispatch(getClassDetails(selectedClassId));
    }
  }, [dispatch, selectedClassId]);

  useEffect(() => {
    if (currentUser?._id) {
      dispatch(getTeacherTimetable(currentUser._id));
    }
  }, [dispatch, currentUser]);

  const numberOfStudents = Array.isArray(sclassStudents) ? sclassStudents.length : 0;
  const numberOfSubjects = Array.isArray(currentUser?.teachSubject) ? currentUser.teachSubject.length : 0;
  const numberOfClasses = Array.isArray(currentUser?.teachSclass) ? currentUser.teachSclass.length : 0;

  const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
  const periods = ["P1", "P2", "P3", "P4", "P5", "P6", "P7", "P8"];
  const fullPeriods = ["Period 1", "Period 2", "Period 3", "Period 4", "Period 5", "Period 6", "Period 7", "Period 8"];

  const createTimetableGrid = () => {
    const grid = {};
    days.forEach(day => {
      grid[day] = {};
      periods.forEach((_, index) => { grid[day][index + 1] = { free: true }; });
    });
    timetable?.forEach(slot => {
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

  const getCurrentDay = () => {
    const today = new Date();
    const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    return dayNames[today.getDay()];
  };

  const getCurrentPeriod = () => {
    const now = new Date();
    const hour = now.getHours();
    if (hour >= 8 && hour < 9)   return 1;
    if (hour >= 9 && hour < 10)  return 2;
    if (hour >= 10 && hour < 11) return 3;
    if (hour >= 11 && hour < 12) return 4;
    if (hour >= 13 && hour < 14) return 5;
    if (hour >= 14 && hour < 15) return 6;
    if (hour >= 15 && hour < 16) return 7;
    if (hour >= 16 && hour < 17) return 8;
    return null;
  };

  const isCurrentSlot = (day, periodIndex) => {
    return day === getCurrentDay() && (periodIndex + 1) === getCurrentPeriod();
  };

  const TimetableTable = () => {
    if (loading) {
      return (
        <Box display="flex" justifyContent="center" alignItems="center" py={6}>
          <Typography variant="h6" color="textSecondary">Loading timetable...</Typography>
        </Box>
      );
    }

    if (!timetable || timetable.length === 0) {
      return (
        <Box display="flex" flexDirection="column" justifyContent="center" alignItems="center" py={6}>
          <Schedule sx={{ fontSize: 60, color: '#bdbdbd', mb: 2 }} />
          <Typography variant="h6" color="textSecondary" gutterBottom>No Timetable Assigned</Typography>
          <Typography variant="body2" color="textSecondary">Your teaching schedule will appear here once assigned.</Typography>
        </Box>
      );
    }

    return (
      <TableContainer sx={{ borderRadius: 2, boxShadow: '0 4px 20px rgba(0,0,0,0.1)', maxHeight: isTablet ? 500 : 'none' }}>
        <Table sx={{ '& .MuiTableCell-root': { borderColor: '#e0e0e0', py: { xs: 1, sm: 1.5, md: 2 } } }} size={isTablet ? "small" : "medium"}>
          <TableHead>
            <TableRow sx={{ bgcolor: '#fafafa' }}>
              <TableCell sx={{ fontWeight: 'bold', fontSize: { xs: '0.8rem', sm: '0.9rem', md: '1rem' }, py: 2, borderRight: '2px solid #e0e0e0', minWidth: { xs: 80, sm: 100, md: 120 } }}>
                <Box display="flex" alignItems="center" gap={0.5}>
                  <Person sx={{ fontSize: { xs: 16, sm: 20 }, color: '#666' }} />
                  <Typography variant="inherit">Day / Period</Typography>
                </Box>
              </TableCell>
              {periods.map((period, index) => (
                <TableCell key={index} align="center" sx={{ fontWeight: 'bold', fontSize: { xs: '0.7rem', sm: '0.8rem', md: '0.9rem' }, py: 2, minWidth: { xs: 60, sm: 80, md: 100 } }}>
                  {isTablet ? period : fullPeriods[index]}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {days.map((day, dayIndex) => (
              <TableRow key={dayIndex} sx={{ '&:hover': { bgcolor: '#f8f9fa' } }}>
                <TableCell sx={{ fontWeight: 'bold', fontSize: { xs: '0.8rem', sm: '0.9rem', md: '0.95rem' }, py: 2, borderRight: '2px solid #e0e0e0', bgcolor: '#f5f5f5' }}>
                  {day}
                </TableCell>
                {periods.map((period, periodIndex) => {
                  const periodNumber = periodIndex + 1;
                  const slot = timetableGrid[day] && timetableGrid[day][periodNumber];
                  const isCurrent = isCurrentSlot(day, periodIndex);
                  return (
                    <TableCell key={periodIndex} align="center" sx={{ py: 2, position: 'relative', bgcolor: isCurrent ? '#e3f2fd' : 'inherit', border: isCurrent ? '2px solid #1976d2' : 'inherit' }}>
                      {slot && !slot.free ? (
                        <Box>
                          <Chip
                            label={slot.subject}
                            size={isTablet ? "small" : "medium"}
                            sx={{
                              bgcolor: '#e8f5e8', color: '#2e7d32', fontWeight: 'medium', mb: 0.5,
                              fontSize: { xs: '0.7rem', sm: '0.8rem' }, maxWidth: '100%',
                              '& .MuiChip-label': { overflow: 'hidden', textOverflow: 'ellipsis' }
                            }}
                          />
                          <Typography variant="caption" display="block" color="textSecondary" sx={{ fontSize: { xs: '0.6rem', sm: '0.7rem' } }}>
                            {slot.className}
                          </Typography>
                          {isCurrent && (
                            <Typography variant="caption" sx={{ display: 'block', mt: 0.5, color: '#1976d2', fontWeight: 'bold', fontSize: { xs: '0.6rem', sm: '0.7rem' } }}>
                              Current
                            </Typography>
                          )}
                        </Box>
                      ) : (
                        <Typography variant="body2" sx={{ color: '#bdbdbd', fontStyle: 'italic', fontSize: { xs: '0.7rem', sm: '0.8rem' } }}>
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
    );
  };

  return (
    <>
      <ScrollToTop />

      {/* ── Demo Notice Banner ── */}
      <DemoBanner>
        🚧 <strong>Demo Version</strong> — This is a test environment, not the production website. For testing purposes only.
      </DemoBanner>

      {/* ── Demo Popup ── */}
      {showDemoPopup && (
        <DemoPopupOverlay>
          <DemoPopupBox>
            <CloseButton onClick={() => setShowDemoPopup(false)} aria-label="Close">✕</CloseButton>
            <PopupAccentBar />
            <IconBadge><span>🧪</span></IconBadge>
            <PopupTag>DEMO ENVIRONMENT</PopupTag>
            <DemoPopupTitle>This is a Test Portal</DemoPopupTitle>
            <Divider />
            <DemoPopupText>
              You are currently accessing the <Highlight>demo version</Highlight> of
              this School Management System. This environment is strictly for
              <Highlight> testing purposes</Highlight> and is{' '}
              <Highlight>not the live production website</Highlight>.
            </DemoPopupText>
            <WarningBox>
              ⚠️ &nbsp;Any data entered here may be reset or deleted at any time.
            </WarningBox>
            <DismissButton onClick={() => setShowDemoPopup(false)}>
              I Understand, Continue
            </DismissButton>
          </DemoPopupBox>
        </DemoPopupOverlay>
      )}

      <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
        <Grid container spacing={3}>

          {/* Welcome Card */}
          <Grid item xs={12}>
            <WelcomeCard>
              <WelcomeContent>
                <div>
                  <Typography variant="h4" sx={{ fontWeight: "bold", mb: 1, mt: -1, color: "black" }}>
                    Hey {currentUser?.name || "Teacher"}
                  </Typography>
                  <Typography variant="subtitle1" sx={{ color: "#666", fontFamily: "poppins" }}>
                    Welcome!
                  </Typography>
                </div>
                <TeacherAvatar>
                  <img src={WelcomeImage} alt="Welcome" style={{ width: "100px", height: "140px", objectFit: "cover" }} />
                </TeacherAvatar>
              </WelcomeContent>
            </WelcomeCard>
          </Grid>

          {/* Stats Cards */}
          <Grid item xs={12} md={4}>
            <StyledPaper>
              <CardIcon src={Students} alt="Students" />
              <Title>Class Students</Title>
              <Data start={0} end={numberOfStudents} duration={0.1} />
            </StyledPaper>
          </Grid>
          <Grid item xs={12} md={4}>
            <StyledPaper>
              <CardIcon src={SubjectsIcon} alt="Subjects" />
              <Title>Total Subjects</Title>
              <Data start={0} end={numberOfSubjects} duration={0.1} />
            </StyledPaper>
          </Grid>
          <Grid item xs={12} md={4}>
            <StyledPaper>
              <CardIcon src={ClassesIcon} alt="Classes" />
              <Title>Total Classes</Title>
              <Data start={0} end={numberOfClasses} duration={0.1} />
            </StyledPaper>
          </Grid>

          {/* Timetable Section */}
          <Grid item xs={12}>
            <Paper sx={{ p: 3, display: 'flex', flexDirection: 'column', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)', background: 'linear-gradient(135deg, #f5f7fa 0%, #ffffffff 100%)' }}>
              <Box display="flex" alignItems="center" gap={2} mb={3}>
                <Schedule sx={{ fontSize: 32, color: 'black' }} />
                <Typography variant="h5" sx={{ fontWeight: 'bold', color: 'black' }}>Weekly Teaching Schedule</Typography>
              </Box>
              <TimetableTable />
            </Paper>
          </Grid>

          {/* Notices Section */}
          <Grid item xs={12}>
            <Paper sx={{ p: 2, display: 'flex', flexDirection: 'column', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)' }}>
              <SeeNotice classId={selectedClassId} />
            </Paper>
          </Grid>

        </Grid>
      </Container>
    </>
  );
};

// ── Existing Styled Components ───────────────────────────────────────────────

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

const TeacherAvatar = styled.div`
  display: flex;
  align-items: center;
`;

const StyledPaper = styled(Paper)`
  padding: 24px;
  height: 200px;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: center;
  text-align: center;
`;

const CardIcon = styled.img`
  width: 50px;
  height: 50px;
  object-fit: contain;
`;

const Title = styled.p`
  font-size: 1.25rem;
  margin: 8px 0;
`;

const Data = styled(CountUp)`
  font-size: calc(1.3rem + .6vw);
  color: green;
`;

// ── Demo Banner ──────────────────────────────────────────────────────────────

const DemoBanner = styled.div`
  width: 100%;
  background-color: #fff9c4;
  color: #5d4037;
  text-align: center;
  padding: 10px 16px;
  font-size: 0.95rem;
  border-bottom: 1px solid #f9e54b;
  box-sizing: border-box;

  strong { font-weight: 700; }

  @media (max-width: 480px) {
    font-size: 0.82rem;
    padding: 8px 12px;
  }
`;

// ── Demo Popup Animations ────────────────────────────────────────────────────

const fadeIn = keyframes`
  from { opacity: 0; }
  to   { opacity: 1; }
`;

const slideUp = keyframes`
  from { transform: translateY(40px) scale(0.96); opacity: 0; }
  to   { transform: translateY(0) scale(1); opacity: 1; }
`;

// ── Demo Popup Styled Components ─────────────────────────────────────────────

const DemoPopupOverlay = styled.div`
  position: fixed;
  inset: 0;
  background: rgba(10, 20, 40, 0.65);
  backdrop-filter: blur(3px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
  animation: ${fadeIn} 0.2s ease;
`;

const DemoPopupBox = styled.div`
  position: relative;
  background: #ffffff;
  border-radius: 20px;
  padding: 0 0 32px 0;
  max-width: 460px;
  width: 92%;
  text-align: center;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.25), 0 4px 16px rgba(0, 82, 204, 0.12);
  overflow: hidden;
  animation: ${slideUp} 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);

  @media (max-width: 480px) {
    width: 95%;
    border-radius: 16px;
  }
`;

const PopupAccentBar = styled.div`
  width: 100%;
  height: 6px;
  background: linear-gradient(90deg, #0052cc, #1976d2, #42a5f5);
`;

const CloseButton = styled.button`
  position: absolute;
  top: 14px;
  right: 16px;
  background: #f0f4ff;
  border: none;
  border-radius: 50%;
  width: 32px;
  height: 32px;
  font-size: 0.85rem;
  color: #444;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.18s, color 0.18s;
  z-index: 10;

  &:hover {
    background: #0052cc;
    color: #ffffff;
  }
`;

const IconBadge = styled.div`
  width: 72px;
  height: 72px;
  border-radius: 50%;
  background: linear-gradient(135deg, #e8f0fe, #c2d4f8);
  border: 3px solid #c7d9ff;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 28px auto 16px;
  font-size: 2rem;
`;

const PopupTag = styled.span`
  display: inline-block;
  background: #e8f0fe;
  color: #0052cc;
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 1.5px;
  padding: 4px 12px;
  border-radius: 20px;
  margin-bottom: 14px;
`;

const DemoPopupTitle = styled.h2`
  margin: 0 0 16px;
  font-size: 1.45rem;
  color: #0a1929;
  font-weight: 800;
  letter-spacing: -0.3px;
  padding: 0 32px;
`;

const Divider = styled.hr`
  border: none;
  border-top: 1px solid #e8edf5;
  margin: 0 32px 20px;
`;

const DemoPopupText = styled.p`
  color: #4a5568;
  font-size: 0.95rem;
  line-height: 1.7;
  margin: 0 0 20px;
  padding: 0 32px;

  @media (max-width: 480px) {
    padding: 0 20px;
    font-size: 0.9rem;
  }
`;

const Highlight = styled.strong`
  color: #0052cc;
  font-weight: 600;
`;

const WarningBox = styled.div`
  background: #fffbea;
  border: 1px solid #f6d860;
  border-left: 4px solid #f0c000;
  border-radius: 8px;
  color: #7a5c00;
  font-size: 0.85rem;
  padding: 10px 16px;
  margin: 0 32px 24px;
  text-align: left;

  @media (max-width: 480px) {
    margin: 0 20px 20px;
  }
`;

const DismissButton = styled.button`
  background: linear-gradient(135deg, #0052cc, #1976d2);
  color: #ffffff;
  border: none;
  border-radius: 10px;
  padding: 12px 32px;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
  letter-spacing: 0.3px;
  transition: opacity 0.18s, transform 0.15s;

  &:hover {
    opacity: 0.9;
    transform: translateY(-1px);
  }

  &:active {
    transform: translateY(0);
  }
`;

export default TeacherHomePage;