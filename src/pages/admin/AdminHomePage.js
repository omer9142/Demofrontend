import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Container, Grid, Paper, Table, TableBody, TableContainer, TableHead } from '@mui/material';
import Students from "../../assets/img1.png";
import Classes from "../../assets/img2.png";
import Teachers from "../../assets/img3.png";
import styled, { keyframes } from 'styled-components';
import CountUp from 'react-countup';
import { getAllSclasses } from '../../redux/sclassRelated/sclassHandle';
import { getAllStudents } from '../../redux/studentRelated/studentHandle';
import { getAllTeachers } from '../../redux/teacherRelated/teacherHandle';
import { getAllNotices } from '../../redux/noticeRelated/noticeHandle';
import { StyledTableCell, StyledTableRow } from '../../components/styles';
import { GreenButton } from '../../components/buttonStyles';
import Box from '@mui/material/Box';

const AdminHomePage = () => {
    const navigate = useNavigate();
    const dispatch = useDispatch();

    const { studentsList } = useSelector((state) => state.student);
    const { sclassesList } = useSelector((state) => state.sclass);
    const { teachersList } = useSelector((state) => state.teacher);
    const { currentUser } = useSelector(state => state.user);
    const { noticesList, loading, error, response } = useSelector((state) => state.notice);

    const adminID = currentUser._id;

    // ── Demo Popup ──────────────────────────────────────────────────────────
    const [showDemoPopup, setShowDemoPopup] = useState(false);

    useEffect(() => {
        const alreadyShown = sessionStorage.getItem('demoPopupShown');
        if (!alreadyShown) {
            setShowDemoPopup(true);
            sessionStorage.setItem('demoPopupShown', 'true');
        }
    }, []);
    // ────────────────────────────────────────────────────────────────────────

    useEffect(() => {
        dispatch(getAllStudents(adminID));
        dispatch(getAllSclasses(adminID, "Sclass"));
        dispatch(getAllTeachers(adminID));
        dispatch(getAllNotices(adminID, "Notice"));
    }, [adminID, dispatch]);

    if (error) {
        console.log(error);
    }

    const numberOfStudents = studentsList && studentsList.length;
    const numberOfClasses = sclassesList && sclassesList.length;
    const numberOfTeachers = teachersList && teachersList.length;

    const noticeColumns = [
        { id: 'title', label: 'Title', minWidth: 80 },
        { id: 'details', label: 'Details', minWidth: 120 },
        { id: 'date', label: 'Date', minWidth: 80 },
    ];

    const noticeRows = noticesList && noticesList.length > 0 && noticesList.map((notice) => {
        const date = new Date(notice.date);
        const dateString = date.toString() !== "Invalid Date" ? date.toISOString().substring(0, 10) : "Invalid Date";
        return {
            title: notice.title,
            details: notice.details,
            date: dateString,
            id: notice._id,
        };
    });

    return (
        <>
            {/* ── Demo Notice Banner ── */}
            <DemoBanner>
                🚧 <strong>Demo Version</strong> — This is a test environment, not the production website. For testing purposes only.
            </DemoBanner>

            {/* ── Demo Popup ── */}
            {showDemoPopup && (
                <DemoPopupOverlay>
                    <DemoPopupBox>
                        {/* Close Button */}
                        <CloseButton onClick={() => setShowDemoPopup(false)} aria-label="Close">
                            ✕
                        </CloseButton>

                        {/* Top accent bar */}
                        <PopupAccentBar />

                        {/* Icon Badge */}
                        <IconBadge>
                            <span>🧪</span>
                        </IconBadge>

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
                    <Grid item xs={12} md={3} lg={3}>
                        <StyledPaper>
                            <img src={Students} alt="Students" />
                            <Title>Total Students</Title>
                            <Data start={0} end={numberOfStudents} duration={0.2} />
                        </StyledPaper>
                    </Grid>
                    <Grid item xs={12} md={3} lg={3}>
                        <StyledPaper>
                            <img src={Classes} alt="Classes" />
                            <Title>Total Classes</Title>
                            <Data start={0} end={numberOfClasses} duration={0.2} />
                        </StyledPaper>
                    </Grid>
                    <Grid item xs={12} md={3} lg={3}>
                        <StyledPaper>
                            <img src={Teachers} alt="Teachers" />
                            <Title>Total Teachers</Title>
                            <Data start={0} end={numberOfTeachers} duration={0.2} />
                        </StyledPaper>
                    </Grid>

                    <Grid item xs={12} md={12} lg={12}>
                        {loading ? (
                            <div>Loading...</div>
                        ) : (
                            <>
                                {response ? (
                                    <Box sx={{ display: 'flex', justifyContent: 'flex-end', marginTop: '16px' }}>
                                        <GreenButton
                                            variant="contained"
                                            onClick={() => navigate("/Admin/addnotice")}
                                        >
                                            Add Notice
                                        </GreenButton>
                                    </Box>
                                ) : (
                                    <Paper sx={{ width: '100%', overflow: 'hidden' }}>
                                        {Array.isArray(noticesList) && noticesList.length > 0 && (
                                            <TableContainer sx={{ maxHeight: 440, overflowX: 'auto' }}>
                                                <Table stickyHeader aria-label="sticky table" sx={{ minWidth: { xs: 'auto', sm: 650 } }}>
                                                    <TableHead>
                                                        <StyledTableRow>
                                                            {noticeColumns.map((column) => (
                                                                <StyledTableCell
                                                                    key={column.id}
                                                                    align={column.align}
                                                                    sx={{
                                                                        minWidth: { xs: column.id === 'details' ? 120 : 80, sm: column.minWidth },
                                                                        maxWidth: { xs: column.id === 'details' ? 150 : 90, sm: 'none' },
                                                                        padding: { xs: '8px 4px', sm: '16px' },
                                                                    }}
                                                                >
                                                                    {column.label}
                                                                </StyledTableCell>
                                                            ))}
                                                        </StyledTableRow>
                                                    </TableHead>

                                                    <TableBody>
                                                        {noticeRows.map((row) => (
                                                            <StyledTableRow hover role="checkbox" tabIndex={-1} key={row.id}>
                                                                {noticeColumns.map((column) => {
                                                                    const value = row[column.id];
                                                                    return (
                                                                        <StyledTableCell
                                                                            key={column.id}
                                                                            align={column.align}
                                                                            sx={{
                                                                                whiteSpace: 'normal',
                                                                                wordWrap: 'break-word',
                                                                                overflow: 'hidden',
                                                                                fontSize: { xs: '0.75rem', sm: '0.875rem' },
                                                                                padding: { xs: '8px 4px', sm: '16px' },
                                                                                minWidth: { xs: column.id === 'details' ? 120 : 80, sm: column.minWidth },
                                                                                maxWidth: { xs: column.id === 'details' ? 150 : 90, sm: 'none' },
                                                                            }}
                                                                        >
                                                                            {column.format && typeof value === 'number'
                                                                                ? column.format(value)
                                                                                : value}
                                                                        </StyledTableCell>
                                                                    );
                                                                })}
                                                            </StyledTableRow>
                                                        ))}
                                                    </TableBody>
                                                </Table>
                                            </TableContainer>
                                        )}
                                    </Paper>
                                )}
                            </>
                        )}
                    </Grid>
                </Grid>
            </Container>
        </>
    );
};

// ── Existing Styled Components ───────────────────────────────────────────────

const StyledPaper = styled(Paper)`
  padding: 16px;
  display: flex;
  flex-direction: column;
  height: 200px;
  justify-content: space-between;
  align-items: center;
  text-align: center;
`;

const Title = styled.p`
  font-size: 1rem;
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
  to   { transform: translateY(0)     scale(1);    opacity: 1; }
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
  box-shadow:
    0 20px 60px rgba(0, 0, 0, 0.25),
    0 4px 16px rgba(0, 82, 204, 0.12);
  overflow: hidden;
  animation: ${slideUp} 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);

  @media (max-width: 480px) {
    width: 95%;
    border-radius: 16px;
  }
`;

/* Blue top accent bar */
const PopupAccentBar = styled.div`
  width: 100%;
  height: 6px;
  background: linear-gradient(90deg, #0052cc, #1976d2, #42a5f5);
`;

/* X close button top-right */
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

/* Circular emoji badge */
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

/* Small blue tag */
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

/* Highlighted inline text */
const Highlight = styled.strong`
  color: #0052cc;
  font-weight: 600;
`;

/* Yellow warning box */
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

/* Blue CTA dismiss button */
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

export default AdminHomePage;