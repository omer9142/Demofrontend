import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Container, Grid, Paper, IconButton, Table, TableBody, TableContainer, TableHead } from '@mui/material';
import NoteAddIcon from '@mui/icons-material/NoteAdd';
import DeleteIcon from '@mui/icons-material/Delete';
import Students from "../../assets/img1.png";
import Classes from "../../assets/img2.png";
import Teachers from "../../assets/img3.png";
import styled from 'styled-components';
import CountUp from 'react-countup';
import { getAllSclasses } from '../../redux/sclassRelated/sclassHandle';
import { getAllStudents } from '../../redux/studentRelated/studentHandle';
import { getAllTeachers } from '../../redux/teacherRelated/teacherHandle';
import { getAllNotices, deleteNotice } from '../../redux/noticeRelated/noticeHandle';
import { StyledTableCell, StyledTableRow } from '../../components/styles';
import SpeedDialTemplate from '../../components/SpeedDialTemplate';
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

    const deleteHandler = (deleteID, deleteAddress) => {
        if (window.confirm("Are you sure you want to delete this notice?")) {
            dispatch(deleteNotice(deleteID, deleteAddress))
                .then(() => {
                    dispatch(getAllNotices(adminID, "Notice"));
                })
                .catch(err => {
                    console.error("Failed to delete notice:", err);
                });
        }
    };

    const noticeColumns = [
        { id: 'title', label: 'Title', minWidth: 170 },
        { id: 'details', label: 'Details', minWidth: 100 },
        { id: 'date', label: 'Date', minWidth: 170 },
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

    const actions = [
        {
            icon: <NoteAddIcon color="primary" />, 
            name: 'Add New Notice',
            action: () => navigate("/Admin/addnotice")
        },
        {
            icon: <DeleteIcon color="error" />, 
            name: 'Delete All Notices',
            action: () => deleteHandler(adminID, "Notices")
        }
    ];

    return (
        <>
            <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
                <Grid container spacing={3}>
                    <Grid item xs={12} md={3} lg={3}>
                        <StyledPaper>
                            <img src={Students} alt="Students" />
                            <Title>
                                Total Students
                            </Title>
                            <Data start={0} end={numberOfStudents} duration={0.2} />
                        </StyledPaper>
                    </Grid>
                    <Grid item xs={12} md={3} lg={3}>
                        <StyledPaper>
                            <img src={Classes} alt="Classes" />
                            <Title>
                                Total Classes
                            </Title>
                            <Data start={0} end={numberOfClasses} duration={0.2} />
                        </StyledPaper>
                    </Grid>
                    <Grid item xs={12} md={3} lg={3}>
                        <StyledPaper>
                            <img src={Teachers} alt="Teachers" />
                            <Title>
                                Total Teachers
                            </Title>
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
                                            <TableContainer>
                                                <Table stickyHeader aria-label="sticky table">
                                                    <TableHead>
                                                        <StyledTableRow>
                                                            {noticeColumns.map((column) => (
                                                                <StyledTableCell
                                                                    key={column.id}
                                                                    align={column.align}
                                                                    style={{ minWidth: column.minWidth }}
                                                                >
                                                                    {column.label}
                                                                </StyledTableCell>
                                                            ))}
                                                            <StyledTableCell 
                                                                align="center"
                                                                style={{ minWidth: '100px' }}
                                                            >
                                                                Actions
                                                            </StyledTableCell>
                                                        </StyledTableRow>
                                                    </TableHead>

                                                    <TableBody>
                                                        {noticeRows.map((row) => (
                                                            <StyledTableRow hover role="checkbox" tabIndex={-1} key={row.id}>
                                                                {noticeColumns.map((column) => {
                                                                    const value = row[column.id];
                                                                    return (
                                                                        <StyledTableCell key={column.id} align={column.align}>
                                                                            {column.format && typeof value === 'number'
                                                                                ? column.format(value)
                                                                                : value}
                                                                        </StyledTableCell>
                                                                    );
                                                                })}
                                                                <StyledTableCell align="center">
                                                                    <IconButton onClick={() => deleteHandler(row.id, "Notice")}>
                                                                        <DeleteIcon color="error" />
                                                                    </IconButton>
                                                                </StyledTableCell>
                                                            </StyledTableRow>
                                                        ))}
                                                    </TableBody>
                                                </Table>
                                            </TableContainer>
                                        )}
                                        <SpeedDialTemplate actions={actions} />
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
  font-size: 1.25rem;
`;

const Data = styled(CountUp)`
  font-size: calc(1.3rem + .6vw);
  color: green;
`;

export default AdminHomePage;