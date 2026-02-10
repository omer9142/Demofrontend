import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
    Paper, Box, IconButton, TextField, Typography, Table, TableBody,
    TableContainer, TableHead, Chip, Dialog, DialogTitle, DialogContent,
    DialogActions, Stack, FormControl, InputLabel, OutlinedInput,
    InputAdornment, Grid, Card, CardContent, Select, MenuItem, Tabs, Tab
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import ClearIcon from '@mui/icons-material/Clear';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import PointOfSaleIcon from '@mui/icons-material/PointOfSale';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import EditIcon from '@mui/icons-material/Edit';
import CheckroomIcon from '@mui/icons-material/Checkroom';
import { GreenButton, PurpleButton } from '../../../components/buttonStyles';
import { StyledTableCell, StyledTableRow } from '../../../components/styles';
import SpeedDialTemplate from '../../../components/SpeedDialTemplate';
import Popup from '../../../components/Popup';
import { getAllItems, createItem, getAllSales, updateItem, deleteItem } from '../../../redux/libraryRelated/libraryHandle';
import { underControl } from '../../../redux/libraryRelated/librarySlice';
import { getAllSclasses } from '../../../redux/sclassRelated/sclassHandle';
import ItemSalesHistory from './ItemSalesHistory';

const SchoolStoreInventory = () => {
    const navigate = useNavigate();
    const dispatch = useDispatch();

    const { itemsList, salesList, loading, error, response, statestatus } = useSelector((state) => state.library);
    const { sclassesList } = useSelector((state) => state.sclass);
    const { currentUser } = useSelector((state) => state.user);

    const [searchTerm, setSearchTerm] = useState("");
    const [currentTab, setCurrentTab] = useState("all"); // all, book, uniform
    const [openAddDialog, setOpenAddDialog] = useState(false);
    const [openEditDialog, setOpenEditDialog] = useState(false);
    const [editingItem, setEditingItem] = useState(null);
    const [showPopup, setShowPopup] = useState(false);
    const [message, setMessage] = useState("");

    // Form state
    const [itemType, setItemType] = useState("book");
    const [title, setTitle] = useState("");
    const [selectedClass, setSelectedClass] = useState("");
    const [size, setSize] = useState("N/A");
    const [costPrice, setCostPrice] = useState("");
    const [sellingPrice, setSellingPrice] = useState("");
    const [quantityAvailable, setQuantityAvailable] = useState("");
    const [loader, setLoader] = useState(false);

    useEffect(() => {
        dispatch(getAllItems(currentUser._id));
        dispatch(getAllSales(currentUser._id));
        dispatch(getAllSclasses(currentUser._id, "Sclass"));
    }, [dispatch, currentUser._id]);

    useEffect(() => {
        if (statestatus === 'added') {
            setLoader(false);
            setMessage(`${editingItem ? 'Item updated' : 'Item added'} successfully!`);
            setShowPopup(true);
            handleCloseDialog();
            handleCloseEditDialog();
            dispatch(getAllItems(currentUser._id));
            dispatch(underControl());
        } else if (error) {
            setLoader(false);
            setMessage(typeof error === 'string' ? error : 'An error occurred');
            setShowPopup(true);
            dispatch(underControl());
        }
    }, [statestatus, error, dispatch, currentUser._id, editingItem]);

    // Calculate statistics
    const totalSales = Array.isArray(salesList) ? salesList.length : 0;
    const totalBooksSold = Array.isArray(salesList)
        ? salesList.reduce((sum, sale) => sum + sale.quantity, 0)
        : 0;
    const totalCostPrice = Array.isArray(salesList)
        ? salesList.reduce((sum, sale) => sum + (sale.costPriceAtSale * sale.quantity), 0)
        : 0;
    const totalSellingPrice = Array.isArray(salesList)
        ? salesList.reduce((sum, sale) => sum + (sale.sellingPriceAtSale * sale.quantity), 0)
        : 0;
    const totalProfit = Array.isArray(salesList)
        ? salesList.reduce((sum, sale) => sum + sale.profitAtSale, 0)
        : 0;

    // Filter items
    const filteredItems = Array.isArray(itemsList)
        ? itemsList.filter(item => {
            const matchesSearch =
                item.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                item.sclass?.sclassName?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesTab = currentTab === 'all' || item.type === currentTab;

            return matchesSearch && matchesTab;
        })
        : [];

    const handleTabChange = (event, newValue) => {
        setCurrentTab(newValue);
    };

    const handleOpenDialog = () => {
        setItemType("book");
        setOpenAddDialog(true);
    };

    const handleCloseDialog = () => {
        setOpenAddDialog(false);
        resetForm();
    };

    const handleCloseEditDialog = () => {
        setOpenEditDialog(false);
        setEditingItem(null);
        resetForm();
    };

    const resetForm = () => {
        setTitle("");
        setSelectedClass("");
        setSize("N/A");
        setCostPrice("");
        setSellingPrice("");
        setQuantityAvailable("");
    };

    const handleSubmitItem = (e) => {
        e.preventDefault();
        setLoader(true);

        const itemData = {
            type: itemType,
            title,
            sclass: selectedClass,
            size: itemType === 'uniform' ? size : 'N/A',
            costPrice: parseFloat(costPrice),
            sellingPrice: parseFloat(sellingPrice),
            quantityAvailable: parseInt(quantityAvailable),
            school: currentUser._id
        };

        if (editingItem) {
            dispatch(updateItem(editingItem._id, itemData));
        } else {
            dispatch(createItem(itemData));
        }
    };

    const handleOpenEditDialog = (item) => {
        setEditingItem(item);
        setItemType(item.type);
        setTitle(item.title);
        setSelectedClass(item.sclass?._id || "");
        setSize(item.size || "N/A");
        setCostPrice(item.costPrice.toString());
        setSellingPrice(item.sellingPrice.toString());
        setQuantityAvailable(item.quantityAvailable.toString());
        setOpenEditDialog(true);
    };

    const handleDeleteItem = (itemId) => {
        if (window.confirm("Are you sure you want to delete this item?")) {
            dispatch(deleteItem(itemId))
                .then(() => {
                    setMessage("Item deleted successfully!");
                    setShowPopup(true);
                })
                .catch(err => {
                    console.error("Failed to delete item:", err);
                });
        }
    };

    const handleClearSearch = () => {
        setSearchTerm("");
    };

    const itemColumns = React.useMemo(() => {
        const baseColumns = [
            { id: 'type', label: 'Type', minWidth: 100 },
            { id: 'title', label: 'Title', minWidth: 200 },
            { id: 'class', label: 'Class', minWidth: 120 },
            { id: 'costPrice', label: 'Cost', minWidth: 100 },
            { id: 'sellingPrice', label: 'Price', minWidth: 100 },
            { id: 'stock', label: 'Stock', minWidth: 80 },
            { id: 'status', label: 'Status', minWidth: 100 },
            { id: 'actions', label: 'Actions', minWidth: 120 },
        ];

        // Add size column only for "all" or "uniform" tabs
        if (currentTab === 'all' || currentTab === 'uniform') {
            // Insert size column after the class column (position 3)
            baseColumns.splice(3, 0, { id: 'size', label: 'Size', minWidth: 80 });
        }

        return baseColumns;
    }, [currentTab]);

    const itemRows = filteredItems.map((item) => ({
        type: item.type,
        title: item.title,
        class: item.sclass?.sclassName || 'Not Assigned',
        size: item.size || 'N/A',
        costPrice: `Rs. ${item.costPrice?.toFixed(2)}`,
        sellingPrice: `Rs. ${item.sellingPrice?.toFixed(2)}`,
        stock: item.quantityAvailable,
        status: item.status,
        id: item._id,
        itemData: item,
    }));

    const actions = [
        {
            icon: <AddIcon color="primary" />,
            name: 'Add New Item',
            action: handleOpenDialog
        },
        {
            icon: <PointOfSaleIcon color="success" />,
            name: 'Sell Item',
            action: () => navigate('/Admin/library/sell')
        },
    ];

    const getStatusColor = (status) => {
        return status === 'active'
            ? { bgcolor: '#e8f5e9', color: '#2e7d32' }
            : { bgcolor: '#ffebee', color: '#c62828' };
    };

    const getTypeColor = (type) => {
        return type === 'book'
            ? { bgcolor: '#e3f2fd', color: '#1976d2' }
            : { bgcolor: '#f3e5f5', color: '#7b1fa2' };
    };

    const getTypeIcon = (type) => {
        return type === 'book' ? <MenuBookIcon fontSize="small" /> : <CheckroomIcon fontSize="small" />;
    };

    return (
        <>
            {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px' }}>
                    <Typography>Loading...</Typography>
                </Box>
            ) : (
                <>
                    {response ? (
                        <Box sx={{ display: 'flex', justifyContent: 'flex-end', marginTop: '16px' }}>
                            <GreenButton variant="contained" onClick={handleOpenDialog}>
                                Add Item
                            </GreenButton>
                        </Box>
                    ) : (
                        <Paper sx={{ width: '100%', overflow: 'hidden', p: 2 }}>
                            {/* Statistics Cards */}


                            {/* Header & Tabs */}
                            <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                                <MenuBookIcon sx={{ fontSize: 40, mr: 2, color: 'primary.main' }} />
                                <Typography variant="h4" sx={{ fontWeight: 600 }}>
                                    School Store Inventory
                                </Typography>
                            </Box>

                            <Grid container spacing={2} sx={{ mb: 3 }}>
                                <Grid item xs={12} sm={6} md={3}>
                                    <Card sx={{ bgcolor: '#e3f2fd', borderLeft: '4px solid #2196f3', height: '100%' }}>
                                        <CardContent>
                                            <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                                                <ShoppingCartIcon sx={{ color: '#2196f3', mr: 1 }} />
                                                <Typography variant="body2" color="text.secondary">Total Sales</Typography>
                                            </Box>
                                            <Typography variant="h4" sx={{ fontWeight: 700, color: '#2196f3' }}>
                                                {totalSales}
                                            </Typography>
                                            <Typography variant="caption" color="text.secondary">
                                                Sales ({totalBooksSold} items sold)
                                            </Typography>
                                        </CardContent>
                                    </Card>
                                </Grid>

                                <Grid item xs={12} sm={6} md={3}>
                                    <Card sx={{ bgcolor: '#fff3e0', borderLeft: '4px solid #ff9800', height: '100%' }}>
                                        <CardContent>
                                            <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                                                <AttachMoneyIcon sx={{ color: '#ff9800', mr: 1 }} />
                                                <Typography variant="body2" color="text.secondary">Total Cost</Typography>
                                            </Box>
                                            <Typography variant="h5" sx={{ fontWeight: 700, color: '#ff9800' }}>
                                                Rs. {totalCostPrice.toFixed(2)}
                                            </Typography>
                                            <Typography variant="caption" color="text.secondary">Investment</Typography>
                                        </CardContent>
                                    </Card>
                                </Grid>

                                <Grid item xs={12} sm={6} md={3}>
                                    <Card sx={{ bgcolor: '#f3e5f5', borderLeft: '4px solid #9c27b0', height: '100%' }}>
                                        <CardContent>
                                            <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                                                <AttachMoneyIcon sx={{ color: '#9c27b0', mr: 1 }} />
                                                <Typography variant="body2" color="text.secondary">Revenue</Typography>
                                            </Box>
                                            <Typography variant="h5" sx={{ fontWeight: 700, color: '#9c27b0' }}>
                                                Rs. {totalSellingPrice.toFixed(2)}
                                            </Typography>
                                            <Typography variant="caption" color="text.secondary">From sales</Typography>
                                        </CardContent>
                                    </Card>
                                </Grid>

                                <Grid item xs={12} sm={6} md={3}>
                                    <Card sx={{ bgcolor: '#e8f5e9', borderLeft: '4px solid #4caf50', height: '100%' }}>
                                        <CardContent>
                                            <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                                                <TrendingUpIcon sx={{ color: '#4caf50', mr: 1 }} />
                                                <Typography variant="body2" color="text.secondary">Profit</Typography>
                                            </Box>
                                            <Typography variant="h5" sx={{ fontWeight: 700, color: '#4caf50' }}>
                                                Rs. {totalProfit.toFixed(2)}
                                            </Typography>
                                            <Typography variant="caption" color="text.secondary">Net earnings</Typography>
                                        </CardContent>
                                    </Card>
                                </Grid>
                            </Grid>

                            <Tabs value={currentTab} onChange={handleTabChange} sx={{ mb: 2 }}>
                                <Tab label="All Items" value="all" />
                                <Tab label="Books" value="book" icon={<MenuBookIcon fontSize="small" />} iconPosition="start" />
                                <Tab label="Uniforms" value="uniform" icon={<CheckroomIcon fontSize="small" />} iconPosition="start" />
                            </Tabs>

                            {/* Search Bar */}
                            <Box sx={{ mb: 3 }}>
                                <TextField
                                    fullWidth
                                    variant="outlined"
                                    placeholder="Search by title or class"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    InputProps={{
                                        startAdornment: <SearchIcon sx={{ color: 'text.secondary', mr: 1 }} />,
                                        endAdornment: searchTerm && (
                                            <IconButton onClick={handleClearSearch} edge="end" size="small">
                                                <ClearIcon />
                                            </IconButton>
                                        )
                                    }}
                                />
                                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                                    {filteredItems.length} item(s) found {searchTerm && `for "${searchTerm}"`}
                                </Typography>
                            </Box>

                            {/* Items Table */}
                            {filteredItems.length > 0 ? (
                                <TableContainer>
                                    <Table stickyHeader>
                                        <TableHead>
                                            <StyledTableRow>
                                                {itemColumns.map((column) => (
                                                    <StyledTableCell key={column.id} style={{ minWidth: column.minWidth }}>
                                                        {column.label}
                                                    </StyledTableCell>
                                                ))}
                                            </StyledTableRow>
                                        </TableHead>
                                        <TableBody>
                                            {itemRows.map((row) => (
                                                <StyledTableRow hover key={row.id}>
                                                    <StyledTableCell>
                                                        <Chip
                                                            icon={getTypeIcon(row.type)}
                                                            label={row.type === 'book' ? 'Book' : 'Uniform'}
                                                            size="small"
                                                            sx={{ ...getTypeColor(row.type), fontWeight: 500 }}
                                                        />
                                                    </StyledTableCell>
                                                    <StyledTableCell>{row.title}</StyledTableCell>
                                                    <StyledTableCell>{row.class}</StyledTableCell>

                                                    {/* Conditionally render Size column */}
                                                    {(currentTab === 'all' || currentTab === 'uniform') && (
                                                        <StyledTableCell>{row.size}</StyledTableCell>
                                                    )}

                                                    <StyledTableCell>{row.costPrice}</StyledTableCell>
                                                    <StyledTableCell>{row.sellingPrice}</StyledTableCell>
                                                    <StyledTableCell>{row.stock}</StyledTableCell>
                                                    <StyledTableCell>
                                                        <Chip
                                                            label={row.status === 'active' ? 'Active' : 'Out of Stock'}
                                                            size="small"
                                                            sx={{ ...getStatusColor(row.status), fontWeight: 500 }}
                                                        />
                                                    </StyledTableCell>
                                                    <StyledTableCell>
                                                        <Box sx={{ display: 'flex', gap: 1 }}>
                                                            <IconButton onClick={() => handleOpenEditDialog(row.itemData)} color="primary" size="small">
                                                                <EditIcon />
                                                            </IconButton>
                                                            <IconButton onClick={() => handleDeleteItem(row.id)} color="error" size="small">
                                                                <DeleteIcon />
                                                            </IconButton>
                                                        </Box>
                                                    </StyledTableCell>
                                                </StyledTableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </TableContainer>
                            ) : (
                                <Box sx={{ textAlign: 'center', py: 4 }}>
                                    <MenuBookIcon sx={{ fontSize: 60, color: 'text.secondary', mb: 2 }} />
                                    <Typography variant="h6" color="text.secondary">
                                        {searchTerm ? 'No items found matching your search.' : 'No items in inventory. Add your first item!'}
                                    </Typography>
                                </Box>
                            )}

                            <SpeedDialTemplate actions={actions} />
                        </Paper>
                    )}



                    {/* Sales History */}
                    {!response && <ItemSalesHistory />}
                </>
            )}

            {/* Add/Edit Item Dialog */}
            <Dialog open={openAddDialog || openEditDialog} onClose={editingItem ? handleCloseEditDialog : handleCloseDialog} maxWidth="sm" fullWidth>
                <DialogTitle>
                    <Typography variant="h5" sx={{ fontWeight: 600 }}>
                        {editingItem ? 'Edit Item' : 'Add New Item'}
                    </Typography>
                </DialogTitle>
                <form onSubmit={handleSubmitItem}>
                    <DialogContent>
                        <Stack spacing={3} sx={{ mt: 1 }}>
                            <FormControl fullWidth required>
                                <InputLabel>Type</InputLabel>
                                <Select value={itemType} onChange={(e) => setItemType(e.target.value)} label="Type">
                                    <MenuItem value="book">Book</MenuItem>
                                    <MenuItem value="uniform">Uniform</MenuItem>
                                </Select>
                            </FormControl>

                            <TextField label="Title" value={title} onChange={(e) => setTitle(e.target.value)} required fullWidth />

                            <FormControl fullWidth required>
                                <InputLabel>Class</InputLabel>
                                <Select value={selectedClass} onChange={(e) => setSelectedClass(e.target.value)} label="Class">
                                    {Array.isArray(sclassesList) && sclassesList.length > 0 ? (
                                        sclassesList.map((sclass) => (
                                            <MenuItem key={sclass._id} value={sclass._id}>{sclass.sclassName}</MenuItem>
                                        ))
                                    ) : (
                                        <MenuItem value="" disabled>No classes found</MenuItem>
                                    )}
                                </Select>
                            </FormControl>

                            {itemType === 'uniform' && (
                                <FormControl fullWidth>
                                    <InputLabel>Size</InputLabel>
                                    <Select value={size} onChange={(e) => setSize(e.target.value)} label="Size">
                                        <MenuItem value="XS">XS</MenuItem>
                                        <MenuItem value="S">S</MenuItem>
                                        <MenuItem value="M">M</MenuItem>
                                        <MenuItem value="L">L</MenuItem>
                                        <MenuItem value="XL">XL</MenuItem>
                                        <MenuItem value="XXL">XXL</MenuItem>
                                        <MenuItem value="Custom">Custom</MenuItem>
                                        <MenuItem value="N/A">N/A</MenuItem>
                                    </Select>
                                </FormControl>
                            )}

                            <FormControl fullWidth required>
                                <InputLabel>Cost Price</InputLabel>
                                <OutlinedInput
                                    type="number"
                                    value={costPrice}
                                    onChange={(e) => setCostPrice(e.target.value)}
                                    startAdornment={<InputAdornment position="start">Rs.</InputAdornment>}
                                    label="Cost Price"
                                    inputProps={{ step: "0.01", min: "0" }}
                                />
                            </FormControl>

                            <FormControl fullWidth required>
                                <InputLabel>Selling Price</InputLabel>
                                <OutlinedInput
                                    type="number"
                                    value={sellingPrice}
                                    onChange={(e) => setSellingPrice(e.target.value)}
                                    startAdornment={<InputAdornment position="start">Rs.</InputAdornment>}
                                    label="Selling Price"
                                    inputProps={{ step: "0.01", min: "0" }}
                                />
                            </FormControl>

                            <TextField
                                label="Quantity Available"
                                type="number"
                                value={quantityAvailable}
                                onChange={(e) => setQuantityAvailable(e.target.value)}
                                required
                                fullWidth
                                inputProps={{ min: "0" }}
                            />
                        </Stack>
                    </DialogContent>
                    <DialogActions sx={{ px: 3, pb: 3 }}>
                        <PurpleButton onClick={editingItem ? handleCloseEditDialog : handleCloseDialog}>Cancel</PurpleButton>
                        <GreenButton type="submit" variant="contained" disabled={loader}>
                            {loader ? (editingItem ? 'Updating...' : 'Adding...') : (editingItem ? 'Update Item' : 'Add Item')}
                        </GreenButton>
                    </DialogActions>
                </form>
            </Dialog>

            <Popup message={message} setShowPopup={setShowPopup} showPopup={showPopup} />
        </>
    );
};

export default SchoolStoreInventory;