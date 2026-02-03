import axios from 'axios';
import {
    getRequest,
    getSuccess,
    getSalesSuccess,
    getFailed,
    getError,
    stuffAdded,
    itemSold
} from './librarySlice';

// 1️⃣ FETCH ALL ITEMS (Books & Uniforms)
export const getAllItems = (schoolId, type = null) => async (dispatch) => {
    dispatch(getRequest());

    try {
        let url = `${process.env.REACT_APP_BASE_URL}/library/items/${schoolId}`;
        if (type) {
            url += `?type=${type}`;
        }
        
        const result = await axios.get(url);
        
        if (result.data.message) {
            dispatch(getFailed(result.data.message));
        } else {
            dispatch(getSuccess(result.data));
        }
    } catch (error) {
        dispatch(getError(error.response?.data?.message || error.message || 'Network Error'));
    }
};

// 2️⃣ CREATE A NEW ITEM (Book or Uniform)
export const createItem = (itemData) => async (dispatch) => {
    dispatch(getRequest());

    try {
        const result = await axios.post(
            `${process.env.REACT_APP_BASE_URL}/library/item`,
            itemData
        );
        
        if (result.data.message && result.data.message.includes('error')) {
            dispatch(getError(result.data.message));
        } else {
            dispatch(stuffAdded());
        }
    } catch (error) {
        dispatch(getError(error.response?.data?.message || error.message || 'Network Error'));
    }
};

// 3️⃣ SELL AN ITEM
export const sellItem = (saleData) => async (dispatch) => {
    dispatch(getRequest());

    try {
        const result = await axios.post(
            `${process.env.REACT_APP_BASE_URL}/library/sell`,
            saleData
        );
        
        if (result.data.message && (result.data.message.includes('sold successfully'))) {
            dispatch(itemSold());
        } else if (result.data.message) {
            dispatch(getError(result.data.message));
        }
    } catch (error) {
        dispatch(getError(error.response?.data?.message || error.message || 'Network Error'));
    }
};

// 4️⃣ FETCH ALL SALES
export const getAllSales = (schoolId, type = null) => async (dispatch) => {
    dispatch(getRequest());

    try {
        let url = `${process.env.REACT_APP_BASE_URL}/library/sales/${schoolId}`;
        if (type) {
            url += `?type=${type}`;
        }
        
        const result = await axios.get(url);
        
        if (result.data.message) {
            dispatch(getFailed(result.data.message));
        } else {
            dispatch(getSalesSuccess(result.data));
        }
    } catch (error) {
        dispatch(getError(error.response?.data?.message || error.message || 'Network Error'));
    }
};

// 5️⃣ UPDATE AN ITEM
export const updateItem = (itemId, itemData) => async (dispatch) => {
    dispatch(getRequest());

    try {
        const result = await axios.put(
            `${process.env.REACT_APP_BASE_URL}/library/item/${itemId}`,
            itemData
        );
        
        if (result.data.message && result.data.message.includes('error')) {
            dispatch(getError(result.data.message));
        } else {
            dispatch(stuffAdded());
        }
    } catch (error) {
        dispatch(getError(error.response?.data?.message || error.message || 'Network Error'));
    }
};

// 6️⃣ DELETE AN ITEM
export const deleteItem = (itemId) => async (dispatch) => {
    dispatch(getRequest());

    try {
        await axios.delete(`${process.env.REACT_APP_BASE_URL}/library/item/${itemId}`);
        dispatch(stuffAdded());
    } catch (error) {
        dispatch(getError(error.response?.data?.message || error.message || 'Network Error'));
    }
};

// BACKWARDS COMPATIBILITY (optional - for gradual migration)
export const getAllBooks = (schoolId) => getAllItems(schoolId, 'book');
export const createBook = createItem;
export const sellBook = sellItem;
export const getAllBookSales = (schoolId) => getAllSales(schoolId);
export const updateBook = updateItem;
export const deleteBook = deleteItem;