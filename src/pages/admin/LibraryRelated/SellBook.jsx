import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
    Box, Typography, Stack, TextField, FormControl, InputLabel, Select,
    MenuItem, Paper, Divider, Grid, Card, CardContent, CircularProgress,
    Chip, Tabs, Tab
} from '@mui/material';
import { PurpleButton, GreenButton } from '../../../components/buttonStyles';
import Popup from '../../../components/Popup';
import { getAllItems, sellItem } from '../../../redux/libraryRelated/libraryHandle';
import { getAllStudents } from '../../../redux/studentRelated/studentHandle';
import { underControl } from '../../../redux/libraryRelated/librarySlice';
import PointOfSaleIcon from '@mui/icons-material/PointOfSale';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import CheckroomIcon from '@mui/icons-material/Checkroom';

const SellItem = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const { itemsList, loading, statestatus, error } = useSelector((state) => state.library);
    const { studentsList } = useSelector((state) => state.student);
    const { currentUser } = useSelector((state) => state.user);

    const [itemTypeFilter, setItemTypeFilter] = useState("all"); // all, book, uniform
    const [selectedItemId, setSelectedItemId] = useState("");
    const [selectedStudentId, setSelectedStudentId] = useState("");
    const [quantity, setQuantity] = useState("");
    const [showPopup, setShowPopup] = useState(false);
    const [message, setMessage] = useState("");
    const [loader, setLoader] = useState(false);

    // Fetch items and students on mount
    useEffect(() => {
        dispatch(getAllItems(currentUser._id));
        dispatch(getAllStudents());
    }, [dispatch, currentUser._id]);

    // Handle sale success/error
    useEffect(() => {
        if (statestatus === 'sold') {
            setLoader(false);
            setMessage("Item sold successfully!");
            setShowPopup(true);
            // Navigate back after popup
            setTimeout(() => {
                dispatch(underControl());
                navigate('/Admin/library/books');
            }, 2000);
        } else if (error) {
            setLoader(false);
            setMessage(typeof error === 'string' ? error : 'An error occurred');
            setShowPopup(true);
            dispatch(underControl());
        }
    }, [statestatus, error, dispatch, navigate]);

    // Get only active items with stock, filtered by type
    const availableItems = Array.isArray(itemsList)
        ? itemsList.filter(item => {
            const isActive = item.status === 'active' && item.quantityAvailable > 0;
            const matchesType = itemTypeFilter === 'all' || item.type === itemTypeFilter;
            return isActive && matchesType;
          })
        : [];

    // Get selected item details
    const selectedItem = availableItems.find(item => item._id === selectedItemId);

    // Calculate totals (display only, backend calculates profit)
    const sellingPrice = selectedItem?.sellingPrice || 0;
    const totalAmount = sellingPrice * (parseInt(quantity) || 0);

    // Validation
    const isQuantityValid = quantity && parseInt(quantity) > 0 && parseInt(quantity) <= (selectedItem?.quantityAvailable || 0);

    const handleSubmit = (e) => {
        e.preventDefault();

        if (!isQuantityValid) {
            setMessage("Invalid quantity. Please check available stock.");
            setShowPopup(true);
            return;
        }

        setLoader(true);

        const saleData = {
            itemId: selectedItemId,
            studentId: selectedStudentId,
            quantity: parseInt(quantity),
            school: currentUser._id,
            soldBy: currentUser._id
        };

        dispatch(sellItem(saleData));
    };

    const handleItemChange = (e) => {
        setSelectedItemId(e.target.value);
        setQuantity(""); // Reset quantity when item changes
    };

    const handleTypeFilterChange = (event, newValue) => {
        setItemTypeFilter(newValue);
        setSelectedItemId(""); // Reset selection when filter changes
        setQuantity("");
    };

    const getTypeIcon = (type) => {
        return type === 'book' ? <MenuBookIcon fontSize="small" /> : <CheckroomIcon fontSize="small" />;
    };

    const getTypeColor = (type) => {
        return type === 'book'
            ? { bgcolor: '#e3f2fd', color: '#1976d2' }
            : { bgcolor: '#f3e5f5', color: '#7b1fa2' };
    };

    return (
        <>
            <Box
                sx={{
                    flex: '1 1 auto',
                    alignItems: 'center',
                    display: 'flex',
                    justifyContent: 'center',
                    minHeight: '100vh',
                    py: 4
                }}
            >
                <Box
                    sx={{
                        maxWidth: 800,
                        px: 3,
                        width: '100%'
                    }}
                >
                    {/* Header */}
                    <Paper elevation={3} sx={{ p: 3, mb: 3 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                            <PointOfSaleIcon sx={{ fontSize: 40, mr: 2, color: 'primary.main' }} />
                            <Typography variant="h4" sx={{ fontWeight: 600 }}>
                                Sell Item
                            </Typography>
                        </Box>
                        <Typography variant="body2" color="text.secondary">
                            Select an item and student to complete the sale transaction
                        </Typography>
                    </Paper>

                    {/* Sale Form */}
                    <Paper elevation={3} sx={{ p: 4 }}>
                        <form onSubmit={handleSubmit}>
                            <Stack spacing={3}>
                                {/* Type Filter Tabs */}
                                <Box>
                                    <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                                        Filter by Type:
                                    </Typography>
                                    <Tabs value={itemTypeFilter} onChange={handleTypeFilterChange}>
                                        <Tab label="All Items" value="all" />
                                        <Tab 
                                            label="Books" 
                                            value="book" 
                                            icon={<MenuBookIcon fontSize="small" />} 
                                            iconPosition="start" 
                                        />
                                        <Tab 
                                            label="Uniforms" 
                                            value="uniform" 
                                            icon={<CheckroomIcon fontSize="small" />} 
                                            iconPosition="start" 
                                        />
                                    </Tabs>
                                </Box>

                                {/* Select Item */}
                                <FormControl fullWidth required>
                                    <InputLabel>Select Item</InputLabel>
                                    <Select
                                        value={selectedItemId}
                                        onChange={handleItemChange}
                                        label="Select Item"
                                    >
                                        {availableItems.length > 0 ? (
                                            availableItems.map((item) => (
                                                <MenuItem key={item._id} value={item._id}>
                                                    <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
                                                        <Chip
                                                            icon={getTypeIcon(item.type)}
                                                            label={item.type === 'book' ? 'Book' : 'Uniform'}
                                                            size="small"
                                                            sx={{ 
                                                                ...getTypeColor(item.type), 
                                                                mr: 2,
                                                                fontWeight: 500 
                                                            }}
                                                        />
                                                        <Typography sx={{ flex: 1 }}>
                                                            {item.title} - {item.sclass?.sclassName || 'No Class'}
                                                            {item.size && item.size !== 'N/A' && ` (Size: ${item.size})`}
                                                            {' '}(Stock: {item.quantityAvailable})
                                                        </Typography>
                                                    </Box>
                                                </MenuItem>
                                            ))
                                        ) : (
                                            <MenuItem value="" disabled>
                                                No items available for sale
                                            </MenuItem>
                                        )}
                                    </Select>
                                </FormControl>

                                {/* Select Student */}
                                <FormControl fullWidth required>
                                    <InputLabel>Select Student</InputLabel>
                                    <Select
                                        value={selectedStudentId}
                                        onChange={(e) => setSelectedStudentId(e.target.value)}
                                        label="Select Student"
                                    >
                                        {Array.isArray(studentsList) && studentsList.length > 0 ? (
                                            studentsList.map((student) => (
                                                <MenuItem key={student._id} value={student._id}>
                                                    {student.name} - Roll: {student.rollNum}
                                                    {student.sclassName?.sclassName && ` (${student.sclassName.sclassName})`}
                                                </MenuItem>
                                            ))
                                        ) : (
                                            <MenuItem value="" disabled>
                                                No students found
                                            </MenuItem>
                                        )}
                                    </Select>
                                </FormControl>

                                {/* Quantity */}
                                <TextField
                                    label="Quantity"
                                    type="number"
                                    value={quantity}
                                    onChange={(e) => setQuantity(e.target.value)}
                                    required
                                    fullWidth
                                    inputProps={{
                                        min: 1,
                                        max: selectedItem?.quantityAvailable || 1
                                    }}
                                    helperText={
                                        selectedItem
                                            ? `Available stock: ${selectedItem.quantityAvailable}`
                                            : 'Select an item first'
                                    }
                                    error={quantity && !isQuantityValid}
                                />

                                <Divider />

                                {/* Sale Summary */}
                                {selectedItem && quantity && isQuantityValid && (
                                    <Card variant="outlined" sx={{ bgcolor: 'grey.50' }}>
                                        <CardContent>
                                            <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                                                <Typography variant="h6" sx={{ fontWeight: 600, flex: 1 }}>
                                                    Sale Summary
                                                </Typography>
                                                <Chip
                                                    icon={getTypeIcon(selectedItem.type)}
                                                    label={selectedItem.type === 'book' ? 'Book' : 'Uniform'}
                                                    sx={{ ...getTypeColor(selectedItem.type), fontWeight: 500 }}
                                                />
                                            </Box>
                                            <Grid container spacing={2}>
                                                <Grid item xs={6}>
                                                    <Typography variant="body2" color="text.secondary">
                                                        Item:
                                                    </Typography>
                                                    <Typography variant="body1" sx={{ fontWeight: 500 }}>
                                                        {selectedItem.title}
                                                    </Typography>
                                                </Grid>
                                                <Grid item xs={6}>
                                                    <Typography variant="body2" color="text.secondary">
                                                        Class:
                                                    </Typography>
                                                    <Typography variant="body1" sx={{ fontWeight: 500 }}>
                                                        {selectedItem.sclass?.sclassName || 'N/A'}
                                                    </Typography>
                                                </Grid>
                                                
                                                {selectedItem.size && selectedItem.size !== 'N/A' && (
                                                    <Grid item xs={6}>
                                                        <Typography variant="body2" color="text.secondary">
                                                            Size:
                                                        </Typography>
                                                        <Typography variant="body1" sx={{ fontWeight: 500 }}>
                                                            {selectedItem.size}
                                                        </Typography>
                                                    </Grid>
                                                )}
                                                
                                                <Grid item xs={6}>
                                                    <Typography variant="body2" color="text.secondary">
                                                        Unit Price:
                                                    </Typography>
                                                    <Typography variant="h6" color="primary">
                                                        Rs. {sellingPrice.toFixed(2)}
                                                    </Typography>
                                                </Grid>
                                                <Grid item xs={6}>
                                                    <Typography variant="body2" color="text.secondary">
                                                        Quantity:
                                                    </Typography>
                                                    <Typography variant="h6" color="primary">
                                                        {quantity}
                                                    </Typography>
                                                </Grid>
                                                <Grid item xs={12}>
                                                    <Divider sx={{ my: 1 }} />
                                                </Grid>
                                                <Grid item xs={12}>
                                                    <Typography variant="body2" color="text.secondary">
                                                        Total Amount:
                                                    </Typography>
                                                    <Typography variant="h5" color="success.main" sx={{ fontWeight: 700 }}>
                                                        Rs. {totalAmount.toFixed(2)}
                                                    </Typography>
                                                </Grid>
                                            </Grid>
                                        </CardContent>
                                    </Card>
                                )}

                                {/* Action Buttons */}
                                <Stack direction="row" spacing={2}>
                                    <PurpleButton
                                        fullWidth
                                        variant="outlined"
                                        startIcon={<ArrowBackIcon />}
                                        onClick={() => navigate('/Admin/library/books')}
                                    >
                                        Back to Inventory
                                    </PurpleButton>
                                    <GreenButton
                                        fullWidth
                                        size="large"
                                        variant="contained"
                                        type="submit"
                                        disabled={loader || !selectedItemId || !selectedStudentId || !isQuantityValid}
                                    >
                                        {loader ? <CircularProgress size={24} color="inherit" /> : "Complete Sale"}
                                    </GreenButton>
                                </Stack>
                            </Stack>
                        </form>
                    </Paper>
                </Box>
            </Box>

            <Popup message={message} setShowPopup={setShowPopup} showPopup={showPopup} />
        </>
    );
};

export default SellItem;