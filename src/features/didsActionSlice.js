import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { getDidsActions } from "../services/didsActionService";

const initialState = {
  isError: false,
  isLoader: false,
  did_actions: [],
  message: "",
};

const getErrorMessage = (error) => {
  return (
    error?.response?.data?.error ||
    (error?.response?.data?.debugInfo && [error?.response?.data?.debugInfo]) ||
    error?.response?.data?.message ||
    error?.response?.data ||
    error.toString()
  );
};

// Async action to get dids actions
export const get_dids_actions = createAsyncThunk(
  "get_dids_actions",
  async (data, thunkAPI) => {
    try {
      return await getDidsActions(data);
    } catch (error) {
      const message = getErrorMessage(error);
      return thunkAPI.rejectWithValue(message);
    }
  }
);

// Create the slice
export const didsActionSlice = createSlice({
  name: "didsAction",
  initialState,
  reducers: {
    didsActionReset: (state) => {
      state.isError = false;
      state.isLoader = false;
      state.did_actions = [];
      state.message = "";
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(get_dids_actions.pending, (state) => {
        state.isLoader = true;
        state.did_actions = [];
      })
      .addCase(get_dids_actions.fulfilled, (state, action) => {
        state.isLoader = false; 
        state.did_actions = action.payload?.data?.data?.data;
      })
      .addCase(get_dids_actions.rejected, (state, action) => {
        state.isLoader = false;
        state.isError = true;
        state.message = action.payload;
        state.did_actions = [];
      });
  },
});

export const { leadSourceReset } = didsActionSlice.actions;
export default didsActionSlice.reducer;
