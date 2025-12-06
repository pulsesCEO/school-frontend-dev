import React, { useEffect, useState } from "react";
import { Routes, Route, useLocation, useNavigate } from "react-router-dom";
import Login from "./pages/Login";
import HeadmasterDashboard from "./pages/HeadmasterDashboard";
import TeacherDashboard from "./pages/TeacherDashboard";
import ClerkDashboard from "./pages/ClerkDashboard";
import ProtectedRoute from "./components/ProtectedRoute";
import "bootstrap/dist/css/bootstrap.min.css";
import Layout from "./components/Layout";
import Developer from "./pages/Developer";
import { authService } from "./services/authService";
import { jwtDecode } from "jwt-decode";
import { getSidebarItems } from "./utils/SidebarConfig";
import ExpirationAlert from "./components/ExpirationAlert";
import DeveloperSubscription from "./components/DeveloperSubScription";
import apiService from "./services/api.service";
import { LanguageProvider, useLanguage } from "./services/LanguageContext";

function NavigationBlocker() {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const token = sessionStorage.getItem("token");
    const isLoginPage =
      location.pathname === "/" ||
      location.pathname === "/developer-subscription";

    if (
      isLoginPage &&
      (!token || typeof token !== "string" || token.trim() === "")
    ) {
      window.history.pushState(null, null, window.location.pathname);

      const handlePopState = (event) => {
        window.history.pushState(null, null, window.location.pathname);
      };

      window.addEventListener("popstate", handlePopState);

      return () => {
        window.removeEventListener("popstate", handlePopState);
      };
    }

    const handleLinkClick = (e) => {
      const link = e.target.closest("a");
      if (link && link.href && isLoginPage) {
        const targetPath = new URL(link.href).pathname;
        if (
          targetPath !== "/" ||
          location.pathname === "/developer-subscription"
        ) {
          e.preventDefault();
          alert("Navigation from root is blocked.");
        }
      }
    };

    document.addEventListener("click", handleLinkClick);

    return () => {
      document.removeEventListener("click", handleLinkClick);
    };
  }, [location.pathname, navigate]);

  return null;
}

function AppContent() {
  const location = useLocation();
  const navigate = useNavigate();
  const [components, setComponents] = useState([]);
  const { initializeLanguage } = useLanguage(); // Get language initializer

  useEffect(() => {
    const checkAndRedirect = async () => {
      const authenticated = authService.isAuthenticated();
      const hasToken = sessionStorage.getItem("token");
      const isDevsubPage = location.pathname === "/developer-subscription";
      const isLoginPage = location.pathname === "/" || isDevsubPage;

      if (isDevsubPage) {
        return;
      }

      const isValidSubscription =
        await authService.checkDeveloperSubscription();

      if ((!authenticated || !hasToken) && !isLoginPage) {
        navigate("/", { replace: true });
        return;
      }

      const token = sessionStorage.getItem("token");
      if (!token || typeof token !== "string" || token.trim() === "") {
        sessionStorage.removeItem("token");
        navigate("/", { replace: true });
        return;
      }

      const decodedToken = jwtDecode(token);
      const modules = await fetchModules(decodedToken.udiseNo);
      const userRoleDev = decodedToken.role;

      if ((!modules || modules.length === 0) && userRoleDev !== "DEVELOPER") {
        navigate("/expiry", { replace: true });
        return;
      } else {
        const moduleNames = modules
          .map((item) => item.moduleId?.moduleName)
          .filter(Boolean);
        setComponents(moduleNames);

        // **FETCH AND SET USER'S LANGUAGE FROM SUBSCRIPTION**
        if (modules.length > 0) {
          const userLanguage = modules[0]?.languageCode || "en";
          sessionStorage.setItem("userLanguage", userLanguage);
          initializeLanguage(userLanguage); // Load translations
          console.log("User language set to:", userLanguage);
        }
      }

      if (authenticated && hasToken && isLoginPage && !isValidSubscription) {
        try {
          const userRole = decodedToken.role || decodedToken.authorities?.[0];
          switch (userRole) {
            case "DEVELOPER":
              navigate("/developer", { replace: true });
              break;
            case "HEADMASTER":
              navigate("/headmaster", { replace: true });
              break;
            case "CLERK":
              navigate("/clerk", { replace: true });
              break;
            case "TEACHER":
              navigate("/teacher", { replace: true });
              break;
            default:
              console.warn("Unknown user role:", userRole);
              break;
          }
        } catch (error) {
          console.error("Error decoding token:", error);
          sessionStorage.removeItem("token");
        }
      }
    };
    checkAndRedirect();
  }, [location.pathname, navigate, initializeLanguage]);

  const fetchModules = async (udiseNo) => {
    try {
      const response = await apiService.getdata(
        `api/subscription/modules/${udiseNo}`
      );
      console.log("Modules:", response.data);
      return response.data;
    } catch (err) {
      console.error("Failed to fetch modules:", err);
      return [];
    }
  };

  const isLoginPage =
    location.pathname === "/" ||
    location.pathname === "/developer-subscription" ||
    location.pathname === "/expiry";

  const componentMap = components;

  const token = sessionStorage.getItem("token");
  let decodedToken = {};
  let userRole = "";

  if (token && typeof token === "string" && token.trim() !== "") {
    try {
      decodedToken = jwtDecode(token);
      userRole = decodedToken.role || decodedToken.authorities?.[0] || "";
    } catch (error) {
      console.error("Error decoding token:", error);
      sessionStorage.removeItem("token");
    }
  }

  const { sidebarItemsHm, sidebarItemsClerk, sidebarItemsTeacher } =
    getSidebarItems(componentMap, userRole);

  return (
    <div>
      {!isLoginPage && <div style={{ minHeight: "45px" }}></div>}

      <NavigationBlocker />
      <Routes>
        <Route path="/" element={<Login />} />
        <Route
          path="/developer-subscription"
          element={<DeveloperSubscription />}
        />
        <Route path="/expiry" element={<ExpirationAlert />} />
        <Route
          path="/developer/*"
          element={
            <ProtectedRoute allowedRoles={["DEVELOPER"]}>
              <Layout role="DEVELOPER" sidebarItems={sidebarItemsHm}>
                <Developer />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/headmaster/*"
          element={
            <ProtectedRoute allowedRoles={["HEADMASTER"]}>
              <Layout role="headmaster" sidebarItems={sidebarItemsHm}>
                <HeadmasterDashboard />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/clerk/*"
          element={
            <ProtectedRoute allowedRoles={["CLERK"]}>
              <Layout role="clerk" sidebarItems={sidebarItemsClerk}>
                <ClerkDashboard componentMap={componentMap} role="CLERK" />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/teacher/*"
          element={
            <ProtectedRoute allowedRoles={["TEACHER"]}>
              <Layout role="teacher" sidebarItems={sidebarItemsTeacher}>
                <TeacherDashboard componentMap={componentMap} role="TEACHER" />
              </Layout>
            </ProtectedRoute>
          }
        />
      </Routes>
    </div>
  );
}

function App() {
  return (
    <LanguageProvider>
      <AppContent />
    </LanguageProvider>
  );
}

export default App;
