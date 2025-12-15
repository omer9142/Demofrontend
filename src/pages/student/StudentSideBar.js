import * as React from 'react';
import { 
    Divider, 
    ListItemButton, 
    ListItemIcon, 
    ListItemText,
    Drawer,
    IconButton,
    Box,
    useTheme,
    useMediaQuery
} from '@mui/material';
import { Link, useLocation } from 'react-router-dom';
import MenuIcon from '@mui/icons-material/Menu';

import HomeIcon from '@mui/icons-material/Home';
import ExitToAppIcon from "@mui/icons-material/ExitToApp";
import AccountCircleOutlinedIcon from "@mui/icons-material/AccountCircleOutlined";
import AnnouncementOutlinedIcon from '@mui/icons-material/AnnouncementOutlined';
import ClassOutlinedIcon from '@mui/icons-material/ClassOutlined';
import AssignmentIcon from '@mui/icons-material/Assignment';
import ScheduleIcon from '@mui/icons-material/Schedule';
import GradeIcon from '@mui/icons-material/Grade';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';

const StudentSideBar = ({ open }) => {
    const location = useLocation();
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('md'));

    const [mobileDrawerOpen, setMobileDrawerOpen] = React.useState(false);

    const handleDrawerToggle = () => {
        setMobileDrawerOpen(!mobileDrawerOpen);
    };

    const sidebarStyles = {
        backgroundColor: "black",
        color: "white",
        "&:hover": {
            backgroundColor: "#333"
        },
        minHeight: '48px'
    };

    const iconStyles = {
        color: "white"
    };

    // Mobile Drawer Content
    const mobileDrawerContent = (
        <Box sx={{ width: 250 }}>
            {/* Navigation Items */}
            <React.Fragment>
                <br/>
                <br/>
                <br/>
                <ListItemButton
                    component={Link}
                    to="/"
                    sx={sidebarStyles}
                    onClick={() => setMobileDrawerOpen(false)}
                >
                    <ListItemIcon sx={iconStyles}>
                        <HomeIcon />
                    </ListItemIcon>
                    <ListItemText primary="Home" />
                </ListItemButton>

                <ListItemButton
                    component={Link}
                    to="/Student/subjects"
                    sx={sidebarStyles}
                    onClick={() => setMobileDrawerOpen(false)}
                >
                    <ListItemIcon sx={iconStyles}>
                        <AssignmentIcon />
                    </ListItemIcon>
                    <ListItemText primary="Class" />
                </ListItemButton>

                <ListItemButton
                    component={Link}
                    to="/Student/attendance"
                    sx={sidebarStyles}
                    onClick={() => setMobileDrawerOpen(false)}
                >
                    <ListItemIcon sx={iconStyles}>
                        <ClassOutlinedIcon />
                    </ListItemIcon>
                    <ListItemText primary="Attendance" />
                </ListItemButton>

                <ListItemButton
                    component={Link}
                    to="/Student/marks"
                    sx={sidebarStyles}
                    onClick={() => setMobileDrawerOpen(false)}
                >
                    <ListItemIcon sx={iconStyles}>
                        <GradeIcon />
                    </ListItemIcon>
                    <ListItemText primary="Grade Report" />
                </ListItemButton>

                <ListItemButton
                    component={Link}
                    to="/Student/timetable"
                    sx={sidebarStyles}
                    onClick={() => setMobileDrawerOpen(false)}
                >
                    <ListItemIcon sx={iconStyles}>
                        <ScheduleIcon />
                    </ListItemIcon>
                    <ListItemText primary="Timetable" />
                </ListItemButton>

                <ListItemButton
                    component={Link}
                    to="/Student/fees"
                    sx={sidebarStyles}
                    onClick={() => setMobileDrawerOpen(false)}
                >
                    <ListItemIcon sx={iconStyles}>
                        <AccountBalanceWalletIcon />
                    </ListItemIcon>
                    <ListItemText primary="Fees" />
                </ListItemButton>

                <ListItemButton
                    component={Link}
                    to="/Student/complain"
                    sx={sidebarStyles}
                    onClick={() => setMobileDrawerOpen(false)}
                >
                    <ListItemIcon sx={iconStyles}>
                        <AnnouncementOutlinedIcon />
                    </ListItemIcon>
                    <ListItemText primary="Complain" />
                </ListItemButton>
            </React.Fragment>

            <Divider sx={{ backgroundColor: '#333', my: 1 }} />

            <React.Fragment>
                <ListItemButton
                    component={Link}
                    to="/Student/profile"
                    sx={sidebarStyles}
                    onClick={() => setMobileDrawerOpen(false)}
                >
                    <ListItemIcon sx={iconStyles}>
                        <AccountCircleOutlinedIcon />
                    </ListItemIcon>
                    <ListItemText primary="Profile" />
                </ListItemButton>

                <ListItemButton
                    component={Link}
                    to="/logout"
                    sx={sidebarStyles}
                    onClick={() => setMobileDrawerOpen(false)}
                >
                    <ListItemIcon sx={iconStyles}>
                        <ExitToAppIcon />
                    </ListItemIcon>
                    <ListItemText primary="Logout" />
                </ListItemButton>
            </React.Fragment>
        </Box>
    );

    // For mobile view - only return the toggle button
    if (isMobile) {
        return (
            <>
                {/* Mobile Toggle Button - White when drawer is open, Black when closed */}
                <IconButton
                    onClick={handleDrawerToggle}
                    sx={{
                        color: mobileDrawerOpen ? 'white' : 'black',
                       
                        '&:hover': {
                          
                        },
                        border: mobileDrawerOpen ? '1px solid white' : '1px solid transparent',
                        transition: 'all 0.3s ease'
                    }}
                >
                    <MenuIcon />
                </IconButton>

                {/* Mobile Drawer */}
                <Drawer
                    variant="temporary"
                    open={mobileDrawerOpen}
                    onClose={handleDrawerToggle}
                    ModalProps={{
                        keepMounted: true,
                    }}
                    sx={{
                        display: { xs: 'block', md: 'none' },
                        '& .MuiDrawer-paper': { 
                            boxSizing: 'border-box',
                            width: 250,
                            backgroundColor: 'black',
                            color: 'white'
                        },
                    }}
                >
                    {mobileDrawerContent}
                </Drawer>
            </>
        );
    }

    // For desktop view - return the regular sidebar
    return (
        <>
            {/* Navigation Items */}
            <React.Fragment>
                <ListItemButton
                    component={Link}
                    to="/"
                    sx={sidebarStyles}
                >
                    <ListItemIcon sx={iconStyles}>
                        <HomeIcon />
                    </ListItemIcon>
                    {open && <ListItemText primary="Home" />}
                </ListItemButton>

                <ListItemButton
                    component={Link}
                    to="/Student/subjects"
                    sx={sidebarStyles}
                >
                    <ListItemIcon sx={iconStyles}>
                        <AssignmentIcon />
                    </ListItemIcon>
                    {open && <ListItemText primary="Class" />}
                </ListItemButton>

                <ListItemButton
                    component={Link}
                    to="/Student/attendance"
                    sx={sidebarStyles}
                >
                    <ListItemIcon sx={iconStyles}>
                        <ClassOutlinedIcon />
                    </ListItemIcon>
                    {open && <ListItemText primary="Attendance" />}
                </ListItemButton>

                <ListItemButton
                    component={Link}
                    to="/Student/marks"
                    sx={sidebarStyles}
                >
                    <ListItemIcon sx={iconStyles}>
                        <GradeIcon />
                    </ListItemIcon>
                    {open && <ListItemText primary="Grade Report" />}
                </ListItemButton>

                <ListItemButton
                    component={Link}
                    to="/Student/timetable"
                    sx={sidebarStyles}
                >
                    <ListItemIcon sx={iconStyles}>
                        <ScheduleIcon />
                    </ListItemIcon>
                    {open && <ListItemText primary="Timetable" />}
                </ListItemButton>

                <ListItemButton
                    component={Link}
                    to="/Student/fees"
                    sx={sidebarStyles}
                >
                    <ListItemIcon sx={iconStyles}>
                        <AccountBalanceWalletIcon />
                    </ListItemIcon>
                    {open && <ListItemText primary="Fees" />}
                </ListItemButton>

                <ListItemButton
                    component={Link}
                    to="/Student/complain"
                    sx={sidebarStyles}
                >
                    <ListItemIcon sx={iconStyles}>
                        <AnnouncementOutlinedIcon />
                    </ListItemIcon>
                    {open && <ListItemText primary="Complain" />}
                </ListItemButton>
            </React.Fragment>

            <Divider sx={{ backgroundColor: '#333', my: 1 }} />

            <React.Fragment>
                <ListItemButton
                    component={Link}
                    to="/Student/profile"
                    sx={sidebarStyles}
                >
                    <ListItemIcon sx={iconStyles}>
                        <AccountCircleOutlinedIcon />
                    </ListItemIcon>
                    {open && <ListItemText primary="Profile" />}
                </ListItemButton>

                <ListItemButton
                    component={Link}
                    to="/logout"
                    sx={sidebarStyles}
                >
                    <ListItemIcon sx={iconStyles}>
                        <ExitToAppIcon />
                    </ListItemIcon>
                    {open && <ListItemText primary="Logout" />}
                </ListItemButton>
            </React.Fragment>
        </>
    );
}

export default StudentSideBar;