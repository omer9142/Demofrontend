import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import {
  Card,
  CardContent,
  Typography,
  Grid,
  Box,
  Avatar,
  Container,
  Paper,
  Button,
  CircularProgress,
} from '@mui/material';
import { useSelector, useDispatch } from 'react-redux';
import { uploadStudentProfilePicture } from '../../redux/userRelated/userHandle';
import ScrollToTop from '../../components/ScrollToTop';

const StudentProfile = () => {
  const { currentUser, response, error } = useSelector((state) => state.user);
  const dispatch = useDispatch();

  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);

  const sclassName = currentUser?.sclassName?.sclassName || 'N/A';
  const studentSchool = currentUser?.school?.schoolName || 'N/A';

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    setSelectedFile(file);
    setPreviewUrl(file ? URL.createObjectURL(file) : null);
  };

  const handleUpload = async () => {
    if (!selectedFile) return alert('Please select an image first!');
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);

      const result = await dispatch(uploadStudentProfilePicture(currentUser._id, formData));

      if (result.success) {
        setSelectedFile(null);
        setPreviewUrl(null);
        const fileInput = document.querySelector('input[type="file"]');
        if (fileInput) fileInput.value = '';
        alert('Profile picture uploaded successfully!');
      } else {
        alert(result.message || 'Failed to upload profile picture');
      }
    } catch (error) {
      console.error('Upload error:', error);
      alert('Failed to upload profile picture. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  useEffect(() => {
    return () => previewUrl && URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  return (
    <>
      <ScrollToTop />
      <StyledContainer maxWidth="md">
        {/* Profile Header Section */}
        <StyledPaper elevation={4}>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <Box display="flex" justifyContent="center" flexDirection="column" alignItems="center">
                <Avatar
                  alt="Student Avatar"
                  src={previewUrl || currentUser?.profileImage?.url || ''}
                  sx={{
                    width: 150,
                    height: 150,
                    boxShadow: '0px 4px 12px rgba(0,0,0,0.2)',
                    border: '3px solid white',
                  }}
                >
                  {currentUser?.name?.charAt(0)}
                </Avatar>

                <Box mt={2} display="flex" flexDirection="column" alignItems="center" gap={1}>
                  <FileInput type="file" accept="image/*" onChange={handleFileChange} />
                  <StyledButton
                    variant="contained"
                    onClick={handleUpload}
                    disabled={!selectedFile || uploading}
                    startIcon={uploading ? <CircularProgress size={20} color="inherit" /> : null}
                  >
                    {uploading ? 'Uploading...' : 'Upload Picture'}
                  </StyledButton>
                  {selectedFile && (
                    <Typography variant="caption" color="text.secondary">
                      Selected: {selectedFile.name}
                    </Typography>
                  )}
                </Box>
              </Box>
            </Grid>

            {/* Student Basic Info */}
            <Grid item xs={12}>
              <Typography variant="h5" align="center" fontWeight={600}>
                {currentUser?.name}
              </Typography>
              <Typography variant="subtitle1" align="center" color="text.secondary">
                Roll No: {currentUser?.rollNum}
              </Typography>
              <Typography variant="subtitle1" align="center" color="text.secondary">
                Class: {sclassName}
              </Typography>
              <Typography variant="subtitle1" align="center" color="text.secondary">
                School: {studentSchool}
              </Typography>
            </Grid>
          </Grid>
        </StyledPaper>

        {/* Personal Info Section */}
        <StyledCard>
          <CardContent>
            <Typography variant="h4" gutterBottom fontWeight={600}>
              Personal Information
            </Typography>
            <br/>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <InfoLabel>Date of Birth:</InfoLabel> {currentUser?.dob ? new Date(currentUser.dob).toDateString() : 'N/A'}
              </Grid>
              <Grid item xs={12} sm={6}>
                <InfoLabel>Guardian's Name:</InfoLabel> {currentUser?.fatherName || 'N/A'}
              </Grid>
              <Grid item xs={12} sm={6}>
                <InfoLabel>Email:</InfoLabel> {currentUser?.email || 'N/A'}
              </Grid>
              <Grid item xs={12} sm={6}>
                <InfoLabel>Phone:</InfoLabel> {currentUser?.phoneNumber || 'N/A'}
              </Grid>
              <Grid item xs={12} sm={6}>
                <InfoLabel>Address:</InfoLabel> {currentUser?.address || 'N/A'}
              </Grid>
              <Grid item xs={12} sm={6}>
                <InfoLabel>Emergency Contact:</InfoLabel> {currentUser?.emergencyContact || 'N/A'}
              </Grid>
            </Grid>
          </CardContent>
        </StyledCard>
      </StyledContainer>
    </>
  );
};

export default StudentProfile;

/* -------------------- Styled Components -------------------- */

const StyledContainer = styled(Container)`
  padding: 30px 10px;
  @media (max-width: 600px) {
    padding: 15px;
  }
`;

const StyledPaper = styled(Paper)`
  padding: 25px;
  margin-bottom: 25px;
  background: linear-gradient(135deg, #f9fafb 0%, #eef1f5 100%);
  border-radius: 16px;
  transition: all 0.3s ease;
  &:hover {
    box-shadow: 0px 6px 20px rgba(0, 0, 0, 0.15);
    transform: translateY(-3px);
  }

  @media (max-width: 600px) {
    padding: 20px;
  }
`;

const StyledCard = styled(Card)`
  border-radius: 16px;
  background-color: #ffffff;
  box-shadow: 0px 2px 12px rgba(0, 0, 0, 0.08);
  transition: all 0.3s ease;
  &:hover {
    box-shadow: 0px 6px 20px rgba(0, 0, 0, 0.12);
    transform: translateY(-3px);
  }
`;

const FileInput = styled.input`
  margin-top: 10px;
  cursor: pointer;
  font-size: 0.9rem;
`;

const StyledButton = styled(Button)`
  background: #1976d2;
  color: white;
  border-radius: 8px;
  text-transform: none;
  font-weight: 600;
  padding: 8px 20px;
  transition: 0.3s;
  &:hover {
    background: #125aa0;
    transform: scale(1.03);
  }
`;

const InfoLabel = styled.strong`
  color: #333;
  font-weight: 600;
`;