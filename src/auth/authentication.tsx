import { Globe, Moon, LucideMail, LockKeyhole, EyeIcon, EyeOff, UserRoundIcon, LogIn } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import arrow_down from "../assets/arrow_down.svg";
import { FaFacebookF } from "react-icons/fa";
import { FcGoogle } from "react-icons/fc";
import app_logo from "../assets/website_logo.jpg";
import { ApiError } from "../api/client";
import { registerUser } from "../api/auth";
import { useAuth } from "../context/AuthContext";
import { initializeGoogleIdentity, loadGoogleIdentityServices } from "./googleIdentity";

type AuthMode = "signIn" | "signUp";
type SignupValues = {
    name: string;
    email: string;
    password: string;
    confirmPassword: string;
};
type SignupField = keyof SignupValues;
type SignupErrors = Partial<Record<SignupField, string>>;

const initialSignupValues: SignupValues = {
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
};

function validateSignup(values: SignupValues): SignupErrors {
    const errors: SignupErrors = {};
    const name = values.name.trim();
    const nameLength = Array.from(name).length;
    const email = values.email.trim();
    const passwordLength = Array.from(values.password).length;

    if (nameLength < 2 || nameLength > 100) {
        errors.name = "Name must be between 2 and 100 characters.";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        errors.email = "Enter a valid email address.";
    }
    if (passwordLength < 8 || passwordLength > 128) {
        errors.password = "Password must be between 8 and 128 characters.";
    }
    if (values.confirmPassword !== values.password) {
        errors.confirmPassword = "Passwords do not match.";
    }

    return errors;
}

function validateLogin(values: SignupValues): SignupErrors {
    const errors: SignupErrors = {};
    const email = values.email.trim();
    const passwordLength = Array.from(values.password).length;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        errors.email = "Enter a valid email address.";
    }
    if (passwordLength < 1 || passwordLength > 128) {
        errors.password = "Enter a password between 1 and 128 characters.";
    }
    return errors;
}

function registrationErrorMessage(error: unknown): string {
    if (!(error instanceof ApiError)) {
        return "Unable to reach the server. Check your connection and try again.";
    }

    switch (error.status) {
        case 400:
            return error.message;
        case 409:
            return "An account with this email already exists. Try signing in instead.";
        case 422:
            return "Please check your name, email, and password and try again.";
        case 500:
            return "We couldn't create your account right now. Please try again later.";
        default:
            return error.status >= 500
                ? "We couldn't create your account right now. Please try again later."
                : error.message;
    }
}

function googleErrorMessage(error: unknown): string {
    if (!(error instanceof ApiError)) {
        return "Unable to reach Google sign-in. Check your connection and try again.";
    }

    switch (error.status) {
        case 401:
            return "Google sign-in could not verify your account. Please try again.";
        case 403:
            return "This BGRemove account is disabled. Contact support for help.";
        case 409:
            return "An account with this email already exists. Sign in using your existing login method.";
        case 503:
            return "Google sign-in is not configured right now. Use email and password instead.";
        default:
            return error.status >= 500
                ? "Google sign-in is temporarily unavailable. Please try again later."
                : "Google sign-in couldn't be completed. Please try again.";
    }
}

