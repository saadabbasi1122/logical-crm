import { configureStore } from "@reduxjs/toolkit";
import merchantReducer from "../features/merchantSlice";
import settingsReducer from "../features/settingSlice";
import didsActionReducer from "../features/didsActionSlice";
import { injectDispatch } from "../utils/reduxUtils";

export const store = configureStore({
  reducer: {
    merchants_list: merchantReducer,
    settings: settingsReducer,
    didsActions: didsActionReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({ serializableCheck: false }),
});

injectDispatch(store.dispatch);
export default store;
