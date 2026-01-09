import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from "react-router-dom";
import {
    Paper, Box, IconButton, Table, TableBody, TableContainer, TableHead, useMediaQuery
} from '@mui/material';
import NoteAddIcon from '@mui/icons-material/NoteAdd';
import DeleteIcon from "@mui/icons-material/Delete";
import { getAllNotices, deleteNotice } from '../../../redux/noticeRelated/noticeHandle';
import { deleteUser } from '../../../redux/userRelated/userHandle';
import { StyledTableCell, StyledTableRow } from '../../../components/styles';
import { GreenButton } from '../../../components/buttonStyles';
import SpeedDialTemplate from '../../../components/SpeedDialTemplate';

const ShowNotices = () => {

    const navigate = useNavigate()
    const dispatch = useDispatch();
    const isMobile = useMediaQuery('(max-width: 768px)');
    const { noticesList, loading, error, response } = useSelector((state) => state.notice);
    const { currentUser } = useSelector(state => state.user)

    useEffect(() => {
        dispatch(getAllNotices(currentUser._id, "Notice"));
    }, [currentUser._id, dispatch]);

    if (error) {
        console.log(error);
    }

    const deleteHandler = (deleteID) => {
        if (window.confirm("Are you sure you want to delete this notice?")) {
            dispatch(deleteNotice(deleteID))
                .then(() => {
                    dispatch(getAllNotices(currentUser._id, "Notice"));
                })
                .catch(err => {
                    console.error("Failed to delete notice:", err);
                });
        }
    };

    const noticeColumns = [
        { id: 'title', label: 'Title', minWidth: isMobile ? 80 : 170 },
        { id: 'details', label: 'Details', minWidth: isMobile ? 120 : 100 },
        { id: 'date', label: 'Date', minWidth: isMobile ? 80 : 170 },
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
            icon: <NoteAddIcon color="primary" />, name: 'Add New Notice',
            action: () => navigate("/Admin/addnotice")
        },
        {
            icon: <DeleteIcon color="error" />, name: 'Delete All Notices',
            action: () => deleteHandler(currentUser._id, "Notices")
        }
    ];

    return (
        <>
            {loading ?
                <div>Loading...</div>
                :
                <>
                    {response ?
                        <Box sx={{ display: 'flex', justifyContent: 'flex-end', marginTop: '16px' }}>
                            <GreenButton variant="contained"
                                onClick={() => navigate("/Admin/addnotice")}>
                                Add Notice
                            </GreenButton>
                        </Box>
                        :
                        <Paper sx={{ width: '100%', overflow: 'hidden' }}>
                            {Array.isArray(noticesList) && noticesList.length > 0 && (
                                <TableContainer sx={{ overflowX: 'auto' }}>
                                    <Table stickyHeader aria-label="sticky table" sx={{ minWidth: { xs: 'auto', sm: 650 } }}>
                                        <TableHead>
                                            <StyledTableRow>
                                                {noticeColumns.map((column) => (
                                                    <StyledTableCell
                                                        key={column.id}
                                                        align={column.align}
                                                        sx={{
                                                            minWidth: column.minWidth,
                                                            fontSize: { xs: '0.75rem', sm: '0.875rem' },
                                                            padding: { xs: '8px 4px', sm: '16px' }
                                                        }}
                                                    >
                                                        {column.label}
                                                    </StyledTableCell>
                                                ))}
                                                <StyledTableCell 
                                                    align="right"
                                                    sx={{
                                                        minWidth: { xs: 80, sm: 300 },
                                                        paddingRight: { xs: '8px', sm: '60px' },
                                                        textAlign: 'right',
                                                        fontSize: { xs: '0.75rem', sm: '0.875rem' },
                                                        padding: { xs: '8px 4px', sm: '16px' }
                                                    }}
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
                                                            <StyledTableCell 
                                                                key={column.id} 
                                                                align={column.align}
                                                                sx={{
                                                                    fontSize: { xs: '0.7rem', sm: '0.875rem' },
                                                                    padding: { xs: '8px 4px', sm: '16px' },
                                                                    whiteSpace: 'normal',
                                                                    wordWrap: 'break-word'
                                                                }}
                                                            >
                                                                {column.format && typeof value === 'number'
                                                                    ? column.format(value)
                                                                    : value}
                                                            </StyledTableCell>
                                                        );
                                                    })}
                                                    <StyledTableCell 
                                                        align="right"
                                                        sx={{
                                                            textAlign: 'right',
                                                            paddingRight: { xs: '8px', sm: '40px' },
                                                            padding: { xs: '8px 4px', sm: '16px' }
                                                        }}
                                                    >
                                                        <Box sx={{ 
                                                            display: 'flex', 
                                                            justifyContent: 'flex-end',
                                                            alignItems: 'center',
                                                            width: '100%',
                                                            gap: { xs: '0.3rem', sm: '1rem' }
                                                        }}>
                                                            <IconButton 
                                                                onClick={() => deleteHandler(row.id, "Notice")}
                                                                size={isMobile ? "small" : "medium"}
                                                            >
                                                                <DeleteIcon 
                                                                    color="error" 
                                                                    fontSize={isMobile ? "small" : "medium"}
                                                                />
                                                            </IconButton>
                                                        </Box>
                                                    </StyledTableCell>
                                                </StyledTableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </TableContainer>
                            )}
                            <SpeedDialTemplate actions={actions} />
                        </Paper>
                    }
                </>
            }
        </>
    );
};

export default ShowNotices;