import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { getSettingsById } from '../services/settingService';

// Async thunk for fetching settings by ID
export const fetchSettings = createAsyncThunk(
  'settings/fetchSettings',
  async (_, { rejectWithValue }) => {
    try {
      const response = await getSettingsById();
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || 'Failed to fetch settings');
    }
  }
);

const initialState = {
  settings: null,
  loading: false,
  error: null,
};

const settingSlice = createSlice({
  name: 'settings',
  initialState,
  reducers: {
    // Synchronous reducers can be added here if needed
    clearSettings: (state) => {
      state.settings = null;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSettings.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchSettings.fulfilled, (state, action) => {
        state.loading = false;
        state.settings = action.payload?.data[0];
      })
      .addCase(fetchSettings.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.data || 'Failed to load settings';
      });
  },
});

export const { clearSettings } = settingSlice.actions;
export default settingSlice.reducer;
