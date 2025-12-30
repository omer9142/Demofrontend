import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { 
  fetchMarksByTeacher, 
  addMarks, 
  updateMarks, 
  deleteMarks 
} from "../../redux/marksRelated/marksHandle";
import { getTeacherDetails } from "../../redux/teacherRelated/teacherHandle";
import { getClassStudents, getClassDetails } from "../../redux/sclassRelated/sclassHandle";
import {
  Box,
  Typography,
  TextField,
  Button,
  MenuItem,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Container,
  Card,
  CardContent,
  CircularProgress,
  FormControl,
  InputLabel,
  Select,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  Snackbar,
  Chip,
  useMediaQuery,
  useTheme,
  Grid,
  Stack,
  Paper,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  ListItemSecondaryAction,
  Divider,
} from "@mui/material";
import { Edit, Delete, Class as ClassIcon, Person } from "@mui/icons-material";
import ScrollToTop from '../../components/ScrollToTop';

const MarksPage = () => {
  const dispatch = useDispatch();
  const { marksList, loading, response, error } = useSelector((state) => state.marks);
  const { currentUser } = useSelector((state) => state.user);
  const { teacherDetails } = useSelector((state) => state.teacher);
  const { sclassStudents, classDetails } = useSelector((state) => state.sclass);

  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const isSmallMobile = useMediaQuery(theme.breakpoints.down('sm'));

  // Form state - removed studentId from here as it will be handled separately
  const [formData, setFormData] = useState({
    subjectId: "",
    assessmentType: "",
    topic: "",
    date: new Date().toISOString().split('T')[0], // Default to today
    obtainedMarks: "",
    totalMarks: "100", // Default to 100
  });

  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [teacherClasses, setTeacherClasses] = useState([]);
  const [selectedClassId, setSelectedClassId] = useState("");
  const [selectedClassName, setSelectedClassName] = useState("");
  const [fetchingData, setFetchingData] = useState(true);
  const [selectedStudent, setSelectedStudent] = useState(null);
  
  // State for edit functionality
  const [editingMark, setEditingMark] = useState(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [markToDelete, setMarkToDelete] = useState(null);
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });
  
  // Add state to track when we need to refresh
  const [shouldRefresh, setShouldRefresh] = useState(false);

  // Fetch teacher details to get subjects and classes
  useEffect(() => {
    if (currentUser?._id) {
      dispatch(getTeacherDetails(currentUser._id));
      dispatch(fetchMarksByTeacher(currentUser._id));
    }
  }, [currentUser, dispatch]);

  // Extract classes and subjects from teacherDetails
  useEffect(() => {
    if (teacherDetails) {
      // Get subjects taught by the teacher
      const teacherSubjects = teacherDetails.teachSubject || [];
      setSubjects(Array.isArray(teacherSubjects) ? teacherSubjects : [teacherSubjects]);

      // Get classes taught by the teacher
      const classes = teacherDetails.teachSclass || [];
      const normalizedClasses = Array.isArray(classes) ? classes : [classes];
      setTeacherClasses(normalizedClasses.filter(cls => cls));

      setFetchingData(false);
    }
  }, [teacherDetails]);

  // Fetch students when a class is selected
  useEffect(() => {
    if (selectedClassId) {
      dispatch(getClassStudents(selectedClassId));
      dispatch(getClassDetails(selectedClassId));
    }
  }, [dispatch, selectedClassId]);

  // Update students list when class students are fetched
  useEffect(() => {
    if (sclassStudents && selectedClassId) {
      const studentList = Array.isArray(sclassStudents) ? sclassStudents : [sclassStudents];
      setStudents(studentList);
      
      // Auto-select the first student if none is selected
      if (studentList.length > 0 && !selectedStudent) {
        setSelectedStudent(studentList[0]);
      }
    }
  }, [sclassStudents, selectedClassId]);

  // Update selected class name when class details are fetched
  useEffect(() => {
    if (classDetails && selectedClassId) {
      setSelectedClassName(classDetails.sclassName || "Selected Class");
    }
  }, [classDetails, selectedClassId]);

  // Auto-refresh logic
  useEffect(() => {
    if (response && currentUser?._id) {
      console.log('✅ Marks operation successful, refreshing data...');
      setSnackbar({ open: true, message: response, severity: "success" });
      
      // Refresh marks list immediately after successful operation
      setTimeout(() => {
        dispatch(fetchMarksByTeacher(currentUser._id));
      }, 100);
    }
    
    if (error) {
      console.log('❌ Marks operation failed:', error);
      setSnackbar({ open: true, message: error, severity: "error" });
    }
  }, [response, error, dispatch, currentUser]);

  // Additional effect to handle manual refresh trigger
  useEffect(() => {
    if (shouldRefresh && currentUser?._id) {
      console.log('🔄 Manual refresh triggered...');
      dispatch(fetchMarksByTeacher(currentUser._id));
      setShouldRefresh(false);
    }
  }, [shouldRefresh, dispatch, currentUser]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleClassChange = (e) => {
    const classId = e.target.value;
    setSelectedClassId(classId);
    setSelectedStudent(null); // Reset selected student when class changes
    
    // Find and set the class name immediately
    const selectedClass = teacherClasses.find(cls => {
      const clsId = typeof cls === 'string' ? cls : cls._id;
      return clsId === classId;
    });
    
    if (selectedClass) {
      const className = typeof selectedClass === 'string' ? selectedClass : selectedClass.sclassName;
      setSelectedClassName(className || "Selected Class");
    } else {
      setSelectedClassName("");
    }
  };

  const handleStudentSelect = (student) => {
    setSelectedStudent(student);
    // Clear only the obtained marks when switching students
    setFormData(prev => ({
      ...prev,
      obtainedMarks: "",
    }));
  };

  // Enhanced handleSubmit - Only reset obtained marks
  const handleSubmit = async () => {
    if (!selectedStudent || !formData.subjectId) {
      setSnackbar({ open: true, message: "Please select both student and subject", severity: "warning" });
      return;
    }

    const submitData = {
      teacherId: currentUser._id,
      studentId: selectedStudent._id,
      ...formData
    };

    console.log('📝 Adding marks...', submitData);
    
    try {
      // Dispatch the add marks action
      await dispatch(addMarks(submitData));
      
      // Only reset obtained marks, keep other fields
      setFormData(prev => ({
        ...prev,
        obtainedMarks: "",
      }));
      
      // Trigger refresh after a short delay
      setTimeout(() => {
        setShouldRefresh(true);
      }, 500);
      
    } catch (error) {
      console.error('Error adding marks:', error);
      setSnackbar({ open: true, message: "Error adding marks", severity: "error" });
    }
  };

  // Edit functionality
  const handleEditClick = (mark) => {
    setEditingMark(mark);
    setFormData({
      subjectId: mark.subjectId._id || mark.subjectId,
      assessmentType: mark.assessmentType,
      topic: mark.topic,
      date: mark.date ? new Date(mark.date).toISOString().split('T')[0] : "",
      obtainedMarks: mark.obtainedMarks,
      totalMarks: mark.totalMarks,
    });
    // Set the student for this mark
    setSelectedStudent(mark.studentId);
    setEditDialogOpen(true);
  };

  const handleUpdateSubmit = async () => {
    if (!selectedStudent || !formData.subjectId) {
      setSnackbar({ open: true, message: "Please select both student and subject", severity: "warning" });
      return;
    }

    console.log('✏️ Updating marks...', formData);
    
    try {
      await dispatch(updateMarks(editingMark._id, {
        studentId: selectedStudent._id,
        ...formData
      }));
      setEditDialogOpen(false);
      setEditingMark(null);
      
      // Reset form completely for edit mode
      setFormData({
        subjectId: "",
        assessmentType: "",
        topic: "",
        date: new Date().toISOString().split('T')[0],
        obtainedMarks: "",
        totalMarks: "100",
      });
      
      // Trigger refresh after a short delay
      setTimeout(() => {
        setShouldRefresh(true);
      }, 500);
      
    } catch (error) {
      console.error('Error updating marks:', error);
      setSnackbar({ open: true, message: "Error updating marks", severity: "error" });
    }
  };

  // Delete functionality
  const handleDeleteClick = (mark) => {
    setMarkToDelete(mark);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    console.log('🗑️ Deleting marks...', markToDelete._id);
    
    try {
      await dispatch(deleteMarks(markToDelete._id));
      setDeleteDialogOpen(false);
      setMarkToDelete(null);
      
      // Trigger refresh after a short delay
      setTimeout(() => {
        setShouldRefresh(true);
      }, 500);
      
    } catch (error) {
      console.error('Error deleting marks:', error);
      setSnackbar({ open: true, message: "Error deleting marks", severity: "error" });
    }
  };

  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  // Mobile-friendly card component for marks
  const MobileMarksCard = ({ mark }) => {
    const percentage = ((mark.obtainedMarks / mark.totalMarks) * 100).toFixed(1);
    const isGoodScore = percentage >= 50;

    return (
      <Paper 
        elevation={1} 
        sx={{ 
          p: 2, 
          mb: 2, 
          border: `1px solid ${theme.palette.divider}`,
          borderRadius: 2,
          backgroundColor: '#ffffff'
        }}
      >
        <Stack spacing={1.5}>
          {/* Header with Student and Actions */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 'bold', color: theme.palette.text.primary }}>
                {mark.studentId?.name || 'N/A'}
              </Typography>
              <Typography variant="body2" sx={{ color: theme.palette.text.secondary }}>
                {mark.studentId?.sclassName?.sclassName || 'N/A'} • {mark.subjectId?.subName || 'N/A'}
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', gap: 0.5 }}>
              <IconButton 
                size="small"
                onClick={() => handleEditClick(mark)}
                disabled={loading}
                sx={{ color: theme.palette.primary.main }}
              >
                <Edit fontSize="small" />
              </IconButton>
              <IconButton 
                size="small"
                onClick={() => handleDeleteClick(mark)}
                disabled={loading}
                sx={{ color: theme.palette.error.main }}
              >
                <Delete fontSize="small" />
              </IconButton>
            </Box>
          </Box>

          {/* Assessment Details */}
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
            <Typography variant="body2">
              <strong>Type:</strong> {mark.assessmentType}
            </Typography>
            <Typography variant="body2">
              <strong>Topic:</strong> {mark.topic || 'N/A'}
            </Typography>
          </Box>

          {/* Date and Marks */}
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
            <Typography variant="body2">
              <strong>Date:</strong> {mark.date ? new Date(mark.date).toLocaleDateString() : 'N/A'}
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
              <strong>Marks:</strong> {mark.obtainedMarks} / {mark.totalMarks}
            </Typography>
          </Box>

          {/* Percentage */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pt: 1, borderTop: `1px solid ${theme.palette.divider}` }}>
            <Typography variant="body2">
              <strong>Percentage:</strong>
            </Typography>
            <Chip 
              label={`${percentage}%`}
              size="small"
              color={isGoodScore ? "success" : "error"}
              variant="outlined"
              sx={{ fontWeight: 'bold', minWidth: 60 }}
            />
          </Box>
        </Stack>
      </Paper>
    );
  };

  // Desktop table view
  const DesktopMarksTable = () => (
    <Table>
      <TableHead>
        <TableRow sx={{ backgroundColor: '#f5f5f5' }}>
          <TableCell sx={{ color: theme.palette.text.primary, fontWeight: 'bold' }}>Student</TableCell>
          <TableCell sx={{ color: theme.palette.text.primary, fontWeight: 'bold' }}>Class</TableCell>
          <TableCell sx={{ color: theme.palette.text.primary, fontWeight: 'bold' }}>Subject</TableCell>
          <TableCell sx={{ color: theme.palette.text.primary, fontWeight: 'bold' }}>Type</TableCell>
          <TableCell sx={{ color: theme.palette.text.primary, fontWeight: 'bold' }}>Topic</TableCell>
          <TableCell sx={{ color: theme.palette.text.primary, fontWeight: 'bold' }}>Date</TableCell>
          <TableCell sx={{ color: theme.palette.text.primary, fontWeight: 'bold' }}>Marks</TableCell>
          <TableCell sx={{ color: theme.palette.text.primary, fontWeight: 'bold' }}>Percentage</TableCell>
          <TableCell sx={{ color: theme.palette.text.primary, fontWeight: 'bold' }}>Actions</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {marksList.length === 0 ? (
          <TableRow>
            <TableCell colSpan={9} sx={{ color: theme.palette.text.secondary, textAlign: 'center', py: 4 }}>
              No marks records found. Add some marks to get started.
            </TableCell>
          </TableRow>
        ) : (
          marksList.map((mark) => {
            const percentage = ((mark.obtainedMarks / mark.totalMarks) * 100).toFixed(1);
            return (
              <TableRow 
                key={mark._id}
                sx={{ 
                  '&:hover': { backgroundColor: '#f9f9f9' },
                  transition: 'background-color 0.2s ease'
                }}
              >
                <TableCell sx={{ color: theme.palette.text.primary, fontWeight: '500' }}>
                  {mark.studentId?.name || 'N/A'}
                </TableCell>
                <TableCell sx={{ color: theme.palette.text.primary }}>
                  {mark.studentId?.sclassName?.sclassName || 'N/A'}
                </TableCell>
                <TableCell sx={{ color: theme.palette.text.primary }}>{mark.subjectId?.subName || 'N/A'}</TableCell>
                <TableCell sx={{ color: theme.palette.text.primary }}>{mark.assessmentType}</TableCell>
                <TableCell sx={{ color: theme.palette.text.primary }}>{mark.topic}</TableCell>
                <TableCell sx={{ color: theme.palette.text.primary }}>
                  {mark.date ? new Date(mark.date).toLocaleDateString() : 'N/A'}
                </TableCell>
                <TableCell sx={{ color: theme.palette.text.primary, fontWeight: 'bold' }}>
                  {mark.obtainedMarks} / {mark.totalMarks}
                </TableCell>
                <TableCell sx={{ color: percentage >= 50 ? '#2e7d32' : '#d32f2f', fontWeight: 'bold' }}>
                  {percentage}%
                </TableCell>
                <TableCell>
                  <Box sx={{ display: 'flex', gap: 1 }}>
                    <IconButton 
                      onClick={() => handleEditClick(mark)}
                      disabled={loading}
                      sx={{ color: theme.palette.primary.main, '&:hover': { backgroundColor: '#e3f2fd' } }}
                    >
                      <Edit />
                    </IconButton>
                    <IconButton 
                      onClick={() => handleDeleteClick(mark)}
                      disabled={loading}
                      sx={{ color: theme.palette.error.main, '&:hover': { backgroundColor: '#ffebee' } }}
                    >
                      <Delete />
                    </IconButton>
                  </Box>
                </TableCell>
              </TableRow>
            );
          })
        )}
      </TableBody>
    </Table>
  );

  // Light mode with black accents theme
  const customTheme = {
    primary: '#1976d2',
    secondary: '#dc004e',
    accent: '#1a1a1a',
    background: '#fafafa',
    surface: '#ffffff',
    text: '#1a1a1a',
    textSecondary: '#666666',
    border: '#e0e0e0',
  };

  if (fetchingData) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
        <CircularProgress />
        <Typography sx={{ ml: 2 }}>Loading teacher data...</Typography>
      </Box>
    );
  }

  return (
    <>
      <ScrollToTop />
      <Box sx={{ backgroundColor: customTheme.background, minHeight: '100vh', py: 4 }}>
        <Container maxWidth="lg" sx={{ width: '90%' }}>
          {/* Header */}
          <Typography 
            variant="h4" 
            mb={4} 
            sx={{ 
              color: customTheme.accent,
              fontWeight: 'bold',
              textAlign: 'center',
              borderBottom: `2px solid ${customTheme.accent}`,
              pb: 1,
              fontSize: { xs: '1.75rem', md: '2.125rem' }
            }}
          >
            Marks Management
          </Typography>

          {/* Main Content Grid */}
          <Grid container spacing={3}>
            {/* Left Side: Student List (only show if class is selected) */}
            {selectedClassId && (
              <Grid item xs={12} md={4} lg={3}>
                <Card 
                  sx={{ 
                    backgroundColor: customTheme.surface,
                    borderRadius: 2,
                    boxShadow: '0 2px 12px rgba(0,0,0,0.1)',
                    border: `1px solid ${customTheme.border}`,
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column'
                  }}
                >
                  <CardContent sx={{ p: 2, flex: 1 }}>
                    <Typography 
                      variant="h6" 
                      sx={{ 
                        color: customTheme.accent,
                        fontWeight: '600',
                        mb: 2,
                        fontSize: '1.1rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1
                      }}
                    >
                      <Person fontSize="small" />
                      Students ({students.length})
                    </Typography>
                    
                    <Box sx={{ height: '400px', overflow: 'auto' }}>
                      <List sx={{ p: 0 }}>
                        {students.length > 0 ? (
                          students.map((student) => (
                            <React.Fragment key={student._id}>
                              <ListItem 
                                disablePadding
                                sx={{ mb: 0.5 }}
                              >
                                <ListItemButton
                                  selected={selectedStudent?._id === student._id}
                                  onClick={() => handleStudentSelect(student)}
                                  sx={{
                                    borderRadius: 1,
                                    '&.Mui-selected': {
                                      backgroundColor: '#e3f2fd',
                                      '&:hover': {
                                        backgroundColor: '#bbdefb',
                                      }
                                    }
                                  }}
                                >
                                  <ListItemText 
                                    primary={
                                      <Typography variant="body2" sx={{ fontWeight: '500' }}>
                                        {student.name}
                                      </Typography>
                                    }
                                    secondary={
                                      <Typography variant="caption" sx={{ color: customTheme.textSecondary }}>
                                        Roll: {student.rollNum || 'N/A'}
                                      </Typography>
                                    }
                                  />
                                  {selectedStudent?._id === student._id && (
                                    <Chip 
                                      label="Selected" 
                                      size="small" 
                                      color="primary"
                                      variant="outlined"
                                      sx={{ ml: 1, fontSize: '0.7rem', height: 20 }}
                                    />
                                  )}
                                </ListItemButton>
                              </ListItem>
                              <Divider sx={{ my: 0.5 }} />
                            </React.Fragment>
                          ))
                        ) : (
                          <Typography 
                            variant="body2" 
                            sx={{ 
                              color: customTheme.textSecondary, 
                              textAlign: 'center',
                              py: 2 
                            }}
                          >
                            No students found in this class
                          </Typography>
                        )}
                      </List>
                    </Box>
                    
                    {/* Selected Student Info */}
                    {selectedStudent && (
                      <Paper 
                        elevation={0}
                        sx={{ 
                          mt: 2, 
                          p: 2, 
                          backgroundColor: '#f5f5f5',
                          borderRadius: 1,
                          border: `1px solid ${customTheme.border}`
                        }}
                      >
                        <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 0.5 }}>
                          Currently Selected:
                        </Typography>
                        <Typography variant="body2">
                          {selectedStudent.name} (Roll: {selectedStudent.rollNum || 'N/A'})
                        </Typography>
                      </Paper>
                    )}
                  </CardContent>
                </Card>
              </Grid>
            )}

            {/* Right Side: Form and Marks Table */}
            <Grid item xs={12} md={selectedClassId ? 8 : 12} lg={selectedClassId ? 9 : 12}>
              {/* Add/Edit Marks Form */}
              <Card 
                sx={{ 
                  backgroundColor: customTheme.surface,
                  mb: 4,
                  borderRadius: 2,
                  boxShadow: '0 2px 12px rgba(0,0,0,0.1)',
                  border: `1px solid ${customTheme.border}`
                }}
              >
                <CardContent>
                  <Box sx={{ textAlign: 'center', mb: 3 }}>
                    <Typography 
                      variant="h6" 
                      sx={{ 
                        color: customTheme.accent,
                        fontWeight: '600',
                        mb: 1,
                        fontSize: { xs: '1.1rem', md: '1.25rem' }
                      }}
                    >
                      {editingMark ? 'Edit Marks' : 'Add New Marks'}
                    </Typography>
                    
                    {/* Selected Class Display */}
                    {selectedClassName && (
                      <Chip
                        icon={<ClassIcon />}
                        label={`Selected Class: ${selectedClassName}`}
                        variant="outlined"
                        sx={{
                          backgroundColor: '#e3f2fd',
                          color: customTheme.primary,
                          borderColor: customTheme.primary,
                          fontWeight: 'bold',
                          fontSize: { xs: '0.8rem', md: '0.9rem' },
                          px: 2,
                          py: 1
                        }}
                      />
                    )}
                    
                    {/* Selected Student Display */}
                    {selectedStudent && (
                      <Chip
                        icon={<Person />}
                        label={`Selected Student: ${selectedStudent.name}`}
                        variant="outlined"
                        sx={{
                          backgroundColor: '#f3e5f5',
                          color: '#7b1fa2',
                          borderColor: '#7b1fa2',
                          fontWeight: 'bold',
                          fontSize: { xs: '0.8rem', md: '0.9rem' },
                          px: 2,
                          py: 1,
                          mt: 1
                        }}
                      />
                    )}
                  </Box>
                  
                  <Grid container spacing={2}>
                    {/* Class Selection - Full width if no student list shown */}
                    {!selectedClassId && (
                      <Grid item xs={12}>
                        <FormControl fullWidth>
                          <InputLabel sx={{ color: customTheme.textSecondary }}>Class</InputLabel>
                          <Select
                            value={selectedClassId}
                            onChange={handleClassChange}
                            label="Class"
                            sx={{
                              color: customTheme.text,
                              '& .MuiOutlinedInput-notchedOutline': { borderColor: customTheme.border },
                              '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: customTheme.accent }
                            }}
                          >
                            <MenuItem value="">Select Class</MenuItem>
                            {teacherClasses.map((classItem) => {
                              const classId = typeof classItem === 'string' ? classItem : classItem._id;
                              const className = typeof classItem === 'string' ? classItem : classItem.sclassName;
                              return (
                                <MenuItem key={classId} value={classId}>
                                  {className || classId}
                                </MenuItem>
                              );
                            })}
                          </Select>
                        </FormControl>
                      </Grid>
                    )}

                    {/* Subject Dropdown */}
                    <Grid item xs={12} md={6}>
                      <TextField
                        select
                        fullWidth
                        label="Subject"
                        name="subjectId"
                        value={formData.subjectId}
                        onChange={handleChange}
                        sx={{
                          '& .MuiInputBase-root': { color: customTheme.text },
                          '& .MuiInputLabel-root': { color: customTheme.textSecondary },
                          '& .MuiOutlinedInput-notchedOutline': { borderColor: customTheme.border },
                          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: customTheme.accent }
                        }}
                      >
                        <MenuItem value="">Select Subject</MenuItem>
                        {subjects.length > 0 ? (
                          subjects.map((subject) => (
                            <MenuItem key={subject._id} value={subject._id}>
                              {subject.subName} ({subject.sessions || 0} sessions)
                            </MenuItem>
                          ))
                        ) : (
                          <MenuItem disabled>No subjects found</MenuItem>
                        )}
                      </TextField>
                    </Grid>

                    <Grid item xs={12} md={6}>
                      <TextField
                        select
                        fullWidth
                        label="Assessment Type"
                        name="assessmentType"
                        value={formData.assessmentType}
                        onChange={handleChange}
                        sx={{
                          '& .MuiInputBase-root': { color: customTheme.text },
                          '& .MuiInputLabel-root': { color: customTheme.textSecondary },
                          '& .MuiOutlinedInput-notchedOutline': { borderColor: customTheme.border },
                          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: customTheme.accent }
                        }}
                      >
                        <MenuItem value="">Select Type</MenuItem>
                        {["Test", "Quiz", "Mid Term", "Final", "Other"].map((type) => (
                          <MenuItem key={type} value={type}>
                            {type}
                          </MenuItem>
                        ))}
                      </TextField>
                    </Grid>

                    <Grid item xs={12} md={6}>
                      <TextField
                        fullWidth
                        label="Topic"
                        name="topic"
                        value={formData.topic}
                        onChange={handleChange}
                        placeholder="e.g., Chapter 1, Algebra, etc."
                        sx={{
                          '& .MuiInputBase-root': { color: customTheme.text },
                          '& .MuiInputLabel-root': { color: customTheme.textSecondary },
                          '& .MuiOutlinedInput-notchedOutline': { borderColor: customTheme.border },
                          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: customTheme.accent }
                        }}
                      />
                    </Grid>

                    <Grid item xs={12} md={6}>
                      <TextField
                        fullWidth
                        label="Date"
                        name="date"
                        type="date"
                        InputLabelProps={{ shrink: true }}
                        value={formData.date}
                        onChange={handleChange}
                        sx={{
                          '& .MuiInputBase-root': { color: customTheme.text },
                          '& .MuiInputLabel-root': { color: customTheme.textSecondary },
                          '& .MuiOutlinedInput-notchedOutline': { borderColor: customTheme.border },
                          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: customTheme.accent }
                        }}
                      />
                    </Grid>

                    <Grid item xs={12} md={6}>
                      <TextField
                        fullWidth
                        label="Obtained Marks"
                        name="obtainedMarks"
                        type="number"
                        value={formData.obtainedMarks}
                        onChange={handleChange}
                        placeholder="Enter marks obtained"
                        sx={{
                          '& .MuiInputBase-root': { color: customTheme.text },
                          '& .MuiInputLabel-root': { color: customTheme.textSecondary },
                          '& .MuiOutlinedInput-notchedOutline': { borderColor: customTheme.border },
                          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: customTheme.accent }
                        }}
                      />
                    </Grid>

                    <Grid item xs={12} md={6}>
                      <TextField
                        fullWidth
                        label="Total Marks"
                        name="totalMarks"
                        type="number"
                        value={formData.totalMarks}
                        onChange={handleChange}
                        placeholder="Enter total marks"
                        sx={{
                          '& .MuiInputBase-root': { color: customTheme.text },
                          '& .MuiInputLabel-root': { color: customTheme.textSecondary },
                          '& .MuiOutlinedInput-notchedOutline': { borderColor: customTheme.border },
                          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: customTheme.accent }
                        }}
                      />
                    </Grid>
                  </Grid>

                  <Box sx={{ display: 'flex', gap: 2, mt: 3, flexDirection: { xs: 'column', sm: 'row' } }}>
                    <Button 
                      variant="contained" 
                      onClick={editingMark ? handleUpdateSubmit : handleSubmit}
                      disabled={!selectedStudent || !formData.subjectId || !formData.obtainedMarks || loading}
                      sx={{
                        backgroundColor: customTheme.accent,
                        color: '#ffffff',
                        fontWeight: 'bold',
                        '&:hover': {
                          backgroundColor: '#000000',
                          transform: 'translateY(-1px)',
                          boxShadow: '0 4px 12px rgba(0,0,0,0.2)'
                        },
                        '&:disabled': {
                          backgroundColor: customTheme.textSecondary,
                        },
                        transition: 'all 0.2s ease',
                        flex: { xs: 1, sm: 'none' }
                      }}
                    >
                      {loading ? (
                        <>
                          <CircularProgress size={20} sx={{ mr: 1, color: 'white' }} />
                          Processing...
                        </>
                      ) : (
                        editingMark ? 'Update Marks' : 'Add Marks'
                      )}
                    </Button>
                    
                    {editingMark && (
                      <Button 
                        variant="outlined"
                        onClick={() => {
                          setEditDialogOpen(false);
                          setEditingMark(null);
                          setFormData({
                            subjectId: "",
                            assessmentType: "",
                            topic: "",
                            date: new Date().toISOString().split('T')[0],
                            obtainedMarks: "",
                            totalMarks: "100",
                          });
                        }}
                        sx={{
                          borderColor: customTheme.accent,
                          color: customTheme.accent,
                          '&:hover': {
                            borderColor: '#000000',
                            backgroundColor: '#f5f5f5'
                          },
                          flex: { xs: 1, sm: 'none' }
                        }}
                      >
                        Cancel Edit
                      </Button>
                    )}
                    
                    {/* Quick Action: Clear Obtained Marks */}
                    <Button 
                      variant="text"
                      onClick={() => {
                        setFormData(prev => ({
                          ...prev,
                          obtainedMarks: "",
                        }));
                      }}
                      disabled={!formData.obtainedMarks}
                      sx={{
                        color: customTheme.textSecondary,
                        '&:hover': {
                          color: customTheme.accent,
                          backgroundColor: 'transparent'
                        },
                        flex: { xs: 1, sm: 'none' }
                      }}
                    >
                      Clear Marks
                    </Button>
                  </Box>
                  
                  {/* Instructions */}
                  <Typography 
                    variant="caption" 
                    sx={{ 
                      display: 'block', 
                      mt: 2, 
                      color: customTheme.textSecondary,
                      fontStyle: 'italic'
                    }}
                  >
                    Tip: Select a class first, then click on students from the list on the left. 
                    Fill in the form once, then only change the student and obtained marks for quick entry.
                  </Typography>
                </CardContent>
              </Card>

              {/* Marks Table */}
              <Card 
                sx={{ 
                  backgroundColor: customTheme.surface,
                  borderRadius: 2,
                  boxShadow: '0 2px 12px rgba(0,0,0,0.1)',
                  border: `1px solid ${customTheme.border}`
                }}
              >
                <CardContent>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexDirection: { xs: 'column', sm: 'row' }, gap: 2 }}>
                    <Typography 
                      variant="h6" 
                      sx={{ 
                        color: customTheme.accent,
                        fontWeight: '600',
                        textAlign: { xs: 'center', sm: 'left' }
                      }}
                    >
                      Marks Records ({marksList.length})
                    </Typography>
                    
                    {/* Manual refresh button */}
                    <Button
                      variant="outlined"
                      size="small"
                      onClick={() => setShouldRefresh(true)}
                      disabled={loading}
                      sx={{
                        borderColor: customTheme.accent,
                        color: customTheme.accent,
                        '&:hover': {
                          borderColor: '#000000',
                          backgroundColor: '#f5f5f5'
                        }
                      }}
                    >
                      {loading ? <CircularProgress size={16} /> : 'Refresh'}
                    </Button>
                  </Box>

                  {loading ? (
                    <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                      <CircularProgress />
                      <Typography sx={{ ml: 2 }}>Loading marks data...</Typography>
                    </Box>
                  ) : isMobile ? (
                    // Mobile Card View
                    <Box>
                      {marksList.length === 0 ? (
                        <Typography sx={{ color: customTheme.textSecondary, textAlign: 'center', py: 4 }}>
                          No marks records found. Add some marks to get started.
                        </Typography>
                      ) : (
                        marksList.map((mark) => (
                          <MobileMarksCard key={mark._id} mark={mark} />
                        ))
                      )}
                    </Box>
                  ) : (
                    // Desktop Table View
                    <DesktopMarksTable />
                  )}
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          {/* Delete Confirmation Dialog */}
          <Dialog 
            open={deleteDialogOpen} 
            onClose={() => setDeleteDialogOpen(false)}
            fullScreen={isSmallMobile}
          >
            <DialogTitle>Confirm Delete</DialogTitle>
            <DialogContent>
              <Typography>
                Are you sure you want to delete marks for {markToDelete?.studentId?.name || 'this student'}? 
                This action cannot be undone.
              </Typography>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleDeleteConfirm} color="error" variant="contained" disabled={loading}>
                {loading ? <CircularProgress size={20} /> : 'Delete'}
              </Button>
            </DialogActions>
          </Dialog>

          {/* Snackbar for notifications */}
          <Snackbar 
            open={snackbar.open} 
            autoHideDuration={6000} 
            onClose={handleCloseSnackbar}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
          >
            <Alert onClose={handleCloseSnackbar} severity={snackbar.severity} sx={{ width: '100%' }}>
              {snackbar.message}
            </Alert>
          </Snackbar>
        </Container>
      </Box>
    </>
  );
};

export default MarksPage;