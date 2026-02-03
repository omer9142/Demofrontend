// redux/workerSalariesRelated/workerSalariesHandle.js
import axios from 'axios';
import {
    getRequest,
    getSuccess,
    getSummarySuccess,
    addOrUpdateSuccess,
    updateStatusSuccess,
    deleteSuccess,
    getFailed,
    getError
} from './workerSalariesSlice';

export const getAllWorkerSalaries = (id, filters = {}) => async (dispatch) => {
    dispatch(getRequest());

    try {
        const { month, status } = filters;
        const params = {};
        if (month) params.month = month;
        if (status && status !== 'all') params.status = status;

        const result = await axios.get(
            `${process.env.REACT_APP_BASE_URL}/WorkerSalaries/${id}`,
            { params }
        );

        if (result.data.message) {
            dispatch(getFailed(result.data.message));
        } else {
            dispatch(getSuccess(result.data));
        }
    } catch (error) {
        const errorMessage = error.response?.data?.message || error.message || 'Something went wrong';
        dispatch(getError(errorMessage));
    }
}

export const getWorkerSalarySummary = (id, month) => async (dispatch) => {
    dispatch(getRequest());

    try {
        const params = month ? { month } : {};
        const result = await axios.get(
            `${process.env.REACT_APP_BASE_URL}/WorkerSalarySummary/${id}`,
            { params }
        );

        dispatch(getSummarySuccess(result.data));
    } catch (error) {
        const errorMessage = error.response?.data?.message || error.message || 'Failed to load worker salary summary';
        dispatch(getError(errorMessage));
    }
}

export const getWorkerSalaryHistory = (schoolId, workerId) => async (dispatch) => {
    dispatch(getRequest());

    try {
        const result = await axios.get(
            `${process.env.REACT_APP_BASE_URL}/WorkerSalaryHistory/${schoolId}/${workerId}`
        );

        if (result.data.message) {
            dispatch(getFailed(result.data.message));
        } else {
            // Return data for component use
            return result.data;
        }
    } catch (error) {
        const errorMessage = error.response?.data?.message || error.message || 'Failed to load worker salary history';
        dispatch(getError(errorMessage));
        throw error;
    }
}

export const createOrUpdateWorkerSalary = (salaryData) => async (dispatch) => {
    dispatch(getRequest());

    try {
        const result = await axios.post(
            `${process.env.REACT_APP_BASE_URL}/WorkerSalaryCreate`,
            salaryData
        );
        
        dispatch(addOrUpdateSuccess(result.data));
        return result.data;
    } catch (error) {
        const errorMessage = error.response?.data?.message || error.message || 'Failed to save worker salary record';
        dispatch(getError(errorMessage));
        throw error;
    }
}

export const updateWorkerSalaryStatus = (salaryId, statusData) => async (dispatch) => {
    dispatch(getRequest());

    try {
        const result = await axios.put(
            `${process.env.REACT_APP_BASE_URL}/updateWorkerSalaryStatus/${salaryId}`,
            statusData
        );
        
        dispatch(updateStatusSuccess(result.data));
        return result.data;
    } catch (error) {
        const errorMessage = error.response?.data?.message || error.message || 'Failed to update worker salary status';
        dispatch(getError(errorMessage));
        throw error;
    }
}

export const updateMultipleWorkerSalariesStatus = (salaryIds, statusData, adminId) => async (dispatch) => {
    dispatch(getRequest());

    try {
        await axios.put(
            `${process.env.REACT_APP_BASE_URL}/updateMultipleWorkerSalariesStatus`,
            { salaryIds, ...statusData }
        );
        
        // Refresh the list
        dispatch(getAllWorkerSalaries(adminId));
    } catch (error) {
        const errorMessage = error.response?.data?.message || error.message || 'Failed to update worker salaries';
        dispatch(getError(errorMessage));
        throw error;
    }
}

export const deleteWorkerSalaryRecord = (salaryId, adminId) => async (dispatch) => {
    dispatch(getRequest());

    try {
        const result = await axios.delete(
            `${process.env.REACT_APP_BASE_URL}/deleteWorkerSalary/${salaryId}`
        );
        
        dispatch(deleteSuccess(result.data));
        // Refresh the list
        dispatch(getAllWorkerSalaries(adminId));
    } catch (error) {
        const errorMessage = error.response?.data?.message || error.message || 'Failed to delete worker salary record';
        dispatch(getError(errorMessage));
    }
}