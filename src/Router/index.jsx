import React, { useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { routes } from "./routes";
import { Login } from "../pages";
import ProtectedRoute from "./ProtectedRoute";
import Unauthorized from "./Unauthorized";
import Layout from "../components/Layout";
import api from "../lib/api";
import ProcessingPage from "../pages/ProcessingPage";
const Router = () => {
  const [hasToken, setHasToken] = useState(false);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get("token");
    setHasToken(!!token);

    if (token) {
      api
        .get(`auth/getMerchantSession/${token}`)
        .then((result) => {
          if (result?.data?.data) {
            localStorage.setItem("user", JSON.stringify(result.data.data));
            localStorage.setItem(
              "accessToken",
              result.data.data.session?.token
            );
            localStorage.setItem(
              "refreshToken",
              result.data.data.session?.refreshToken
            );
            // Remove token from URL
            const url = new URL(window.location);
            url.searchParams.delete("token");
            window.history.replaceState(
              {},
              document.title,
              url.pathname + url.search
            );
            window.location.href = "/";
          }
        })
        .catch((error) => {
          console.error("Error retrieving merchant session:", error);
        });
    }
  }, []);

  const storedUser = JSON.parse(localStorage.getItem("user"));

  return (
    <BrowserRouter
      future={{
        v7_relativeSplatPath: true,
      }}
    >
      {storedUser ? (
        <Routes>
          {routes.map((route, index) => (
            <Route
              key={index}
              path={route.path}
              element={
                <Layout>
                  <ProtectedRoute
                    pageTitle={route.pageTitle}
                    element={route.element}
                    permission={route.permission}
                  />
                </Layout>
              }
            />
          ))}

          <Route
            path="/unauthorized"
            element={
              <Layout>
                <Unauthorized />
              </Layout>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      ) : hasToken ? (
        <Routes>
          <Route path="/processing" element={<ProcessingPage />} />
          <Route path="*" element={<Navigate to="/processing" replace />} />
        </Routes>
      ) : (
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/login" element={<Login />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      )}
    </BrowserRouter>
  );
};

export default Router;
