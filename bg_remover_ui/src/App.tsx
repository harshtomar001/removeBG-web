import "./App.css";

import Home from "./home/Home";
import Auth from "./auth/auth_page";
import ForgotPassword from "./auth/forgotpassword";
import PreviewPage from "./preview/PreviewPage";
import ResultPage from "./result/ResultPage";

import { SelectedImageProvider } from "./context/SelectedImageContext";

import {
    BrowserRouter,
    Routes,
    Route,
    useNavigate,
} from "react-router-dom";


function AppRoutes() {
    const navigate = useNavigate();

    const handleLoginClick = () => {
        navigate("/authentication");
    };

    return (
        <Routes>
            <Route
                path="/"
                element={<Home />}
            />

            <Route
                path="/authentication"
                element={<Auth />}
            />

            <Route
                path="/authentication/forgot-password"
                element={<ForgotPassword />}
            />

            <Route
                path="/workspace/:imageName"
                element={
                    <PreviewPage
                        onLogin={handleLoginClick}
                    />
                }
            />

            <Route
                path="/result/:imageName"
                element={<ResultPage onLogin={handleLoginClick} />}
            />
        </Routes>
    );
}


function App() {
    return (
        <BrowserRouter>
            <SelectedImageProvider>
                <AppRoutes />
            </SelectedImageProvider>
        </BrowserRouter>
    );
}

export default App;