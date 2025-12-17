import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from "react-router-dom";
import { getAllStudents, removeStuff } from '../../../redux/studentRelated/studentHandle';

import {
    Paper, Box, IconButton, TextField, Typography, Table, TableBody, TableContainer, TableHead,
    FormControl, InputLabel, Select, MenuItem, Chip
} from '@mui/material';
import PersonRemoveIcon from '@mui/icons-material/PersonRemove';
import { BlueButton, GreenButton } from '../../../components/buttonStyles';
import { StyledTableCell, StyledTableRow } from '../../../components/styles';
import PersonAddAlt1Icon from '@mui/icons-material/PersonAddAlt1';
import SpeedDialTemplate from '../../../components/SpeedDialTemplate';
import SearchIcon from '@mui/icons-material/Search';
import ClearIcon from '@mui/icons-material/Clear';
import SortIcon from '@mui/icons-material/Sort';

import * as React from 'react';
import Popup from '../../../components/Popup';

// Add the student ID formatting function
const getDisplayStudentId = (student) => {
  const explicit =
    student?.studentId ||
    student?.studentID ||
    student?.student_id ||
    student?.registrationId ||
    student?.admissionId ||
    student?.sid;
  if (explicit) return explicit;

  // fallback to short form from Mongo _id
  const id = student?._id;
  if (!id) return 'N/A';
  const lastSix = String(id).slice(-6);
  return `STU-${lastSix}`;
};

// Helper function to extract numeric part from class name for sorting
const extractClassNumber = (className) => {
  if (!className) return Infinity; // Put non-numeric classes at the end
  const match = className.match(/\d+/);
  return match ? parseInt(match[0], 10) : Infinity;
};

