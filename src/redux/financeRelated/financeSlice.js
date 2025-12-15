import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  status: 'idle',
  response: null,
  error: null,
  createdFinance: null,
  financeList: [],
};

const financeSlice = createSlice({
  name: 'finance',
  initialState,
  reducers: {
    createRequest(state) {
      state.status = 'loading';
      state.error = null;
    },
    createSuccess(state, action) {
      state.status = 'succeeded';
      state.response = action.payload;
      state.createdFinance = action.payload.finance || null;
      state.error = null;
    },
    getListSuccess(state, action) {
      state.status = 'succeeded';
      state.financeList = action.payload;
      state.response = action.payload;
      state.error = null;
    },
    updateSuccess(state, action) {
      state.status = 'succeeded';
      state.response = action.payload;
      state.error = null;
    },
    deleteSuccess(state, action) {
      state.status = 'succeeded';
      state.response = action.payload;
      state.error = null;
    },
    createFailed(state, action) {
      state.status = 'failed';
      state.response = action.payload || null;
      state.error = action.payload || null;
    },
    createError(state, action) {
      state.status = 'failed';
      state.error = action.payload || 'Network error';
      state.response = null;
    },
    clearFinanceState(state) {
      state.status = 'idle';
      state.response = null;
      state.error = null;
      state.createdFinance = null;
      // Keep financeList intact when clearing
    },
  },
});

export const {
  createRequest,
  createSuccess,
  getListSuccess,
  updateSuccess,
  deleteSuccess,
  createFailed,
  createError,
  resetLoading,
  clearFinanceState,
} = financeSlice.actions;

export default financeSlice.reducer;