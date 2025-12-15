import { useEffect, useState } from 'react';
import { IconButton, Box, Button, Table, TableBody, TableContainer, TableHead } from '@mui/material';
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

const ShowClasses = () => {
  const navigate = useNavigate()
  const dispatch = useDispatch();

  const { sclassesList, loading, error, getresponse } = useSelector((state) => state.sclass);
  const { currentUser } = useSelector(state => state.user)

  const adminID = currentUser._id

  // Pagination state
  const [page, setPage] = useState(1);
  const rowsPerPage = 15;

  useEffect(() => {
    dispatch(getAllSclasses(adminID, "Sclass"));
  }, [adminID, dispatch]);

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

  const sclassColumns = [
    { id: 'name', label: 'Class Name', minWidth: 170 },
  ]

  // Fix: Ensure sclassesList is always an array before mapping
  const sclassRows = Array.isArray(sclassesList) && sclassesList.length > 0 
    ? sclassesList.map((sclass) => {
        return {
          name: sclass.sclassName,
          id: sclass._id,
        };
      })
    : []; // Return empty array if sclassesList is not an array or is empty

  // Pagination calculations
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
            <>
              {sclassRows.length > 0 && (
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
              )}
              <SpeedDialTemplate actions={actions} />
            </>}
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