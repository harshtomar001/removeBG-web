import "./App.css";

import Home from "./home/Home";
import Auth from "./auth/auth_page";
import ForgotPassword from "./auth/forgotpassword";
import PreviewPage from "./preview/PreviewPage";
import ResultPage from "./result/ResultPage";
import InfoPage from "./home/InfoPage";
import EditImagePage from "./editor/EditImagePage";
import DashboardPage from "./dashboard/DashboardPage";

import { SelectedImageProvider } from "./context/SelectedImageContext";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { useEffect, useState } from "react";

import {
    BrowserRouter,
    Routes,
    Route,
    Navigate,
    useNavigate,
} from "react-router-dom";


function AppRoutes() {
    const navigate = useNavigate();
    const [dark, setDark] = useState(() => localStorage.getItem("bgremove-theme") === "dark");

    useEffect(() => {
        document.documentElement.dataset.theme = dark ? "dark" : "light";
        localStorage.setItem("bgremove-theme", dark ? "dark" : "light");
    }, [dark]);

    const handleLoginClick = () => {
        navigate("/authentication");
    };

    return (
        <div className="app-shell">
        <Routes>
            <Route
                path="/"
                element={<Home dark={dark} onToggleTheme={() => setDark(!dark)} />}
            />

            <Route
                path="/authentication"
                element={<Auth dark={dark} onToggleTheme={() => setDark(!dark)} />}
            />

            <Route
                path="/authentication/forgot-password"
                element={<ForgotPassword dark={dark} onToggleTheme={() => setDark(!dark)} />}
            />

            <Route path="/features" element={<InfoPage page="features" dark={dark} onToggleTheme={() => setDark(!dark)} />} />
            <Route path="/pricing" element={<InfoPage page="pricing" dark={dark} onToggleTheme={() => setDark(!dark)} />} />
            <Route path="/faq" element={<InfoPage page="faq" dark={dark} onToggleTheme={() => setDark(!dark)} />} />

            <Route
                path="/workspace/:imageName"
                element={
                        <PreviewPage
                        onLogin={handleLoginClick}
                            dark={dark}
                            onToggleTheme={() => setDark(!dark)}
                    />
                }
            />

            <Route
                path="/result/:imageName"
                element={<ResultPage onLogin={handleLoginClick} dark={dark} onToggleTheme={() => setDark(!dark)} />}
            />

            <Route
                path="/edit/:imageName"
                element={<EditImagePage dark={dark} onToggleTheme={() => setDark(!dark)} />}
            />

            <Route
                path="/dashboard/*"
                element={<ProtectedDashboard dark={dark} onToggleTheme={() => setDark(!dark)} />}
            />
        </Routes>
        </div>
    );
}

function ProtectedDashboard({ dark, onToggleTheme }: { dark: boolean; onToggleTheme: () => void }) {
    const { isAuthenticated, isInitializing } = useAuth();

    if (isInitializing) {
        return <main className="auth-initializing" role="status" aria-live="polite">Restoring your session…</main>;
    }
    if (!isAuthenticated) return <Navigate to="/authentication" replace />;
    return <DashboardPage dark={dark} onToggleTheme={onToggleTheme} />;
}


function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <SelectedImageProvider>
                    <AppRoutes />
                </SelectedImageProvider>
            </AuthProvider>
        </BrowserRouter>
    );
}

export default App;
