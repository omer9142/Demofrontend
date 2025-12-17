import { useEffect, useState } from 'react';
import { 
  IconButton, 
  Box, 
  Button, 
  Table, 
  TableBody, 
  TableContainer, 
  TableHead,
  TextField,
  Typography,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip
} from '@mui/material';
import DeleteIcon from "@mui/icons-material/Delete";
import NavigateBeforeIcon from '@mui/icons-material/NavigateBefore';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {deleteClass} from '../../../redux/sclassRelated/sclassHandle'
import { getAllSclasses } from '../../../redux/sclassRelated/sclassHandle';
import { BlueButton, GreenButton } from '../../../components/buttonStyles';
import { StyledTableCell, StyledTableRow } from '../../../components/styles';
import styled from 'styled-components';
import SpeedDialTemplate from '../../../components/SpeedDialTemplate';
import Popup from '../../../components/Popup';
import AddCardIcon from '@mui/icons-material/AddCard';
import SearchIcon from '@mui/icons-material/Search';
import ClearIcon from '@mui/icons-material/Clear';
import SortIcon from '@mui/icons-material/Sort';

// Helper function to extract numeric part from class name for sorting
const extractClassNumber = (className) => {
  if (!className) return Infinity; // Put non-numeric classes at the end
  const match = className.match(/\d+/);
  return match ? parseInt(match[0], 10) : Infinity;
};

