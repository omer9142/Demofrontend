import { CssBaseline, Box, Toolbar, IconButton, useTheme, useMediaQuery } from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import { Navigate, Route, Routes } from 'react-router-dom';
import Logout from '../Logout';
import AccountMenu from '../../components/AccountMenu';
import { AppBar } from '../../components/styles';
import FinanceHome from './FinanceHome';
import ScrollWrapper from '../../components/ScrollWrapper';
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
                        <AccountMenu />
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
