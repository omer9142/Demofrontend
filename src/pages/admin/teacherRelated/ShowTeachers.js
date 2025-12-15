import React, { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom'
import { getAllTeachers } from '../../../redux/teacherRelated/teacherHandle';
import { Dialog, DialogTitle, List, ListItemButton, ListItemText, TextField, InputAdornment } from '@mui/material';
import {
    Paper, Table, TableBody, TableContainer,
    TableHead, Button, Box, IconButton,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import NavigateBeforeIcon from '@mui/icons-material/NavigateBefore';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import { deleteUser } from '../../../redux/userRelated/userHandle';
import PersonRemoveIcon from '@mui/icons-material/PersonRemove';
import { StyledTableCell, StyledTableRow } from '../../../components/styles';
import { BlueButton, GreenButton } from '../../../components/buttonStyles';
import SpeedDialTemplate from '../../../components/SpeedDialTemplate';
import Popup from '../../../components/Popup';

const ShowTeachers = () => {
    const [page, setPage] = useState(1);
    const rowsPerPage = 15;
    const [searchTerm, setSearchTerm] = useState('');
    const [classPicker, setClassPicker] = useState({ open: false, teacherId: null, classIds: [], classNames: [] });
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const { teachersList, loading, error } = useSelector((state) => state.teacher);
    const { currentUser } = useSelector((state) => state.user);

    useEffect(() => {
        dispatch(getAllTeachers(currentUser._id));
    }, [currentUser._id, dispatch]);

    const [showPopup, setShowPopup] = useState(false);
    const [message, setMessage] = useState("");

    if (loading) {
        return <div>Loading...</div>;
    }
    if (error) {
        console.error(error);
    }

    const openClassPicker = (row) => {
        if (!row.teachSclassID.length) return;
        if (row.teachSclassID.length === 1) {
            navigate(`/Admin/teachers/choosesubject/${row.teachSclassID[0]}/${row.id}`);
        } else {
            setClassPicker({
                open: true,
                teacherId: row.id,
                classIds: row.teachSclassID,
                classNames: row.teachSclassNames,
            });
        }
    };
    const closeClassPicker = () => setClassPicker(s => ({ ...s, open: false }));

    const deleteHandler = (deleteID, address) => {
        if (window.confirm("Are you sure you want to delete this teacher?")) {
            dispatch(deleteUser(deleteID, address))
                .then(() => {
                    dispatch(getAllTeachers(currentUser._id)); // refresh table
                })
                .catch((err) => {
                    console.error(err);
                    setMessage("Failed to delete teacher.");
                    setShowPopup(true);
                });
        }
    };

    const columns = [
        { id: 'name', label: 'Name', minWidth: 170 },
        { id: 'teachSubject', label: 'Subject', minWidth: 100 },
        { id: 'teachSclass', label: 'Class', minWidth: 170 },
    ];

    const rows = teachersList.map((teacher) => {
        const classObjs = teacher.teachSclass || [];
        const subjectObjs = teacher.teachSubject || [];

        return {
            name: teacher.name,
            teachSubject: Array.isArray(subjectObjs)
                ? subjectObjs.map(s => s?.subName).filter(Boolean).join(", ")
                : subjectObjs?.subName || "No subject assigned",
            teachSclass: classObjs.length ? classObjs.map(cls => cls.sclassName).join(", ") : "No class assigned",
            teachSclassID: classObjs.map(cls => cls._id) || [],
            teachSclassNames: classObjs.map(cls => cls.sclassName) || [],
            id: teacher._id,
        };
    });

    // 🔍 Filter rows according to search term
    const filteredRows = rows.filter(row =>
        row.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        row.teachSubject.toLowerCase().includes(searchTerm.toLowerCase()) ||
        row.teachSclass.toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Pagination calculations
    const pageCount = Math.ceil(filteredRows.length / rowsPerPage);
    const paginatedRows = filteredRows.slice(
        (page - 1) * rowsPerPage,
        page * rowsPerPage
    );

    const handlePrevious = () => {
        if (page > 1) {
            setPage(page - 1);
        }
    };

    const handleNext = () => {
        if (page < pageCount) {
            setPage(page + 1);
        }
    };

    const handlePageClick = (pageNum) => {
        setPage(pageNum);
    };

    // Generate page numbers to display
    const getPageNumbers = () => {
        const pages = [];
        const maxPagesToShow = 5;
        
        if (pageCount <= maxPagesToShow) {
            // Show all pages if total pages are less than max
            for (let i = 1; i <= pageCount; i++) {
                pages.push(i);
            }
        } else {
            // Show pages with ellipsis
            if (page <= 3) {
                // Show first 3 pages, then ellipsis, then last page
                pages.push(1, 2, 3, 4, '...', pageCount);
            } else if (page >= pageCount - 2) {
                // Show first page, ellipsis, then last 4 pages
                pages.push(1, '...', pageCount - 3, pageCount - 2, pageCount - 1, pageCount);
            } else {
                // Show first, ellipsis, current-1, current, current+1, ellipsis, last
                pages.push(1, '...', page - 1, page, page + 1, '...', pageCount);
            }
        }
        
        return pages;
    };

    const actions = [
        {
            icon: <PersonRemoveIcon color="error" />,
            name: 'Delete All Teachers',
            action: () => deleteHandler(currentUser._id, "Teachers")
        },
        {
            name: 'Add Teacher',
            action: () => navigate("/Admin/teachers/chooseclass", { state: { situation: "Teacher" } })
        }
    ];

    return (
        <Paper sx={{ width: '100%', overflow: 'hidden', p:2 }}>
            {/* 🔍 Search Filter */}
            <Box sx={{ mb:2, display:'flex', justifyContent:'flex-start' }}>
                <TextField
                    size="large"
                    variant="outlined"
                    placeholder="Search by name, subject or class..."
                    value={searchTerm}
                    onChange={(e) => {
                        setSearchTerm(e.target.value);
                        setPage(1);
                    }}
                    InputProps={{
                        startAdornment: (
                            <InputAdornment position="start">
                                <SearchIcon />
                            </InputAdornment>
                        ),
                    }}
                     sx={{ width: '350px' }}
                />
            </Box>

            <TableContainer>
                <Table stickyHeader aria-label="sticky table">
                    <TableHead>
                        <StyledTableRow>
                            {columns.map((column) => (
                                <StyledTableCell
                                    key={column.id}
                                    align={column.align}
                                    style={{ minWidth: column.minWidth }}
                                >
                                    {column.label}
                                </StyledTableCell>
                            ))}
                            <StyledTableCell align="center">Actions</StyledTableCell>
                        </StyledTableRow>
                    </TableHead>
                    <TableBody>
                        {paginatedRows.map((row) => (
                            <StyledTableRow hover role="checkbox" tabIndex={-1} key={row.id}>
                                {columns.map((column) => {
                                    const value = row[column.id];
                                    if (column.id === 'teachSubject') {
                                        return (
                                            <StyledTableCell key={column.id} align={column.align}>
                                                {value && value !== "No subject assigned" ? (
                                                    value
                                                ) : (
                                                    <Button variant="contained"
                                                        onClick={() => openClassPicker(row)}>
                                                        Add Subject
                                                    </Button>
                                                )}
                                            </StyledTableCell>
                                        );
                                    }
                                    return (
                                        <StyledTableCell key={column.id} align={column.align}>
                                            {value}
                                        </StyledTableCell>
                                    );
                                })}
                                <StyledTableCell align="center">
                                    <IconButton onClick={() => deleteHandler(row.id, "Teacher")}>
                                        <PersonRemoveIcon color="error" />
                                    </IconButton>
                                    <BlueButton variant="contained"
                                        onClick={() => navigate("/Admin/teachers/teacher/" + row.id)}>
                                        View
                                    </BlueButton>
                                    <GreenButton variant="contained"
                                        onClick={() =>
                                            navigate("/Admin/teachers/chooseclass", {
                                                state: { situation: "Teacher", teacherId: row.id }
                                            })
                                        }>
                                        Assign Class
                                    </GreenButton>
                                </StyledTableCell>
                            </StyledTableRow>
                        ))}
                    </TableBody>
                </Table>
            </TableContainer>

            {/* Page Navigation */}
            <Box sx={{ 
                display: 'flex', 
                justifyContent: 'center', 
                alignItems: 'center', 
                mt: 3,
                mb: 2,
                gap: 1
            }}>
                {/* Previous Button */}
                <IconButton
                    onClick={handlePrevious}
                    disabled={page === 1}
                    sx={{ 
                        border: '1px solid #ddd',
                        borderRadius: 1,
                        '&:disabled': {
                            opacity: 0.3
                        }
                    }}
                >
                    <NavigateBeforeIcon />
                </IconButton>

                {/* Page Numbers */}
                {getPageNumbers().map((pageNum, index) => (
                    pageNum === '...' ? (
                        <Box 
                            key={`ellipsis-${index}`}
                            sx={{ 
                                px: 2,
                                py: 1,
                                color: '#000',
                                fontWeight: 600,
                                fontSize: '16px'
                            }}
                        >
                            ...
                        </Box>
                    ) : (
                        <Button
                            key={pageNum}
                            onClick={() => handlePageClick(pageNum)}
                            variant={page === pageNum ? 'contained' : 'outlined'}
                            sx={{ 
                                minWidth: '45px',
                                height: '45px',
                                color: page === pageNum ? '#fff' : '#000',
                                backgroundColor: page === pageNum ? '#1976d2' : 'transparent',
                                borderColor: '#ddd',
                                fontWeight: 700,
                                fontSize: '16px',
                                '&:hover': {
                                    backgroundColor: page === pageNum ? '#1565c0' : '#f5f5f5',
                                    borderColor: page === pageNum ? '#1976d2' : '#999',
                                }
                            }}
                        >
                            {pageNum}
                        </Button>
                    )
                ))}

                {/* Next Button */}
                <IconButton
                    onClick={handleNext}
                    disabled={page >= pageCount}
                    sx={{ 
                        border: '1px solid #ddd',
                        borderRadius: 1,
                        '&:disabled': {
                            opacity: 0.3
                        }
                    }}
                >
                    <NavigateNextIcon />
                </IconButton>
            </Box>

            <SpeedDialTemplate actions={actions} />
            <Popup message={message} setShowPopup={setShowPopup} showPopup={showPopup} />

            {/* Dialog for multiple class selection */}
            <Dialog open={classPicker.open} onClose={closeClassPicker}>
                <DialogTitle>Select a class</DialogTitle>
                <List>
                    {classPicker.classIds.map((cid, idx) => (
                        <ListItemButton
                            key={cid}
                            onClick={() => {
                                closeClassPicker();
                                navigate(`/Admin/teachers/choosesubject/${cid}/${classPicker.teacherId}`);
                            }}
                        >
                            <ListItemText primary={classPicker.classNames[idx]} />
                        </ListItemButton>
                    ))}
                </List>
            </Dialog>
        </Paper>
    );
};

export default ShowTeachers;