import { ArrowLeft, CheckCircle2, Eye, EyeOff, KeyRound, Mail, Moon, ShieldCheck, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import HeroSection from "./hero_section";
import { ApiError, apiRequest } from "../api/client";
import "./authentication.css";
import "./ForgotPassword.css";

// Password reset is not currently exposed by the FastAPI backend. Keep its
// existing optional service origin configurable while using the shared client.
const PASSWORD_API_BASE_URL = import.meta.env.VITE_PASSWORD_API_BASE_URL;
const RESEND_SECONDS = 60;
type Step = 1 | 2;

async function post(path: string, body: unknown) {
    return apiRequest(path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        baseUrl: PASSWORD_API_BASE_URL || undefined,
    });
}

export default function ForgotPassword({ dark, onToggleTheme }: { dark: boolean; onToggleTheme: () => void }) {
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

    useEffect(() => {
        if (cooldown <= 0) return;
        const timer = window.setTimeout(() => setCooldown((value) => value - 1), 1000);
        return () => window.clearTimeout(timer);
    }, [cooldown]);

    async function sendOtp(event?: FormEvent) {
        event?.preventDefault();
        if (loading) return;
        setError("");
        setLoading(true);
        try {
            const response = await post("/auth/forgot-password", { email });
            if (response.status === 429) {
                setError("Please wait a moment before requesting another code.");
                return;
            }
            if (!response.ok) {
                setError("We couldn't send a code to that address. Check the email and try again.");
                return;
            }
            setStep(2);
            setCooldown(RESEND_SECONDS);
        } catch (error) {
            if (error instanceof ApiError) {
                setError(error.status === 429
                    ? "Please wait a moment before requesting another code."
                    : "We couldn't send a code to that address. Check the email and try again.");
            } else {
                setError("Couldn't reach the server. Please try again.");
            }
        } finally {
            setLoading(false);
        }
    }

    async function confirmReset(event: FormEvent) {
        event.preventDefault();
        if (loading) return;
        setError("");
        if (otp.length !== 6) return setError("Enter the 6-digit code.");
        if (newPassword.length < 8) return setError("Password must be at least 8 characters.");
        if (newPassword !== confirmPassword) return setError("Passwords don't match.");

        setLoading(true);
        try {
            const response = await post("/auth/reset-password", { email, otp, newPassword });
            if (response.ok) navigate("/authentication", { replace: true });
            else setError("Invalid or expired code. Check it and try again.");
        } catch (error) {
            if (error instanceof ApiError) {
                setError("Invalid or expired code. Check it and try again.");
            } else {
                setError("Couldn't reach the server. Please try again.");
            }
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

    return <>
        <button className="auth-theme-toggle" aria-label="Toggle color theme" onClick={onToggleTheme}>
            {dark ? <Sun size={18}/> : <Moon size={18}/>}
        </button>
        <div className="page fp-auth-page">
            <div className="container">
                <HeroSection />
                <section className="authentication fp-authentication">
                    <form className="fp_form" onSubmit={step === 1 ? sendOtp : confirmReset}>
                        <Link to="/authentication" className="fp_back"><ArrowLeft size={17}/><span>Back to sign in</span></Link>

                        <div className="fp_intro">
                            <span className="fp_step-icon">{step === 1 ? <KeyRound size={22}/> : <CheckCircle2 size={22}/>}</span>
                            <div>
                                <h1 className="fp_title">{step === 1 ? "Forgot your password?" : "Check your email"}</h1>
                                <p className="fp_subtitle">{step === 1 ? "Enter the email address linked to your account and we'll send you a reset code." : `We sent a 6-digit code to ${email}.`}</p>
                            </div>
                        </div>

                        <div className="fp_progress" aria-label={`Step ${step} of 2`}>
                            <span className={step === 1 ? "current" : "complete"}><i>{step === 1 ? "1" : <CheckCircle2 size={13}/>}</i><b>Email</b></span>
                            <span className="track"/><span className={step === 2 ? "current" : "pending"}><i>2</i><b>Reset password</b></span>
                        </div>

                        <div className="fp_field">
                            <label htmlFor="fp_email">Email address</label>
                            <div className="fp_input-wrap"><Mail size={18}/><input id="fp_email" type="email" required autoComplete="email" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} disabled={step === 2}/></div>
                            {step === 2 && <button type="button" className="fp_inline-link" onClick={changeEmail}>Change email</button>}
                        </div>

                        {step === 2 && <>
                            <div className="fp_field">
                                <label htmlFor="fp_otp">Verification code</label>
                                <div className="fp_input-wrap"><ShieldCheck size={18}/><input id="fp_otp" className="fp_otp_input" required inputMode="numeric" maxLength={6} autoComplete="one-time-code" placeholder="000000" value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, ""))}/></div>
                                <span className="fp_field-hint">Enter the 6-digit code from your email.</span>
                            </div>

                            <div className="fp_field">
                                <label htmlFor="fp_new">New password</label>
                                <div className="fp_input-wrap"><KeyRound size={18}/><input id="fp_new" type={showPw ? "text" : "password"} required minLength={8} autoComplete="new-password" placeholder="At least 8 characters" value={newPassword} onChange={(event) => setNewPassword(event.target.value)}/><button type="button" className="fp_eye" onClick={() => setShowPw((value) => !value)} aria-label={showPw ? "Hide password" : "Show password"}>{showPw ? <EyeOff size={18}/> : <Eye size={18}/>}</button></div>
                            </div>

                            <div className="fp_field">
                                <label htmlFor="fp_confirm">Confirm new password</label>
                                <div className="fp_input-wrap"><KeyRound size={18}/><input id="fp_confirm" type={showPw ? "text" : "password"} required autoComplete="new-password" placeholder="Re-enter your password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)}/></div>
                            </div>
                        </>}

                        {error && <p className="fp_error" role="alert" aria-live="polite">{error}</p>}
                        <button type="submit" className="fp_primary_btn" disabled={loading}>
                            {loading ? <span className="fp_spinner" aria-hidden="true"/> : null}
                            {loading ? "Please wait…" : step === 1 ? "Send reset code" : "Reset password"}
                        </button>

                        {step === 2 ? <button type="button" className="fp_resend" disabled={cooldown > 0 || loading} onClick={() => void sendOtp()}>{cooldown > 0 ? `Resend code in ${cooldown}s` : "Didn't get a code? Resend"}</button> : <p className="fp_hint">The reset code expires after 10 minutes. Check your spam folder if it doesn't arrive.</p>}
                        <div className="fp_secure-note"><ShieldCheck size={16}/><span>Your account stays secure. We never ask for your current password.</span></div>
                    </form>
                </section>
            </div>
        </div>
    </>;
}
