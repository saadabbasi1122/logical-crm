import React from "react";
import ReactDOM from "react-dom/client";
import Router from "./Router";
import "./index.css";
import { Provider } from "react-redux";
import store from "./store";
import { DialerProvider } from "./context/DialerContext";
import { LicenseInfo } from "@mui/x-license";
LicenseInfo.setLicenseKey(
  "63546d821c6ee98aba755a6aba5b2534Tz0xMTU0NTEsRT0xNzgzMDM2Nzk5MDAwLFM9cHJvLExNPXN1YnNjcmlwdGlvbixQVj1pbml0aWFsLEtWPTI="
);

ReactDOM.createRoot(document.getElementById("root")).render(
  <Provider store={store}>
    <DialerProvider>
      <Router />
    </DialerProvider>
  </Provider>
);
