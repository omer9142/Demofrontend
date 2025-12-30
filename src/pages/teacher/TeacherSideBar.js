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
import { useNavigate, useLocation } from 'react-router-dom';
import MenuIcon from '@mui/icons-material/Menu';

import HomeIcon from '@mui/icons-material/Home';
import ExitToAppIcon from "@mui/icons-material/ExitToApp";
import AccountCircleOutlinedIcon from "@mui/icons-material/AccountCircleOutlined";
import AnnouncementOutlinedIcon from '@mui/icons-material/AnnouncementOutlined';
import ClassOutlinedIcon from '@mui/icons-material/ClassOutlined';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ScheduleIcon from '@mui/icons-material/Schedule';
import GradeIcon from '@mui/icons-material/Grade';

import { useSelector } from 'react-redux';

const TeacherSideBar = ({ open }) => {
    const location = useLocation();
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('md'));
    const navigate = useNavigate();

    const { currentUser } = useSelector((state) => state.user);
    const [mobileDrawerOpen, setMobileDrawerOpen] = React.useState(false);

    const handleDrawerToggle = () => {
        setMobileDrawerOpen(!mobileDrawerOpen);
    };

    // Navigation handler function
    const handleNavigation = (path) => (e) => {
        e.preventDefault();
        navigate(path);
    };

    // ✅ handle class teacher presence (array or single)
    const isClassTeacher = currentUser?.classTeacherOf &&
      (Array.isArray(currentUser.classTeacherOf)
        ? currentUser.classTeacherOf.length > 0
        : Boolean(currentUser.classTeacherOf));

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

    // mobile drawer content
    const mobileDrawerContent = (
        <Box sx={{ width: 250 }}>
            <br />
            <br />
            <br />

            <ListItemButton
                onClick={handleNavigation("/")}
                sx={sidebarStyles}
            >
                <ListItemIcon sx={iconStyles}>
                    <HomeIcon />
                </ListItemIcon>
                <ListItemText primary="Home" />
            </ListItemButton>

            <ListItemButton
                onClick={handleNavigation("/Teacher/class")}
                sx={sidebarStyles}
            >
                <ListItemIcon sx={iconStyles}>
                    <ClassOutlinedIcon />
                </ListItemIcon>
                <ListItemText primary="Classes" />
            </ListItemButton>

            <ListItemButton
                onClick={handleNavigation("/Teacher/subjects")}
                sx={sidebarStyles}
            >
                <ListItemIcon sx={iconStyles}>
                    <MenuBookIcon />
                </ListItemIcon>
                <ListItemText primary="Subjects" />
            </ListItemButton>

            <ListItemButton
                onClick={handleNavigation("/Teacher/timetable")}
                sx={sidebarStyles}
            >
                <ListItemIcon sx={iconStyles}>
                    <ScheduleIcon />
                </ListItemIcon>
                <ListItemText primary="Timetable" />
            </ListItemButton>

            {isClassTeacher && (
                <ListItemButton
                    onClick={handleNavigation("/Teacher/attendance")}
                    sx={sidebarStyles}
                >
                    <ListItemIcon sx={iconStyles}>
                        <CheckCircleOutlineIcon />
                    </ListItemIcon>
                    <ListItemText primary="Attendance" />
                </ListItemButton>
            )}

            <ListItemButton
                onClick={handleNavigation("/Teacher/marks")}
                sx={sidebarStyles}
            >
                <ListItemIcon sx={iconStyles}>
                    <GradeIcon />
                </ListItemIcon>
                <ListItemText primary="Marks" />
            </ListItemButton>

            <ListItemButton
                onClick={handleNavigation("/Teacher/notices")}
                sx={sidebarStyles}
            >
                <ListItemIcon sx={iconStyles}>
                    <AnnouncementOutlinedIcon />
                </ListItemIcon>
                <ListItemText primary="Notices" />
            </ListItemButton>

            <Divider sx={{ backgroundColor: '#333', my: 1 }} />

            <ListItemButton
                onClick={handleNavigation("/Teacher/profile")}
                sx={sidebarStyles}
            >
                <ListItemIcon sx={iconStyles}>
                    <AccountCircleOutlinedIcon />
                </ListItemIcon>
                <ListItemText primary="Profile" />
            </ListItemButton>

            <ListItemButton
                onClick={handleNavigation("/logout")}
                sx={sidebarStyles}
            >
                <ListItemIcon sx={iconStyles}>
                    <ExitToAppIcon />
                </ListItemIcon>
                <ListItemText primary="Logout" />
            </ListItemButton>
        </Box>
    );

    // mobile: only show toggle button + temporary drawer
    if (isMobile) {
        return (
            <>
                <IconButton
                    onClick={handleDrawerToggle}
                    sx={{
                        color: mobileDrawerOpen ? 'white' : 'black',
                        border: mobileDrawerOpen ? '1px solid white' : '1px solid transparent',
                        transition: 'all 0.3s ease'
                    }}
                >
                    <MenuIcon />
                </IconButton>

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

    // desktop: permanent (icon-only when open === false)
    return (
        <>
            <ListItemButton onClick={handleNavigation("/")} sx={sidebarStyles}>
                <ListItemIcon sx={iconStyles}><HomeIcon /></ListItemIcon>
                {open && <ListItemText primary="Home" />}
            </ListItemButton>

            <ListItemButton onClick={handleNavigation("/Teacher/class")} sx={sidebarStyles}>
                <ListItemIcon sx={iconStyles}><ClassOutlinedIcon /></ListItemIcon>
                {open && <ListItemText primary="Classes" />}
            </ListItemButton>

            <ListItemButton onClick={handleNavigation("/Teacher/subjects")} sx={sidebarStyles}>
                <ListItemIcon sx={iconStyles}><MenuBookIcon /></ListItemIcon>
                {open && <ListItemText primary="Subjects" />}
            </ListItemButton>

            <ListItemButton onClick={handleNavigation("/Teacher/timetable")} sx={sidebarStyles}>
                <ListItemIcon sx={iconStyles}><ScheduleIcon /></ListItemIcon>
                {open && <ListItemText primary="Timetable" />}
            </ListItemButton>

            {isClassTeacher && (
                <ListItemButton onClick={handleNavigation("/Teacher/attendance")} sx={sidebarStyles}>
                    <ListItemIcon sx={iconStyles}><CheckCircleOutlineIcon /></ListItemIcon>
                    {open && <ListItemText primary="Attendance" />}
                </ListItemButton>
            )}

            <ListItemButton onClick={handleNavigation("/Teacher/marks")} sx={sidebarStyles}>
                <ListItemIcon sx={iconStyles}><GradeIcon /></ListItemIcon>
                {open && <ListItemText primary="Marks" />}
            </ListItemButton>

            <ListItemButton onClick={handleNavigation("/Teacher/notices")} sx={sidebarStyles}>
                <ListItemIcon sx={iconStyles}><AnnouncementOutlinedIcon /></ListItemIcon>
                {open && <ListItemText primary="Notices" />}
            </ListItemButton>

            <Divider sx={{ backgroundColor: '#333', my: 1 }} />

            <ListItemButton onClick={handleNavigation("/Teacher/profile")} sx={sidebarStyles}>
                <ListItemIcon sx={iconStyles}><AccountCircleOutlinedIcon /></ListItemIcon>
                {open && <ListItemText primary="Profile" />}
            </ListItemButton>

            <ListItemButton onClick={handleNavigation("/logout")} sx={sidebarStyles}>
                <ListItemIcon sx={iconStyles}><ExitToAppIcon /></ListItemIcon>
                {open && <ListItemText primary="Logout" />}
            </ListItemButton>
        </>
    );
};

export default TeacherSideBar;