const ShowStudents = () => {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const { studentsList, loading, error, response } = useSelector((state) => state.student);
    const { currentUser } = useSelector(state => state.user);

    const [searchTerm, setSearchTerm] = useState("");
    const [selectedClass, setSelectedClass] = useState("All Classes");
    const [classes, setClasses] = useState(["All Classes"]);

    useEffect(() => {
        dispatch(getAllStudents());
    }, [dispatch]);

    // Extract unique classes from studentsList
    useEffect(() => {
        if (Array.isArray(studentsList)) {
            // Extract all unique class names
            const uniqueClasses = [...new Set(
                studentsList
                    .map(student => student?.sclassName?.sclassName)
                    .filter(className => className && className !== "Not Assigned")
            )];
            
            // Sort classes naturally (1A, 2B, 10C, etc.)
            const sortedClasses = uniqueClasses.sort((a, b) => {
                // Extract numbers and letters from class names
                const numA = extractClassNumber(a);
                const numB = extractClassNumber(b);
                
                if (numA !== numB) {
                    return numA - numB; // Sort by number first
                }
                
                // If numbers are the same, sort by the letter part
                const letterA = a.replace(/\d+/g, '') || '';
                const letterB = b.replace(/\d+/g, '') || '';
                return letterA.localeCompare(letterB);
            });
            
            setClasses(["All Classes", ...sortedClasses]);
        }
    }, [studentsList]);

    if (error) {
        console.log(error);
    }

    const [showPopup, setShowPopup] = React.useState(false);
    const [message, setMessage] = React.useState("");

    const deleteHandler = (deleteID, address) => {
        if (window.confirm("Are you sure you want to delete this student?")) {
            dispatch(removeStuff(deleteID, address))
                .then(() => {
                    dispatch(getAllStudents()); // refresh the list
                })
                .catch(err => {
                    console.error(err);
                    setMessage("Failed to delete student.");
                    setShowPopup(true);
                });
        }
    };

    // Filter students based on search term and selected class
    const filteredStudents = Array.isArray(studentsList)
        ? studentsList.filter(student => {
            // Search filter
            const matchesSearch = 
                student.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                student.rollNum?.toString().includes(searchTerm) ||
                student?.sclassName?.sclassName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                getDisplayStudentId(student)?.toLowerCase().includes(searchTerm.toLowerCase());
            
            // Class filter
            const matchesClass = 
                selectedClass === "All Classes" || 
                student?.sclassName?.sclassName === selectedClass;
            
            return matchesSearch && matchesClass;
          })
        : [];

    // Sort students by class in ascending order, then by roll number
    const sortedStudents = [...filteredStudents].sort((a, b) => {
        // First, sort by class
        const classA = a?.sclassName?.sclassName || "zzzz";
        const classB = b?.sclassName?.sclassName || "zzzz";
        
        const numA = extractClassNumber(classA);
        const numB = extractClassNumber(classB);
        
        if (numA !== numB) {
            return numA - numB;
        }
        
        // If same class number, sort by letter
        const letterA = classA.replace(/\d+/g, '') || '';
        const letterB = classB.replace(/\d+/g, '') || '';
        
        if (letterA !== letterB) {
            return letterA.localeCompare(letterB);
        }
        
        // If same class, sort by roll number
        const rollA = parseInt(a.rollNum) || 0;
        const rollB = parseInt(b.rollNum) || 0;
        return rollA - rollB;
    });

    const studentColumns = [
        { id: 'name', label: 'Name', minWidth: 170 },
        { id: 'rollNum', label: 'Roll Number', minWidth: 140 },
        { id: 'sclassName', label: 'Class', minWidth: 130 },
    ];

    const studentRows = sortedStudents.map((student) => ({
        name: student.name,
        rollNum: student.rollNum,
        sclassName: student?.sclassName?.sclassName ?? "Not Assigned",
        studentId: getDisplayStudentId(student),
        id: student._id,
    }));

    const actions = [
        {
            icon: <PersonAddAlt1Icon color="primary" />, name: 'Add New Student',
            action: () => navigate("/Admin/addstudents")
        },
        {
            icon: <PersonRemoveIcon color="error" />, name: 'Delete All Students',
            action: () => deleteHandler(currentUser._id, "Students")
        },
    ];

    // Clear search filter
    const handleClearSearch = () => {
        setSearchTerm("");
    };

    return (
        <>
            {loading ?
                <div>Loading...</div>
                :
                <>
                    {response ?
                        <Box sx={{ display: 'flex', justifyContent: 'flex-end', marginTop: '16px' }}>
                            <GreenButton variant="contained" onClick={() => navigate("/Admin/addstudents")}>
                                Add Students
                            </GreenButton>
                        </Box>
                        :
                        <Paper sx={{ width: '100%', overflow: 'hidden', p: 2 }}>
                            {/* Search Bar with Clear Button */}
                            <Box sx={{ mb: 3 }}>
                                <TextField
                                    fullWidth
                                    variant="outlined"
                                    placeholder="Search by name, roll number, class, or student ID..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    InputProps={{
                                        startAdornment: <SearchIcon sx={{ color: 'text.secondary', mr: 1 }} />,
                                        endAdornment: searchTerm && (
                                            <IconButton
                                                onClick={handleClearSearch}
                                                edge="end"
                                                size="small"
                                                sx={{ mr: 0.5 }}
                                            >
                                                <ClearIcon />
                                            </IconButton>
                                        )
                                    }}
                                    sx={{ mb: 2 }}
                                />
                                
                                {/* Class Filter Dropdown */}
                                <FormControl fullWidth sx={{ mb: 2 }}>
                                    <InputLabel id="class-filter-label">Filter by Class</InputLabel>
                                    <Select
                                        labelId="class-filter-label"
                                        value={selectedClass}
                                        label="Filter by Class"
                                        onChange={(e) => setSelectedClass(e.target.value)}
                                        startAdornment={
                                            <SortIcon sx={{ mr: 1, color: 'text.secondary' }} />
                                        }
                                    >
                                        {classes.map((className, index) => (
                                            <MenuItem 
                                                key={className || index} 
                                                value={className}
                                                sx={{
                                                    fontWeight: className === "All Classes" ? 'bold' : 'normal',
                                                    backgroundColor: className === "All Classes" ? 'action.selected' : 'inherit'
                                                }}
                                            >
                                                {className}
                                            </MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                                
                                {/* Summary */}
                                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                                    <Typography variant="body2" color="text.secondary">
                                        {filteredStudents.length} student(s) found
                                        {searchTerm && ` for "${searchTerm}"`}
                                        {selectedClass !== "All Classes" && ` in ${selectedClass}`}
                                    </Typography>
                                    
                                    {(searchTerm || selectedClass !== "All Classes") && (
                                        <Chip
                                            label="Clear All Filters"
                                            onClick={() => {
                                                setSearchTerm("");
                                                setSelectedClass("All Classes");
                                            }}
                                            color="default"
                                            variant="outlined"
                                            size="small"
                                            sx={{ cursor: 'pointer' }}
                                        />
                                    )}
                                </Box>
                                
                                {/* Current Filters */}
                                {(searchTerm || selectedClass !== "All Classes") && (
                                    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
                                        {searchTerm && (
                                            <Chip
                                                label={`Search: "${searchTerm}"`}
                                                onDelete={() => setSearchTerm("")}
                                                size="small"
                                            />
                                        )}
                                        {selectedClass !== "All Classes" && (
                                            <Chip
                                                label={`Class: ${selectedClass}`}
                                                onDelete={() => setSelectedClass("All Classes")}
                                                size="small"
                                            />
                                        )}
                                    </Box>
                                )}
                            </Box>

                            {sortedStudents.length > 0 ? (
                                <TableContainer>
                                    <Table stickyHeader aria-label="sticky table">
                                        <TableHead>
                                            <StyledTableRow>
                                                {studentColumns.map((column) => (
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
                                                    style={{ minWidth: '200px' }}
                                                >
                                                    Actions
                                                </StyledTableCell>
                                            </StyledTableRow>
                                        </TableHead>

                                        <TableBody>
                                            {studentRows.map((row) => (
                                                <StyledTableRow hover role="checkbox" tabIndex={-1} key={row.id}>
                                                    {studentColumns.map((column) => {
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
                                                        <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1 }}>
                                                            <IconButton onClick={() => deleteHandler(row.id, "Student")}>
                                                                <PersonRemoveIcon color="error" />
                                                            </IconButton>
                                                            <BlueButton
                                                                variant="contained"
                                                                type="button"
                                                                onClick={() => navigate(`student/${row.id}`)}
                                                            >
                                                                View
                                                            </BlueButton>
                                                        </Box>
                                                    </StyledTableCell>
                                                </StyledTableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </TableContainer>
                            ) : (
                                <Box sx={{ textAlign: 'center', py: 4 }}>
                                    <Typography variant="h6" color="text.secondary">
                                        {searchTerm || selectedClass !== "All Classes" 
                                            ? 'No students found matching your filters.' 
                                            : 'No students found.'}
                                    </Typography>
                                    {(searchTerm || selectedClass !== "All Classes") && (
                                        <GreenButton 
                                            variant="contained" 
                                            onClick={() => {
                                                setSearchTerm("");
                                                setSelectedClass("All Classes");
                                            }}
                                            sx={{ mt: 2 }}
                                        >
                                            Clear All Filters
                                        </GreenButton>
                                    )}
                                </Box>
                            )}
                            <SpeedDialTemplate actions={actions} />
                        </Paper>
                    }
                </>
            }
            <Popup message={message} setShowPopup={setShowPopup} showPopup={showPopup} />
        </>
    );
};

export default ShowStudents;