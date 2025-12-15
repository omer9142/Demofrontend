import React, { useEffect, useState } from "react";
import {
  Button,
  TextField,
  Grid,
  Box,
  Typography,
  CircularProgress,
  Card,
  CardContent,
  Paper,
  IconButton,
  Container,
  Alert,
  useTheme,
  alpha
} from "@mui/material";
import { useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { addStuff } from '../../../redux/userRelated/userHandle';
import { underControl } from '../../../redux/userRelated/userSlice';
import Popup from '../../../components/Popup';
import {
  AddCircleOutline,
  RemoveCircleOutline,
  Save,
  Subject as SubjectIcon,
  Code,
  Schedule
} from '@mui/icons-material';

const SubjectForm = () => {
    const [subjects, setSubjects] = useState([{ subName: "", subCode: "", sessions: "" }]);

    const dispatch = useDispatch()
    const navigate = useNavigate()
    const params = useParams()
    const theme = useTheme()

    const userState = useSelector(state => state.user);
    const { status, currentUser, response, error } = userState;

    const sclassName = params.id
    const adminID = currentUser._id
    const address = "Subject"

    const [showPopup, setShowPopup] = useState(false);
    const [message, setMessage] = useState("");
    const [loader, setLoader] = useState(false)

    const handleSubjectNameChange = (index) => (event) => {
        const value = event.target.value;
        const newSubjects = [...subjects];
        // Capitalize only the first letter
        newSubjects[index].subName = value.charAt(0).toUpperCase() + value.slice(1);
        setSubjects(newSubjects);
    };

    const handleSubjectCodeChange = (index) => (event) => {
        const newSubjects = [...subjects];
        newSubjects[index].subCode = event.target.value.toUpperCase();
        setSubjects(newSubjects);
    };

    const handleSessionsChange = (index) => (event) => {
        const newSubjects = [...subjects];
        newSubjects[index].sessions = event.target.value || 0;
        setSubjects(newSubjects);
    };

    const handleAddSubject = () => {
        setSubjects([...subjects, { subName: "", subCode: "", sessions: "" }]);
    };

    const handleRemoveSubject = (index) => () => {
        const newSubjects = [...subjects];
        newSubjects.splice(index, 1);
        setSubjects(newSubjects);
    };

    const fields = {
        sclassName,
        subjects: subjects.map((subject) => ({
            subName: subject.subName,
            subCode: subject.subCode,
            sessions: subject.sessions,
        })),
        adminID,
    };

    const submitHandler = (event) => {
        event.preventDefault();
        setLoader(true)
        dispatch(addStuff(fields, address))
    };

    useEffect(() => {
        if (status === 'added') {
            navigate("/Admin/subjects");
            dispatch(underControl())
            setLoader(false)
        }
        else if (status === 'failed') {
            setMessage(response)
            setShowPopup(true)
            setLoader(false)
        }
        else if (status === 'error') {
            setMessage("Network Error")
            setShowPopup(true)
            setLoader(false)
        }
    }, [status, navigate, error, response, dispatch]);

    return (
        <Container maxWidth="lg" sx={{ py: 4 }}>
            {/* Header Section */}
            <Card 
                sx={{ 
                    mb: 4, 
                    background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`,
                    color: "white",
                    boxShadow: theme.shadows[8]
                }}
            >
                <CardContent sx={{ p: 4 }}>
                    <Box display="flex" alignItems="center" gap={2}>
                        <SubjectIcon sx={{ fontSize: 40 }} />
                        <Box>
                            <Typography variant="h4" fontWeight="bold" gutterBottom>
                                Add New Subjects
                            </Typography>
                            <Typography variant="h6" sx={{ opacity: 0.9 }}>
                                Create subjects for your class
                            </Typography>
                        </Box>
                    </Box>
                </CardContent>
            </Card>

            <form onSubmit={submitHandler}>
                <Card sx={{ boxShadow: theme.shadows[3], borderRadius: 3 }}>
                    <CardContent sx={{ p: 4 }}>
                        {/* Subjects List */}
                        {subjects.map((subject, index) => (
                            <Paper 
                                key={index}
                                elevation={2}
                                sx={{ 
                                    p: 3, 
                                    mb: 3, 
                                    borderRadius: 2,
                                    border: `1px solid ${alpha(theme.palette.primary.main, 0.1)}`,
                                    backgroundColor: alpha(theme.palette.background.paper, 0.5)
                                }}
                            >
                                <Box display="flex" alignItems="center" mb={2}>
                                    <Typography 
                                        variant="h6" 
                                        color="primary" 
                                        fontWeight="bold"
                                        sx={{ display: 'flex', alignItems: 'center', gap: 1 }}
                                    >
                                        <SubjectIcon />
                                        Subject {index + 1}
                                    </Typography>
                                    {index > 0 && (
                                        <IconButton
                                            color="error"
                                            onClick={handleRemoveSubject(index)}
                                            sx={{ ml: 'auto' }}
                                        >
                                            <RemoveCircleOutline />
                                        </IconButton>
                                    )}
                                </Box>

                                <Grid container spacing={3}>
                                    <Grid item xs={12} md={4}>
                                        <TextField
                                            fullWidth
                                            label="Subject Name"
                                            variant="outlined"
                                            value={subject.subName}
                                            onChange={handleSubjectNameChange(index)}
                                            sx={styles.inputField}
                                            required
                                            InputProps={{
                                                startAdornment: (
                                                    <SubjectIcon 
                                                        sx={{ 
                                                            color: theme.palette.primary.main, 
                                                            mr: 1 
                                                        }} 
                                                    />
                                                ),
                                            }}
                                            placeholder="e.g., Mathematics"
                                        />
                                    </Grid>
                                    <Grid item xs={12} md={4}>
                                        <TextField
                                            fullWidth
                                            label="Subject Code"
                                            variant="outlined"
                                            value={subject.subCode}
                                            onChange={handleSubjectCodeChange(index)}
                                            sx={styles.inputField}
                                            required
                                            InputProps={{
                                                startAdornment: (
                                                    <Code 
                                                        sx={{ 
                                                            color: theme.palette.secondary.main, 
                                                            mr: 1 
                                                        }} 
                                                    />
                                                ),
                                            }}
                                            placeholder="e.g., 1221"
                                        />
                                    </Grid>
                                    <Grid item xs={12} md={4}>
                                        <TextField
                                            fullWidth
                                            label="Session"
                                            variant="outlined"
                                            type="number"
                                            inputProps={{ min: 0 }}
                                            value={subject.sessions}
                                            onChange={handleSessionsChange(index)}
                                            sx={styles.inputField}
                                            required
                                            InputProps={{
                                                startAdornment: (
                                                    <Schedule 
                                                        sx={{ 
                                                            color: theme.palette.info.main, 
                                                            mr: 1 
                                                        }} 
                                                    />
                                                ),
                                            }}
                                            placeholder="e.g., 2025"
                                        />
                                    </Grid>
                                </Grid>
                            </Paper>
                        ))}

                        {/* Add Subject Button */}
                        <Box display="flex" justifyContent="center" mb={4}>
                            <Button
                                variant="outlined"
                                color="primary"
                                onClick={handleAddSubject}
                                startIcon={<AddCircleOutline />}
                                sx={{
                                    py: 1.5,
                                    px: 4,
                                    borderRadius: 3,
                                    borderWidth: 2,
                                    '&:hover': {
                                        borderWidth: 2,
                                        backgroundColor: alpha(theme.palette.primary.main, 0.1)
                                    }
                                }}
                            >
                                Add Another Subject
                            </Button>
                        </Box>

                        {/* Action Buttons */}
                        <Box display="flex" gap={2} justifyContent="flex-end" flexWrap="wrap">
                            <Button 
                                variant="outlined" 
                                color="secondary"
                                onClick={() => navigate("/Admin/subjects")}
                                sx={{ 
                                    px: 4, 
                                    py: 1.5,
                                    borderRadius: 2,
                                    fontWeight: 'bold'
                                }}
                            >
                                Cancel
                            </Button>
                            <Button 
                                variant="contained" 
                                color="primary" 
                                type="submit" 
                                disabled={loader}
                                startIcon={loader ? <CircularProgress size={20} /> : <Save />}
                                sx={{ 
                                    px: 4, 
                                    py: 1.5,
                                    borderRadius: 2,
                                    fontWeight: 'bold',
                                    background: `linear-gradient(45deg, ${theme.palette.primary.main} 30%, ${theme.palette.primary.dark} 90%)`,
                                    boxShadow: theme.shadows[4],
                                    '&:hover': {
                                        boxShadow: theme.shadows[8],
                                    }
                                }}
                            >
                                {loader ? "Saving..." : "Save All Subjects"}
                            </Button>
                        </Box>

                        {/* Info Alert */}
                        <Alert 
                            severity="info" 
                            sx={{ 
                                mt: 3,
                                borderRadius: 2,
                                backgroundColor: alpha(theme.palette.info.main, 0.1)
                            }}
                        >
                            <Typography variant="body2">
                                <strong>Tip:</strong> Subject codes are automatically converted to uppercase. 
                                Each subject will be available for assignment to teachers.
                            </Typography>
                        </Alert>
                    </CardContent>
                </Card>
            </form>

            <Popup message={message} setShowPopup={setShowPopup} showPopup={showPopup} />
        </Container>
    );
}

export default SubjectForm

const styles = {
    inputField: {
        '& .MuiInputLabel-root': {
            fontWeight: 'bold',
            color: '#666',
        },
        '& .MuiOutlinedInput-root': {
            borderRadius: 2,
            '&:hover fieldset': {
                borderColor: 'primary.main',
            },
            '&.Mui-focused fieldset': {
                borderColor: 'primary.main',
                borderWidth: 2,
            },
        },
        '& .MuiOutlinedInput-input': {
            padding: '12px 14px',
        },
    },
};