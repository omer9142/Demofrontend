// redux/attendanceTrackerRelated/attendanceTrackerSlice.js
import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  dailyTracker: [],
  rangeTracker: [],
  loading: false,
  error: null,
  selectedDate: new Date().toISOString().split("T")[0],
};

const attendanceTrackerSlice = createSlice({
  name: "attendanceTracker",
  initialState,
  reducers: {
    getRequest: (state) => {
      state.loading = true;
      state.error = null;
    },
    getSuccess: (state, action) => {
      state.dailyTracker = action.payload;
      state.loading = false;
      state.error = null;
    },
    getRangeSuccess: (state, action) => {
      state.rangeTracker = action.payload;
      state.loading = false;
      state.error = null;
    },
    getFailed: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    setSelectedDate: (state, action) => {
      state.selectedDate = action.payload;
    },
    clearTracker: (state) => {
      state.dailyTracker = [];
      state.rangeTracker = [];
      state.error = null;
    },
  },
});

export const {
  getRequest,
  getSuccess,
  getRangeSuccess,
  getFailed,
  setSelectedDate,
  clearTracker,
} = attendanceTrackerSlice.actions;

export default attendanceTrackerSlice.reducer;