const ShowClasses = () => {
  const navigate = useNavigate()
  const dispatch = useDispatch();

  const { sclassesList, loading, error, getresponse } = useSelector((state) => state.sclass);
  const { currentUser } = useSelector(state => state.user)

  const adminID = currentUser._id

  // Filter states
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedGrade, setSelectedGrade] = useState("All Grades");
  const [grades, setGrades] = useState(["All Grades"]);

  // Pagination state
  const [page, setPage] = useState(1);
  const rowsPerPage = 15;

  useEffect(() => {
    dispatch(getAllSclasses(adminID, "Sclass"));
  }, [adminID, dispatch]);

  // Extract unique grades/levels from classes
  useEffect(() => {
    if (Array.isArray(sclassesList)) {
      // Extract all unique class names and group them by grade/level
      const uniqueClasses = [...new Set(
        sclassesList
          .map(sclass => sclass?.sclassName)
          .filter(className => className && className.trim() !== "")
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
      
      // For classes, we'll use the actual class names as "grades" in the filter
      setGrades(["All Grades", ...sortedClasses]);
    }
  }, [sclassesList]);

  if (error) {
    console.log(error)
  }

  const [showPopup, setShowPopup] = useState(false);
  const [message, setMessage] = useState("");

  const deleteHandler = (deleteID, address) => {
     if (window.confirm("Are you sure you want to delete this Class?")) {
         dispatch(deleteClass(deleteID, address))
             .then(() => {
                 dispatch(getAllSclasses(adminID, "Sclass")); 
             })
             .catch((err) => {
                 console.error(err);
                 setMessage("Failed to delete Class.");
                 setShowPopup(true);
             });
     }
 };

  // Filter classes based on search term and selected grade
  const filteredClasses = Array.isArray(sclassesList)
    ? sclassesList.filter(sclass => {
        // Search filter
        const matchesSearch = 
          sclass.sclassName?.toLowerCase().includes(searchTerm.toLowerCase());
        
        // Grade filter
        const matchesGrade = 
          selectedGrade === "All Grades" || 
          sclass.sclassName === selectedGrade;
        
        return matchesSearch && matchesGrade;
      })
    : [];

  // Sort classes in ascending order
  const sortedClasses = [...filteredClasses].sort((a, b) => {
    const classA = a?.sclassName || "zzzz";
    const classB = b?.sclassName || "zzzz";
    
    const numA = extractClassNumber(classA);
    const numB = extractClassNumber(classB);
    
    if (numA !== numB) {
      return numA - numB;
    }
    
    // If same class number, sort by letter
    const letterA = classA.replace(/\d+/g, '') || '';
    const letterB = classB.replace(/\d+/g, '') || '';
    return letterA.localeCompare(letterB);
  });

  const sclassColumns = [
    { id: 'name', label: 'Class Name', minWidth: 170 },
  ]

  // Use filtered and sorted classes
  const sclassRows = Array.isArray(sortedClasses) && sortedClasses.length > 0 
    ? sortedClasses.map((sclass) => {
        return {
          name: sclass.sclassName,
          id: sclass._id,
        };
      })
    : []; // Return empty array if sclassesList is not an array or is empty

  // Pagination calculations based on filtered rows
  const pageCount = Math.ceil(sclassRows.length / rowsPerPage);
  const paginatedRows = sclassRows.slice(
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

  // Clear search filter
  const handleClearSearch = () => {
    setSearchTerm("");
  };

  const actions = [
    {
      icon: <AddCardIcon color="primary" />, name: 'Add New Class',
      action: () => navigate("/Admin/addclass")
    },
    {
      icon: <DeleteIcon color="error" />, name: 'Delete All Classes',
      action: () => deleteHandler(adminID, "Sclasses")
    },
  ];

  return (
    <>
      {loading ?
        <div>Loading...</div>
        :
        <>
          {getresponse ?
            <Box sx={{ display: 'flex', justifyContent: 'flex-end', marginTop: '16px' }}>
              <GreenButton variant="contained" onClick={() => navigate("/Admin/addclass")}>
                Add Class
              </GreenButton>
            </Box>
            :
            <Box sx={{ width: '100%', p: 2 }}>
              {/* Search Bar with Clear Button */}
              <Box sx={{ mb: 3 }}>
                <TextField
                  fullWidth
                  variant="outlined"
                  placeholder="Search by class name..."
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
                
                {/* Grade/Class Filter Dropdown */}
                <FormControl fullWidth sx={{ mb: 2 }}>
                  <InputLabel id="grade-filter-label">Filter by Grade/Class</InputLabel>
                  <Select
                    labelId="grade-filter-label"
                    value={selectedGrade}
                    label="Filter by Grade/Class"
                    onChange={(e) => {
                      setSelectedGrade(e.target.value);
                      setPage(1); // Reset to first page when filter changes
                    }}
                    startAdornment={
                      <SortIcon sx={{ mr: 1, color: 'text.secondary' }} />
                    }
                  >
                    {grades.map((grade, index) => (
                      <MenuItem 
                        key={grade || index} 
                        value={grade}
                        sx={{
                          fontWeight: grade === "All Grades" ? 'bold' : 'normal',
                          backgroundColor: grade === "All Grades" ? 'action.selected' : 'inherit'
                        }}
                      >
                        {grade}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                
                {/* Summary */}
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                  <Typography variant="body2" color="text.secondary">
                    {sortedClasses.length} class(es) found
                    {searchTerm && ` for "${searchTerm}"`}
                    {selectedGrade !== "All Grades" && ` in ${selectedGrade}`}
                  </Typography>
                  
                  {(searchTerm || selectedGrade !== "All Grades") && (
                    <Chip
                      label="Clear All Filters"
                      onClick={() => {
                        setSearchTerm("");
                        setSelectedGrade("All Grades");
                        setPage(1);
                      }}
                      color="default"
                      variant="outlined"
                      size="small"
                      sx={{ cursor: 'pointer' }}
                    />
                  )}
                </Box>
                
                {/* Current Filters */}
                {(searchTerm || selectedGrade !== "All Grades") && (
                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
                    {searchTerm && (
                      <Chip
                        label={`Search: "${searchTerm}"`}
                        onDelete={() => setSearchTerm("")}
                        size="small"
                      />
                    )}
                    {selectedGrade !== "All Grades" && (
                      <Chip
                        label={`Grade/Class: ${selectedGrade}`}
                        onDelete={() => {
                          setSelectedGrade("All Grades");
                          setPage(1);
                        }}
                        size="small"
                      />
                    )}
                  </Box>
                )}
              </Box>

              {sclassRows.length > 0 ? (
                <>
                  <TableContainer>
                    <Table stickyHeader aria-label="sticky table">
                      <TableHead>
                        <StyledTableRow>
                          {sclassColumns.map((column) => (
                            <StyledTableCell
                              key={column.id}
                              align={column.align}
                              style={{ minWidth: column.minWidth }}
                            >
                              {column.label}
                            </StyledTableCell>
                          ))}
                          <StyledTableCell 
                            align="right"
                            style={{ 
                              minWidth: '300px',
                              paddingRight: '60px',
                              textAlign: 'right'
                            }}
                          >
                            Actions
                          </StyledTableCell>
                        </StyledTableRow>
                      </TableHead>

                      <TableBody>
                        {paginatedRows.map((row) => (
                          <StyledTableRow hover role="checkbox" tabIndex={-1} key={row.id}>
                            {sclassColumns.map((column) => {
                              const value = row[column.id];
                              return (
                                <StyledTableCell key={column.id} align={column.align}>
                                  {column.format && typeof value === 'number'
                                    ? column.format(value)
                                    : value}
                                </StyledTableCell>
                              );
                            })}
                            <StyledTableCell 
                              align="right"
                              style={{ 
                                textAlign: 'right',
                                paddingRight: '40px'
                              }}
                            >
                              <div style={{ 
                                display: 'flex', 
                                justifyContent: 'flex-end',
                                alignItems: 'center',
                                width: '100%',
                                gap: '1rem'
                              }}>
                                <ButtonContainer>
                                  <IconButton onClick={() => deleteHandler(row.id, "Sclass")} color="secondary">
                                    <DeleteIcon color="error" />
                                  </IconButton>
                                  <BlueButton variant="contained"
                                    onClick={() => navigate("/Admin/classes/class/" + row.id)}>
                                    View
                                  </BlueButton>
                                </ButtonContainer>
                              </div>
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
                </>
              ) : (
                <Box sx={{ textAlign: 'center', py: 4 }}>
                  <Typography variant="h6" color="text.secondary">
                    {searchTerm || selectedGrade !== "All Grades" 
                      ? 'No classes found matching your filters.' 
                      : 'No classes found.'}
                  </Typography>
                  {(searchTerm || selectedGrade !== "All Grades") && (
                    <GreenButton 
                      variant="contained" 
                      onClick={() => {
                        setSearchTerm("");
                        setSelectedGrade("All Grades");
                        setPage(1);
                      }}
                      sx={{ mt: 2 }}
                    >
                      Clear All Filters
                    </GreenButton>
                  )}
                </Box>
              )}
              <SpeedDialTemplate actions={actions} />
            </Box>}
        </>
      }
      <Popup message={message} setShowPopup={setShowPopup} showPopup={showPopup} />
    </>
  );
};

export default ShowClasses;

const ButtonContainer = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1rem;
`;