function Authentication({ dark }: { dark: boolean }) {
    const navigate = useNavigate();
    const { signIn, signInWithGoogle } = useAuth();
    const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();
    const language = "English";
    const [showPassword, setShowPassword] = useState(true);
    const [authMode, setAuthMode] = useState<AuthMode>("signIn");
    const [signupValues, setSignupValues] = useState<SignupValues>(initialSignupValues);
    const [fieldErrors, setFieldErrors] = useState<SignupErrors>({});
    const [registrationError, setRegistrationError] = useState("");
    const [loginError, setLoginError] = useState("");
    const [registrationSuccess, setRegistrationSuccess] = useState("");
    const [isRegistering, setIsRegistering] = useState(false);
    const [isLoggingIn, setIsLoggingIn] = useState(false);
    const [isGoogleSigningIn, setIsGoogleSigningIn] = useState(false);
    const [isGoogleReady, setIsGoogleReady] = useState(false);
    const [googleError, setGoogleError] = useState("");
    const submissionLock = useRef(false);
    const googleButtonRef = useRef<HTMLDivElement>(null);

    const authContent = {
        signIn: {
            title: "Welcome back",
            subtitle: "Sign in to continue to BGRemove AI",
        },
        signUp: {
            title: "Welcome to BGRemove AI",
            subtitle: "Create an account to get started.",
        },
    };

    const updateSignupValue = (field: SignupField, value: string) => {
        setSignupValues((current) => ({ ...current, [field]: value }));
        setFieldErrors((current) => ({
            ...current,
            [field]: undefined,
            ...(field === "password" ? { confirmPassword: undefined } : {}),
        }));
        setRegistrationError("");
        setLoginError("");
        setRegistrationSuccess("");
    };

    const changeMode = (mode: AuthMode) => {
        if (submissionLock.current) return;
        setAuthMode(mode);
        setFieldErrors({});
        setRegistrationError("");
        setLoginError("");
        if (mode === "signUp") setRegistrationSuccess("");
    };

    const handleRegistration = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (authMode !== "signUp" || submissionLock.current) return;

        setRegistrationError("");
        setRegistrationSuccess("");
        const errors = validateSignup(signupValues);
        setFieldErrors(errors);
        if (Object.keys(errors).length > 0) return;

        submissionLock.current = true;
        setIsRegistering(true);

        try {
            const email = signupValues.email.trim();
            await registerUser({
                name: signupValues.name.trim(),
                email,
                // Preserve the password exactly as entered; never trim or persist it.
                password: signupValues.password,
            });

            setSignupValues({ ...initialSignupValues, email });
            setAuthMode("signIn");
            setRegistrationSuccess("Account created. Sign in with your email to continue.");
        } catch (error) {
            setRegistrationError(registrationErrorMessage(error));
        } finally {
            submissionLock.current = false;
            setIsRegistering(false);
        }
    };

    const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (authMode !== "signIn" || submissionLock.current) return;

        setLoginError("");
        setRegistrationSuccess("");
        const errors = validateLogin(signupValues);
        setFieldErrors(errors);
        if (Object.keys(errors).length > 0) return;

        submissionLock.current = true;
        setIsLoggingIn(true);
        try {
            const email = signupValues.email.trim();
            await signIn({ email, password: signupValues.password });
            setSignupValues((current) => ({ ...current, email, password: "", confirmPassword: "" }));
            navigate("/dashboard");
        } catch (error) {
            if (error instanceof ApiError) {
                if (error.status === 401) setLoginError("Email or password is incorrect.");
                else if (error.status === 422) setLoginError("Enter a valid email address and password.");
                else if (error.status >= 500) setLoginError("Sign in is temporarily unavailable. Please try again later.");
                else setLoginError(error.message);
            } else {
                setLoginError("Unable to reach the server. Check your connection and try again.");
            }
        } finally {
            submissionLock.current = false;
            setIsLoggingIn(false);
        }
    };

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        if (authMode === "signUp") void handleRegistration(event);
        else void handleLogin(event);
    };

    const handleGoogleCredential = useCallback(async (credential: string) => {
        if (submissionLock.current) return;
        submissionLock.current = true;
        setGoogleError("");
        setIsGoogleSigningIn(true);

        try {
            // The GIS credential is exchanged by the backend; only its BGRemove token enters AuthContext.
            await signInWithGoogle(credential);
            navigate("/dashboard");
        } catch (error) {
            setGoogleError(googleErrorMessage(error));
        } finally {
            submissionLock.current = false;
            setIsGoogleSigningIn(false);
        }
    }, [navigate, signInWithGoogle]);

    useEffect(() => {
        if (!googleClientId) return;

        let disposed = false;
        let removeCredentialHandler: (() => void) | null = null;
        const buttonContainer = googleButtonRef.current;

        void loadGoogleIdentityServices()
            .then((google) => {
                if (disposed || !buttonContainer) return;

                removeCredentialHandler = initializeGoogleIdentity(
                    google,
                    googleClientId,
                    (response) => {
                        if (!response.credential) {
                            setGoogleError("Google did not return an account credential. Please try again.");
                            return;
                        }
                        void handleGoogleCredential(response.credential);
                    },
                );

                const width = Math.max(160, Math.min(400, Math.floor(buttonContainer.parentElement?.clientWidth || 400)));
                google.accounts.id.renderButton(buttonContainer, {
                    type: "standard",
                    theme: dark ? "filled_black" : "outline",
                    size: "large",
                    text: "continue_with",
                    shape: "rectangular",
                    logo_alignment: "left",
                    width,
                });
                setIsGoogleReady(true);
            })
            .catch(() => {
                if (!disposed) setGoogleError("Google sign-in could not be loaded. Use email and password instead.");
            });

        return () => {
            disposed = true;
            removeCredentialHandler?.();
            buttonContainer?.replaceChildren();
        };
    }, [googleClientId, handleGoogleCredential, dark]);

    const isSigningUp = authMode === "signUp";
    const isSubmitting = isRegistering || isLoggingIn || isGoogleSigningIn;
    const googleConfigurationError = googleClientId
        ? ""
        : "Google sign-in is unavailable because the web client ID is not configured.";

    return (
        <>
            <section className="authentication">
                <div className="top_title">
                    <div className="title_1">
                        <img id="web_logo" src={app_logo} alt="logo" />
                        Remove <span>BG</span>
                    </div>
                    <div className="general_req">
                        <Globe className="globe_icon" style={{ marginRight: "8px", color: "grey" }} />
                        <div className="language">
                            {language}
                            <img src={arrow_down} alt="" />
                        </div>
                        <Moon style={{ marginLeft: "12px", color: "grey" }} />
                    </div>
                </div>

                <section className="main-section">
                    <div className="main-section__container">
                        <div className="title_auth">{authContent[authMode].title}</div>
                        <div className="auth_desc">{authContent[authMode].subtitle}</div>

                        <div className="auth_btns">
                            <button
                                type="button"
                                disabled={isSubmitting}
                                className={`auth_btn ${authMode === "signIn" ? "active" : ""}`}
                                onClick={() => changeMode("signIn")}
                            >
                                Sign In
                            </button>
                            <button
                                type="button"
                                disabled={isSubmitting}
                                className={`auth_btn ${authMode === "signUp" ? "active" : ""}`}
                                onClick={() => changeMode("signUp")}
                            >
                                Sign Up
                            </button>
                        </div>

                        <div className="social_login">
                            {!isGoogleReady && !googleError && !googleConfigurationError && !isGoogleSigningIn && (
                                <div className="google-auth-status" role="status">Loading Google sign-in…</div>
                            )}
                            <div className="google-signin-option" hidden={!isGoogleReady || isSubmitting}>
                                <div className="social_btn google-signin-visual" aria-hidden="true">
                                    <FcGoogle size={24} />
                                    Continue with Google
                                </div>
                                <div className="google-button-host" ref={googleButtonRef} />
                            </div>
                            {isGoogleSigningIn && (
                                <div className="google-auth-status" role="status" aria-live="polite">
                                    <span className="auth-submit-spinner" aria-hidden="true" />
                                    Signing in with Google…
                                </div>
                            )}
                            {(googleError || googleConfigurationError) && <p className="google-auth-error" role="alert" aria-live="assertive">{googleError || googleConfigurationError}</p>}
                            <button type="button" className="social_btn">
                                <FaFacebookF size={22} color="#1877F2" />
                                Continue with Facebook
                            </button>

                        </div>

                        <div className="divider">
                            <span>or sign {isSigningUp ? "up" : "in"} with email</span>
                        </div>

                        <form className="auth-form" onSubmit={handleSubmit} noValidate>
                            <div className="field_section">
                                {isSigningUp && (
                                    <>
                                        <label className="field_name" htmlFor="signup-name">Name</label>
                                        <div className="field_box">
                                            <UserRoundIcon className="field_icon" aria-hidden="true" />
                                            <input
                                                id="signup-name"
                                                type="text"
                                                required
                                                disabled={isSubmitting}
                                                autoComplete="name"
                                                placeholder="i.e. john ternus"
                                                className="field_inputs"
                                                value={signupValues.name}
                                                aria-invalid={Boolean(fieldErrors.name)}
                                                aria-describedby={fieldErrors.name ? "signup-name-error" : undefined}
                                                onChange={(event) => updateSignupValue("name", event.target.value)}
                                            />
                                        </div>
                                        {fieldErrors.name && <p id="signup-name-error" className="auth-field-error">{fieldErrors.name}</p>}
                                    </>
                                )}

                                <label className="field_name" htmlFor={isSigningUp ? "signup-email" : "signin-email"}>Email Address</label>
                                <div className="field_box">
                                    <LucideMail className="field_icon" aria-hidden="true" />
                                    <input
                                        id={isSigningUp ? "signup-email" : "signin-email"}
                                        type="email"
                                        required={isSigningUp}
                                        disabled={isSubmitting}
                                        autoComplete="email"
                                        placeholder="i.e. xyz@example.com"
                                        className="field_inputs"
                                        value={signupValues.email}
                                        aria-invalid={Boolean(fieldErrors.email)}
                                        aria-describedby={fieldErrors.email ? (isSigningUp ? "signup-email-error" : "signin-email-error") : undefined}
                                        onChange={(event) => updateSignupValue("email", event.target.value)}
                                    />
                                </div>
                                {fieldErrors.email && <p id={isSigningUp ? "signup-email-error" : "signin-email-error"} className="auth-field-error">{fieldErrors.email}</p>}

                                <label className="field_name" htmlFor={isSigningUp ? "signup-password" : "signin-password"}>Password</label>
                                <div className="field_box">
                                    <LockKeyhole className="field_icon lock_icon" aria-hidden="true" />
                                    <input
                                        id={isSigningUp ? "signup-password" : "signin-password"}
                                        type={showPassword ? "password" : "text"}
                                        required={isSigningUp}
                                        disabled={isSubmitting}
                                        autoComplete={isSigningUp ? "new-password" : "current-password"}
                                        className="field_inputs"
                                        placeholder={isSigningUp ? "enter new password" : "enter your password"}
                                        value={signupValues.password}
                                        aria-invalid={Boolean(fieldErrors.password)}
                                        aria-describedby={fieldErrors.password ? (isSigningUp ? "signup-password-error" : "signin-password-error") : undefined}
                                        onChange={(event) => updateSignupValue("password", event.target.value)}
                                    />
                                    <button
                                        type="button"
                                        disabled={isSubmitting}
                                        className="password-visibility-toggle"
                                        aria-label={showPassword ? "Show password" : "Hide password"}
                                        onClick={() => setShowPassword((visible) => !visible)}
                                    >
                                        {showPassword ? <EyeIcon className="field_icon lock_icon" /> : <EyeOff className="field_icon lock_icon" />}
                                    </button>
                                </div>
                                {fieldErrors.password && <p id={isSigningUp ? "signup-password-error" : "signin-password-error"} className="auth-field-error">{fieldErrors.password}</p>}

                                {isSigningUp && (
                                    <>
                                        <label className="field_name" htmlFor="signup-confirm-password">Confirm Password</label>
                                        <div className="field_box">
                                            <LockKeyhole className="field_icon lock_icon" aria-hidden="true" />
                                            <input
                                                id="signup-confirm-password"
                                                type={showPassword ? "password" : "text"}
                                                required
                                                disabled={isSubmitting}
                                                autoComplete="new-password"
                                                className="field_inputs"
                                                placeholder="confirm new password"
                                                value={signupValues.confirmPassword}
                                                aria-invalid={Boolean(fieldErrors.confirmPassword)}
                                                aria-describedby={fieldErrors.confirmPassword ? "signup-confirm-password-error" : undefined}
                                                onChange={(event) => updateSignupValue("confirmPassword", event.target.value)}
                                            />
                                        </div>
                                        {fieldErrors.confirmPassword && <p id="signup-confirm-password-error" className="auth-field-error">{fieldErrors.confirmPassword}</p>}
                                    </>
                                )}

                                {!isSigningUp && (
                                    <Link to="/authentication/forgot-password" className="password_field">
                                        Forgot password?
                                    </Link>
                                )}
                            </div>

                            {registrationError && isSigningUp && (
                                <p className="auth-form-message auth-form-error" role="alert" aria-live="assertive">{registrationError}</p>
                            )}
                            {loginError && !isSigningUp && (
                                <p className="auth-form-message auth-form-error" role="alert" aria-live="assertive">{loginError}</p>
                            )}
                            {registrationSuccess && !isSigningUp && (
                                <p className="auth-form-message auth-form-success" role="status" aria-live="polite">{registrationSuccess}</p>
                            )}

                            {isSigningUp ? (
                                <button className="login auth-submit-button" type="submit" disabled={isSubmitting}>
                                    {isSubmitting ? <span className="auth-submit-spinner" aria-hidden="true" /> : null}
                                    {isSubmitting ? "Creating account…" : "Create Account"}
                                </button>
                            ) : (
                                <button className="login auth-submit-button" type="submit" disabled={isSubmitting}>
                                    {isSubmitting ? <span className="auth-submit-spinner" aria-hidden="true" /> : <LogIn style={{ marginRight: "8px" }} />}
                                    {isSubmitting ? "Signing in…" : "Sign In"}
                                </button>
                            )}
                        </form>

                        <div className="signup_line">
                            {authMode === "signIn" ? "Don't have an account?" : "Already have an account?"}
                            <span
                                role="button"
                                tabIndex={0}
                                onClick={() => changeMode(authMode === "signIn" ? "signUp" : "signIn")}
                                onKeyDown={(event) => {
                                    if (event.key === "Enter" || event.key === " ") {
                                        event.preventDefault();
                                        changeMode(authMode === "signIn" ? "signUp" : "signIn");
                                    }
                                }}
                            >
                                {authMode === "signIn" ? "Sign up" : "Sign in"}
                            </span>
                        </div>
                    </div>
                </section>
            </section>
        </>
    );
}

export default Authentication;
