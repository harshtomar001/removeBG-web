import {EyeIcon, EyeOff} from "lucide-react";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./ForgotPassword.css";
import website_logo from '../assets/website_logo.jpg';

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5000";
const RESEND_SECONDS = 60;

type Step = 1 | 2;

async function post(path: string, body: unknown) {
    return fetch(`${API_URL}${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });
}


export default function ForgotPassword() {

    const navigate = useNavigate();




    const [step, setStep] = useState<Step>(1);
    const [email, setEmail] = useState("");
    const [otp, setOtp] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPw, setShowPw] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [cooldown, setCooldown] = useState(0);

    // resend countdown
    useEffect(() => {
        if (cooldown <= 0) return;
        const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
        return () => clearTimeout(t);
    }, [cooldown]);

    async function sendOtp(e?: FormEvent) {
        e?.preventDefault();
        if (loading) return;
        setError("");
        setLoading(true);
        try {
            const res = await post("/auth/forgot-password", { email });
            if (res.status === 429) {
                setError("Please wait a moment before requesting another code.");
                return;
            }
            setStep(2);
            setCooldown(RESEND_SECONDS);
        } catch {
            setError("Couldn't reach the server. Please try again.");
        } finally {
            setLoading(false);
        }
    }

    async function confirmReset(e: FormEvent) {

        e.preventDefault();
        if (loading) return;
        setError("");

        if (otp.length !== 6) return setError("Enter the 6-digit code.");
        if (newPassword.length < 8) return setError("Password must be at least 8 characters.");
        if (newPassword !== confirmPassword) return setError("Passwords don't match.");

        setLoading(true);
        try {
            const res = await post("/auth/reset-password", { email, otp, newPassword });
            if (res.ok) {
                navigate("/authentication", { replace: true });
            } else {
                setError("Invalid or expired code.");
            }
        } catch {
            setError("Couldn't reach the server. Please try again.");
        } finally {
            setLoading(false);
        }
    }

    function changeEmail() {
        setStep(1);
        setOtp("");
        setNewPassword("");
        setConfirmPassword("");
        setError("");
    }

    return (


        <div
            className="fp_shell"
            style={{
                padding: "24px",
                boxSizing: "border-box",
                borderRadius: "10px",
                background: "#f5f5f5",
                minHeight: "100vh",
            }}
        >

        <main
            className="fp_page"
            style={{
                display: "flex",
                width: "100%",
                height: "100vh",
                fontFamily: "Manrope, Poppins, sans-serif",
                color: "#111827",
                boxSizing: "border-box",
                borderRadius: "14px",
                border: "1px solid #d9d9d9",
                background: "#f5f5f5",
            }}
        >

            {/* ---------- hero ---------- */}

            <section className="fp_hero" style={{borderRadius: "16px"}} >
                <div className="fp_hero_inner">
                    <div className="fp_logo">

                        <img style={{height:"28px" , width: "28px" }} src={website_logo} ></img>


                        <span>Remove<span className="fp_logo_accent">BG</span></span>

                    </div>

                    <div className="fp_lock_card" aria-hidden="true">

                        <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#4338ca"
                             strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                            <rect x="4" y="11" width="16" height="10" rx="2" />
                            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                            <circle cx="12" cy="16" r="1.2" />
                        </svg>

                    </div>

                    <div>
                        <h1 className="fp_hero_title">Locked out? It happens.</h1>
                        <p className="fp_hero_text">
                            We'll email you a one-time code so you can choose a new password and get
                            back to removing backgrounds.
                        </p>
                    </div>

                    <ul className="fp_points">
                        <li><strong>Takes a minute.</strong> Enter your email, then the code.</li>
                        <li><strong>Secure.</strong> The code expires after 10 minutes.</li>
                    </ul>
                </div>
            </section>

            {/* ---------- form ---------- */}

            <section className="fp_form_side">
                <form
                    className="fp_form"
                    onSubmit={step === 1 ? sendOtp : confirmReset}
                    noValidate={false}
                >
                    <Link to="/authentication" className="fp_back">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                             strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M19 12H5M11 6l-6 6 6 6" />
                        </svg>
                        <span>Back to sign in</span>
                    </Link>

                    <div>
                        <h2 className="fp_title">
                            {step === 1 ? "Forgot your password?" : "Check your email"}
                        </h2>
                        <p className="fp_subtitle">
                            {step === 1
                                ? "No problem. Enter the email you signed up with and we'll send you a code."
                                : `We sent a 6-digit code to ${email}.`}
                        </p>
                    </div>

                    {/* email: always visible, locked on step 2 */}
                    <div className="fp_field">
                        <label htmlFor="fp_email">Email address</label>
                        <input
                            id="fp_email"
                            type="email"
                            required
                            autoComplete="email"
                            placeholder="you@example.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            disabled={step === 2}
                        />
                        {step === 2 && (
                            <button type="button" className="fp_link_btn" onClick={changeEmail}>
                                Change email
                            </button>
                        )}
                    </div>

                    {/* step 2 only */}
                    {step === 2 && (
                        <>
                            <div className="fp_field">
                                <label htmlFor="fp_otp">Verification code</label>
                                <input
                                    id="fp_otp"
                                    className="fp_otp_input"
                                    required
                                    inputMode="numeric"
                                    maxLength={6}
                                    autoComplete="one-time-code"
                                    placeholder="123456"
                                    value={otp}
                                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                                />
                            </div>

                            <div className="fp_field">
                                <label htmlFor="fp_new">New password</label>
                                <div className="fp_pw_wrap">
                                    <input
                                        id="fp_new"
                                        type={showPw ? "text" : "password"}
                                        required
                                        minLength={8}
                                        autoComplete="new-password"
                                        placeholder="At least 8 characters"
                                        value={newPassword}
                                        onChange={(e) => setNewPassword(e.target.value)}
                                    />
                                    <button
                                        type="button"
                                        className="fp_eye"
                                        onClick={() => setShowPw((s) => !s)}
                                        aria-label={showPw ? "Hide password" : "Show password"}
                                        aria-pressed={showPw}
                                    >
                                        {showPw ? <EyeIcon/> : <EyeOff/>}

                                    </button>
                                </div>
                            </div>

                            <div className="fp_field">
                                <label htmlFor="fp_confirm">Confirm new password</label>
                                <input
                                    id="fp_confirm"
                                    type={showPw ? "text" : "password"}
                                    required
                                    autoComplete="new-password"
                                    placeholder="Re-enter your password"
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                />
                            </div>
                        </>
                    )}

                    <p className="fp_error" role="alert" aria-live="polite">{error}</p>

                    <button type="submit" className="fp_primary_btn" disabled={loading}>
                        {loading ? <span className="fp_spinner" aria-hidden="true" /> : null}
                        <span>
              {loading
                  ? "Please wait…"
                  : step === 1 ? "Send code" : "Reset password"}
            </span>
                    </button>

                    {/* step 2 only */}
                    {step === 2 ? (
                        <button
                            type="button"
                            className="fp_link_btn fp_center"
                            disabled={cooldown > 0 || loading}
                            onClick={() => sendOtp()}
                        >
                            {cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
                        </button>
                    ) : (
                        <p className="fp_hint">
                            Didn't get it? Check your spam folder or try another email.
                        </p>
                    )}
                </form>
            </section>

        </main>

        </div>

    );
}