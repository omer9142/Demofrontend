// src/pages/finance/FinanceDashboard.js
import { CssBaseline, Box, Toolbar, IconButton, useTheme, useMediaQuery } from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import { Navigate, Route, Routes } from 'react-router-dom';
import Logout from '../Logout';
import AccountMenu from '../../components/FinanceAccountMenu';
import { AppBar } from '../../components/styles';
import FinanceHome from './FinanceHome';
import FinanceProfile from './FinanceProfile'; // Import the new component
import ScrollWrapper from '../../components/ScrollWrapper';
import FinanceAccountMenu from '../../components/FinanceAccountMenu';

const FinanceDashboard = () => {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('md'));

    return (
        <>
            <Box sx={{ display: 'flex', borderRadius: '10px', overflow: 'hidden' }}>
                <CssBaseline />

                {/* Navbar */}
                <AppBar
                    position="fixed"
                    sx={{
                        backgroundColor: '#F5F4F9',
                        color: 'black',
                        zIndex: 1200,
                        width: '100%',
                    }}
                >
                    <Toolbar sx={{ pr: '24px' }}>
                        {isMobile && (
                            <IconButton
                                edge="start"
                                sx={{
                                    color: 'black',
                                    mr: 2,
                                }}
                            >
                                <MenuIcon />
                            </IconButton>
                        )}
                        <Box sx={{ flexGrow: 1 }} />
                        <FinanceAccountMenu/>
                    </Toolbar>
                </AppBar>

                {/* Main Content */}
                <Box
                    component="main"
                    sx={{
                        ...styles.boxStyled,
                        width: '100%',
                        transition: 'width 0.3s ease',
                    }}
                >
                    <Toolbar />
                     <ScrollWrapper sx={{ flex: 1, backgroundColor: '#f5f5f5' }}>
                    <Routes>
                        <Route path="/" element={<FinanceHome />} />
                        <Route path="/Finance/dashboard" element={<FinanceHome />} />
                        <Route path="/Finance/profile" element={<FinanceProfile />} /> {/* Add profile route */}
                        <Route path="/logout" element={<Logout />} />
                        <Route path="*" element={<Navigate to="/Finance/dashboard" />} />
                    </Routes>
                    </ScrollWrapper>
                </Box>
            </Box>
        </>
    );
};

export default FinanceDashboard;

const styles = {
    boxStyled: {
        backgroundColor: '#ffffff',
        flexGrow: 1,
        height: '100vh',
        overflow: 'auto',
        paddingTop: '64px',
    },
};