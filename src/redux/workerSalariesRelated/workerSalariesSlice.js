// redux/workerSalariesRelated/workerSalariesSlice.js
import { createSlice } from "@reduxjs/toolkit";

const initialState = {
    workerSalariesList: [],
    workerSalarySummary: {},
    loading: false,
    error: null,
    response: null,
};

const workerSalariesSlice = createSlice({
    name: 'workerSalaries',
    initialState,
    reducers: {
        getRequest: (state) => {
            state.loading = true;
            state.error = null;
        },
        getSuccess: (state, action) => {
            state.workerSalariesList = action.payload;
            state.loading = false;
            state.error = null;
            state.response = null;
        },
        getSummarySuccess: (state, action) => {
            state.workerSalarySummary = action.payload;
            state.loading = false;
            state.error = null;
            state.response = null;
        },
        addOrUpdateSuccess: (state, action) => {
            // Update existing or add new salary record
            const existingIndex = state.workerSalariesList.findIndex(
                salary => salary._id === action.payload._id
            );
            if (existingIndex >= 0) {
                state.workerSalariesList[existingIndex] = action.payload;
            } else {
                state.workerSalariesList.push(action.payload);
            }
            state.loading = false;
            state.error = null;
            state.response = "Worker salary record saved successfully";
        },
        updateStatusSuccess: (state, action) => {
            const index = state.workerSalariesList.findIndex(
                salary => salary._id === action.payload._id
            );
            if (index >= 0) {
                state.workerSalariesList[index] = action.payload;
            }
            state.loading = false;
            state.error = null;
            state.response = "Worker salary status updated successfully";
        },
        deleteSuccess: (state, action) => {
            state.workerSalariesList = state.workerSalariesList.filter(
                salary => salary._id !== action.payload._id
            );
            state.loading = false;
            state.error = null;
            state.response = "Worker salary record deleted successfully";
        },
        getFailed: (state, action) => {
            state.response = action.payload;
            state.loading = false;
            state.error = null;
        },
        getError: (state, action) => {
            state.loading = false;
            state.error = action.payload;
        },
        clearError: (state) => {
            state.error = null;
        },
        clearResponse: (state) => {
            state.response = null;
        }
    },
});

export const {
    getRequest,
    getSuccess,
    getSummarySuccess,
    addOrUpdateSuccess,
    updateStatusSuccess,
    deleteSuccess,
    getFailed,
    getError,
    clearError,
    clearResponse
} = workerSalariesSlice.actions;

export const workerSalariesReducer = workerSalariesSlice.reducer;