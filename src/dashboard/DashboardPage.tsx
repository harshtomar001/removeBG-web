import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Activity, ArrowDownToLine, ArrowRight, ChevronLeft, ChevronRight, CircleHelp, Clock3, Copy, History, Home, Image, LayoutDashboard, LogOut, Settings, ShieldCheck, Upload, UserRound, WandSparkles, X, Trash2 } from "lucide-react";
import Toolbar from "../home/toolbar";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../api/client";
import { deleteImageHistoryRecord, getImageAsset, getImageHistory, type ImageHistoryPage, type ImageHistoryRecord } from "../api/imageHistory";
import "./DashboardPage.css";

type Section = "overview" | "history" | "settings" | "profile" | "privacy";
const HISTORY_PAGE_SIZE = 12;

const sections: Array<{ id: Section; label: string; icon: typeof Home }> = [
    { id:"overview", label:"Overview", icon:LayoutDashboard },
    { id:"history", label:"History", icon:History },
    { id:"settings", label:"Settings", icon:Settings },
];

export default function DashboardPage({ dark, onToggleTheme }: { dark: boolean; onToggleTheme: () => void }) {
    const navigate = useNavigate();
    const location = useLocation();
    const { user, signOut } = useAuth();
    useEffect(() => { window.scrollTo({ top: 0, behavior: "auto" }); }, [location.pathname]);
    const pathSection = location.pathname.split("/")[2] as Section | undefined;
    const section: Section = ["overview", "history", "settings", "profile", "privacy"].includes(pathSection ?? "") ? pathSection! : "history";
    const [notice, setNotice] = useState("");
    const [page, setPage] = useState(1);
    const [retry, setRetry] = useState(0);
    const [historyLoad, setHistoryLoad] = useState<{ key: string; data: ImageHistoryPage | null; error: string | null } | null>(null);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [preview, setPreview] = useState<{ item: ImageHistoryRecord; src: string } | null>(null);
    const showHistory = section === "history" || section === "overview";
    const historyKey = `${user?.id ?? "guest"}:${page}:${retry}`;
    const historyPage = historyLoad?.key === historyKey ? historyLoad.data : null;
    const historyError = historyLoad?.key === historyKey ? historyLoad.error : null;
    const historyLoading = showHistory && historyLoad?.key !== historyKey;

    useEffect(() => {
        if (!showHistory || historyLoad?.key === historyKey) return;
        const controller = new AbortController();
        void getImageHistory(page, HISTORY_PAGE_SIZE, controller.signal)
            .then((data) => setHistoryLoad({ key: historyKey, data, error: null }))
            .catch((error: unknown) => {
                if (controller.signal.aborted) return;
                const message = error instanceof ApiError && error.status === 401
                    ? "Your session has expired. Please sign in again to view your history."
                    : error instanceof Error ? error.message : "Couldn't load your image history.";
                setHistoryLoad({ key: historyKey, data: null, error: message });
            });
        return () => controller.abort();
    }, [showHistory, page, retry, historyKey, historyLoad]);
    const selectSection = (target: Section) => navigate(target === "history" ? "/dashboard" : `/dashboard/${target}`);
    const title = section === "history" ? "Your History" : section === "settings" ? "Settings" : section === "profile" ? "Your Profile" : section === "privacy" ? "Privacy & Data" : "Your Dashboard";
    const subtitle = section === "history" ? "Access and manage your previously edited images" : section === "settings" ? "Set the look and starting point for your workspace" : section === "profile" ? "View the details connected to your account" : section === "privacy" ? "See how your account and image data are handled" : "A quick look at your recent background removals";

    const downloadItem = async (item: ImageHistoryRecord) => {
        try {
            const blob = await getImageAsset(item.id, item.status === "completed" ? "processed" : "original");
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = item.status === "completed" ? `${item.original_filename.replace(/\.[^.]+$/, "")}_background_removed.png` : item.original_filename;
            link.click();
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        } catch (error) {
            setNotice(error instanceof Error ? error.message : "Couldn't download this image.");
        }
    };

    const copyImage = async (item: ImageHistoryRecord) => {
        try {
            const blob = await getImageAsset(item.id, item.status === "completed" ? "processed" : "original");
            if (navigator.clipboard && "write" in navigator.clipboard && "ClipboardItem" in window) {
                await navigator.clipboard.write([new ClipboardItem({ [blob.type || "image/png"]: blob })]);
                setNotice(`${item.original_filename} copied to clipboard`);
            } else setNotice("Clipboard image copy is unavailable in this browser");
        } catch { setNotice("Couldn't copy this image"); }
    };

    const deleteItem = async (item: ImageHistoryRecord) => {
        if (!window.confirm(`Delete “${item.original_filename}” from your history? This also removes its stored image files.`)) return;
        setDeletingId(item.id);
        try {
            await deleteImageHistoryRecord(item.id);
            const nextTotal = Math.max(0, (historyPage?.total ?? 0) - 1);
            setHistoryLoad((previous) => previous?.key === historyKey && previous.data ? {
                key: historyKey,
                error: null,
                data: { ...previous.data, items: previous.data.items.filter((entry) => entry.id !== item.id), total: nextTotal, total_pages: Math.ceil(nextTotal / HISTORY_PAGE_SIZE) },
            } : previous);
            if (historyPage?.items.length === 1 && page > 1) setPage(page - 1);
            else setRetry((value) => value + 1);
            setNotice("Image deleted from your history");
        } catch (error) {
            setNotice(error instanceof Error ? error.message : "Couldn't delete this image. Please try again.");
        } finally {
            setDeletingId(null);
        }
    };

    return <div className="dashboard-page">
        <Toolbar onLogin={() => navigate("/authentication")} dark={dark} onToggleTheme={onToggleTheme} showDashboard />
        <div className="dashboard-body">
            <aside className="dashboard-sidebar">
                <button className="dashboard-upload" onClick={() => navigate("/")}><Upload size={18}/>Upload Image</button>
                <div className="dashboard-side-label">WORKSPACE</div>
                <nav aria-label="Dashboard sections">{sections.map(({id,label,icon:Icon}) => <button key={id} className={section === id ? "selected" : ""} onClick={() => selectSection(id)}><Icon size={19}/><span>{label}</span>{id === "history" && <i>{historyPage?.total ?? "—"}</i>}</button>)}</nav>
                <div className="dashboard-side-label dashboard-account-label">ACCOUNT</div>
                <nav><button className={section === "profile" ? "selected" : ""} onClick={() => selectSection("profile")}><UserRound size={19}/><span>Profile</span></button><button className={section === "privacy" ? "selected" : ""} onClick={() => selectSection("privacy")}><ShieldCheck size={19}/><span>Privacy</span></button><button onClick={() => navigate("/faq")}><CircleHelp size={19}/><span>Help & Support</span></button></nav>
                <div className="dashboard-sidebar-promo"><span className="promo-spark"><WandSparkles size={23}/></span><strong>Make every image stand out.</strong><small>Fast · Accurate · Free</small><button onClick={() => navigate("/")}>Remove a background <ArrowRight size={14}/></button></div>
                <button className="dashboard-signout" onClick={() => { void signOut().catch(() => undefined).finally(() => navigate("/")); }}><LogOut size={17}/>Back to guest mode</button>
            </aside>

            <main className="dashboard-content">
                <section className="dashboard-panel">
                    <header className="dashboard-page-heading">
                        <div className="dashboard-heading-icon">{section === "history" ? <History size={27}/> : section === "settings" ? <Settings size={25}/> : section === "profile" ? <UserRound size={25}/> : section === "privacy" ? <ShieldCheck size={25}/> : <Activity size={25}/>}</div>
                        <div><h1>{title}</h1><p>{subtitle}</p></div>
                        {section === "history" && historyPage && <span className="history-total-count">{historyPage.total} {historyPage.total === 1 ? "image" : "images"}</span>}
                    </header>

                    {section === "overview" && <>
                        <div className="dashboard-welcome"><div><span>YOUR CREATIVE WORKSPACE</span><h2>Welcome back, {user?.name ?? "Harsh"}</h2><p>Your images are ready when inspiration strikes.</p></div><button onClick={() => navigate("/")}><Upload size={17}/>New image</button></div>
                        <div className="dashboard-stats"><article><span className="stat-icon blue"><Image size={18}/></span><small>Total images</small><strong>{historyPage?.total ?? (historyLoading ? "…" : "—")}</strong><em>Saved to your account</em></article><article><span className="stat-icon purple"><Activity size={18}/></span><small>Completed on this page</small><strong>{historyPage?.items.filter((item) => item.status === "completed").length ?? (historyLoading ? "…" : "—")}</strong><em>Out of {historyPage?.items.length ?? 0} loaded</em></article><article><span className="stat-icon green"><Clock3 size={18}/></span><small>Latest upload</small><strong>{historyPage?.items[0] ? new Date(historyPage.items[0].created_at).toLocaleDateString() : historyLoading ? "…" : "—"}</strong><em>From your history</em></article></div>
                        <div className="dashboard-section-row"><div><h2>Recent images</h2><p>Your latest edits at a glance.</p></div><button onClick={() => selectSection("history")}>View history <ArrowRight size={15}/></button></div>
                        {historyError ? <HistoryError message={historyError} onRetry={() => setRetry((value) => value + 1)}/> : historyLoading ? <HistorySkeletonGrid count={4}/> : historyPage?.items.length ? <HistoryGrid items={historyPage.items.slice(0,4)} deletingId={deletingId} onDownload={downloadItem} onCopy={copyImage} onDelete={deleteItem} onPreview={(item, src) => setPreview({ item, src })} onNotice={setNotice}/> : <div className="dashboard-empty"><span><Image size={25}/></span><strong>No images yet</strong><p>Processed images will appear here after you sign in and remove a background.</p><button onClick={() => navigate("/")}><Upload size={16}/>Remove a background</button></div>}
                    </>}

                    {section === "history" && <>
                        <div className="dashboard-history-toolbar"><p>Images processed while signed in are saved to your account.</p>{historyPage && <span>Page {historyPage.page} of {Math.max(historyPage.total_pages,1)}</span>}</div>
                        {historyError ? <HistoryError message={historyError} onRetry={() => setRetry((value) => value + 1)}/> : historyLoading ? <HistorySkeletonGrid count={HISTORY_PAGE_SIZE}/> : historyPage?.items.length ? <HistoryGrid items={historyPage.items} deletingId={deletingId} onDownload={downloadItem} onCopy={copyImage} onDelete={deleteItem} onPreview={(item, src) => setPreview({ item, src })} onNotice={setNotice}/> : historyPage && <div className="dashboard-empty"><span><Image size={25}/></span><strong>No processed images yet</strong><p>Images you process while signed in will appear here.</p><button onClick={() => navigate("/")}><Upload size={16}/>Remove a background</button></div>}
                        {historyPage && historyPage.total_pages > 1 && <div className="dashboard-pagination"><button aria-label="Previous page" onClick={() => setPage(Math.max(1,page-1))} disabled={page <= 1 || historyLoading}><ChevronLeft size={18}/></button><span>Page {page} of {historyPage.total_pages}</span><button aria-label="Next page" onClick={() => setPage(Math.min(historyPage.total_pages,page+1))} disabled={page >= historyPage.total_pages || historyLoading}><ChevronRight size={18}/></button></div>}
                    </>}

                    {section === "settings" && <div className="dashboard-settings-page">
                        <section className="dashboard-preference-card dashboard-appearance-card"><span className="preference-icon"><Settings size={19}/></span><div className="preference-copy"><small>APPEARANCE</small><h2>Theme</h2><p>Choose the look you prefer across BGRemove AI.</p></div><div className="preference-current"><i className={dark ? "is-dark" : "is-light"}/>{dark ? "Dark" : "Light"} mode</div><button onClick={onToggleTheme}>Switch to {dark ? "light" : "dark"}</button></section>
                        <div className="dashboard-settings-heading"><h2>Workspace shortcuts</h2><p>Jump straight into the part of your dashboard you use most.</p></div>
                        <div className="dashboard-workspace-shortcuts"><button onClick={() => selectSection("overview")}><span><LayoutDashboard size={18}/></span><strong>Overview</strong><small>See your dashboard summary</small><ArrowRight size={16}/></button><button onClick={() => selectSection("history")}><span><History size={18}/></span><strong>History</strong><small>Browse your recent edits</small><ArrowRight size={16}/></button></div>
                        <button className="dashboard-account-link" onClick={() => selectSection("profile")}><span><UserRound size={19}/></span><span><strong>Account details</strong><small>{user?.email ?? "View your profile information"}</small></span><ArrowRight size={16}/></button>
                    </div>}
                    {section === "profile" && <ProfileDetails user={user} />}
                    {section === "privacy" && <PrivacyDetails user={user} />}
                </section>
                <footer className="dashboard-footer"><span>BGRemove AI Dashboard</span><span>History is synced to your account.</span></footer>
            </main>
        </div>
        {notice && <div className="dashboard-toast" role="status">{notice}<button onClick={() => setNotice("")}>Dismiss</button></div>}
        {preview && <div className="history-preview-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setPreview(null); }}><section className="history-preview-dialog" role="dialog" aria-modal="true" aria-labelledby="history-preview-title"><header><div><h2 id="history-preview-title">{preview.item.original_filename}</h2><p>{formatDate(preview.item.created_at)} · {formatBytes(preview.item.size_bytes)}</p></div><button aria-label="Close preview" onClick={() => setPreview(null)}><X size={19}/></button></header><img src={preview.src} alt={`Preview of ${preview.item.original_filename}`}/><footer><span className={`history-status status-${preview.item.status}`}>{preview.item.status}</span>{preview.item.model_used && <span>Model: {preview.item.model_used}</span>}<button onClick={() => void downloadItem(preview.item)}><ArrowDownToLine size={16}/>Download</button></footer></section></div>}
    </div>;
}

function ProfileDetails({ user }: { user: ReturnType<typeof useAuth>["user"] }) {
    const initials = user?.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "U";
    const memberSince = user?.created_at ? new Date(user.created_at).toLocaleDateString(undefined, { month: "long", year: "numeric" }) : "—";
    return <div className="profile-page-content">
        <section className="profile-overview-card">
            <div className="profile-page-avatar">{initials}</div>
            <div className="profile-page-identity"><span className="profile-account-status"><i/> Active account</span><h2>{user?.name ?? "Account"}</h2><p>{user?.email ?? ""}</p></div>
        </section>
        <section className="profile-info-card">
            <div className="profile-info-heading"><span><UserRound size={18}/></span><div><h2>Personal information</h2><p>These details are associated with your account.</p></div></div>
            <div className="profile-fields"><div><small>Full name</small><strong>{user?.name || "—"}</strong></div><div><small>Email address</small><strong>{user?.email || "—"}</strong></div><div><small>Member since</small><strong>{memberSince}</strong></div><div><small>Account status</small><strong className="profile-active-value"><i/> Active</strong></div></div>
        </section>
        <section className="profile-security-note"><span><ShieldCheck size={20}/></span><div><strong>Your account is protected</strong><p>Your sign-in details are managed securely. Contact support if you need help with your account.</p></div></section>
    </div>;
}

function PrivacyDetails({ user }: { user: ReturnType<typeof useAuth>["user"] }) {
    const navigate = useNavigate();
    return <div className="dashboard-privacy-page">
        <section className="privacy-intro-card"><span><ShieldCheck size={21}/></span><div><h2>Your data, clearly explained</h2><p>Here is what this version of BGRemove AI uses while you work.</p></div></section>
        <div className="privacy-detail-grid">
            <article><span className="privacy-detail-icon account"><UserRound size={19}/></span><small>ACCOUNT</small><h3>Account information</h3><p>Your signed-in account uses the name and email address shown on your profile.</p><strong>{user?.email ?? "Signed-in account"}</strong></article>
            <article><span className="privacy-detail-icon image"><Image size={19}/></span><small>IMAGE PROCESSING</small><h3>Uploaded images</h3><p>When you remove a background, the image is sent to the configured BGRemove API service for processing.</p></article>
            <article><span className="privacy-detail-icon history"><History size={19}/></span><small>DASHBOARD HISTORY</small><h3>Saved image records</h3><p>History shows records associated with your account. Image previews and downloads use authenticated image endpoints.</p></article>
            <article><span className="privacy-detail-icon controls"><Settings size={19}/></span><small>YOUR CONTROLS</small><h3>Privacy settings</h3><p>This version does not provide separate image retention or privacy preference controls.</p></article>
        </div>
        <button className="privacy-help-link" onClick={() => navigate("/faq")}><CircleHelp size={17}/>Questions about your data? Visit Help & Support <ArrowRight size={15}/></button>
    </div>;
}

function HistoryGrid({ items, deletingId, onDownload, onCopy, onDelete, onPreview, onNotice }: { items: ImageHistoryRecord[]; deletingId: string | null; onDownload: (item: ImageHistoryRecord) => void; onCopy: (item: ImageHistoryRecord) => void; onDelete: (item: ImageHistoryRecord) => void; onPreview: (item: ImageHistoryRecord, src: string) => void; onNotice: (message: string) => void }) {
    return <div className="dashboard-history-grid">{items.map((item) => <HistoryCard key={item.id} item={item} deleting={deletingId === item.id} onDownload={onDownload} onCopy={onCopy} onDelete={onDelete} onPreview={onPreview} onNotice={onNotice}/>)}</div>;
}

function HistoryCard({ item, deleting, onDownload, onCopy, onDelete, onPreview, onNotice }: { item: ImageHistoryRecord; deleting: boolean; onDownload: (item: ImageHistoryRecord) => void; onCopy: (item: ImageHistoryRecord) => void; onDelete: (item: ImageHistoryRecord) => void; onPreview: (item: ImageHistoryRecord, src: string) => void; onNotice: (message: string) => void }) {
    const [src, setSrc] = useState<string | null>(null);
    const [imageUnavailable, setImageUnavailable] = useState(false);
    useEffect(() => {
        const controller = new AbortController();
        let objectUrl: string | null = null;
        const loadPreview = async () => {
            try {
                let blob: Blob;
                if (item.status === "completed") {
                    try { blob = await getImageAsset(item.id, "processed", controller.signal); }
                    catch {
                        if (controller.signal.aborted) return;
                        blob = await getImageAsset(item.id, "original", controller.signal);
                    }
                } else blob = await getImageAsset(item.id, "original", controller.signal);
                if (controller.signal.aborted) return;
                objectUrl = URL.createObjectURL(blob);
                setSrc(objectUrl);
            } catch {
                if (!controller.signal.aborted) setImageUnavailable(true);
            }
        };
        void loadPreview();
        return () => { controller.abort(); if (objectUrl) URL.revokeObjectURL(objectUrl); };
    }, [item.id, item.status]);
    return <article className="dashboard-history-card">
        <div className="history-image-wrap"><button className="history-preview-trigger" onClick={() => src && onPreview(item, src)} disabled={!src} aria-label={`Preview ${item.original_filename}`}>{src ? <img src={src} alt={item.original_filename}/> : imageUnavailable ? <span className="history-image-unavailable"><Image size={24}/>Preview unavailable</span> : <span className="history-image-loading" aria-label="Loading image preview"/>}</button><span className={`history-status status-${item.status}`}>{item.status}</span></div>
        <div className="history-card-footer"><div className="history-card-title"><strong title={item.original_filename}>{item.original_filename}</strong><small><Clock3 size={12}/>{formatDate(item.created_at)}</small><small>{formatBytes(item.size_bytes)}{item.model_used ? ` · ${item.model_used}` : ""}</small></div><div className="history-card-actions"><button aria-label={`Download ${item.original_filename}`} title="Download image" onClick={() => void onDownload(item)}><ArrowDownToLine size={16}/></button><button aria-label={`Copy ${item.original_filename}`} title="Copy image" onClick={() => void onCopy(item)}><Copy size={15}/></button><button aria-label={`Delete ${item.original_filename}`} title="Delete from history" disabled={deleting} onClick={() => onDelete(item)}><Trash2 size={15}/></button><button className="history-info-button" aria-label={`Image details for ${item.original_filename}`} title="Image details" onClick={() => onNotice(`${item.original_filename} · ${item.content_type} · ${formatBytes(item.size_bytes)} · ${item.status}${item.model_used ? ` · ${item.model_used}` : ""}`)}><CircleHelp size={15}/></button></div></div>
    </article>;
}

function HistorySkeletonGrid({ count }: { count: number }) {
    return <div className="dashboard-history-grid" aria-label="Loading image history" aria-busy="true">{Array.from({ length: count }, (_, index) => <article className="dashboard-history-skeleton" key={index}><span/><div><i/><i/><i/></div></article>)}</div>;
}

function HistoryError({ message, onRetry }: { message: string; onRetry: () => void }) {
    return <div className="dashboard-history-error" role="alert"><span><CircleHelp size={21}/></span><div><strong>History couldn’t load</strong><p>{message}</p></div><button onClick={onRetry}>Try again</button></div>;
}

function formatDate(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

function formatBytes(size: number): string {
    if (!Number.isFinite(size) || size < 0) return "Size unavailable";
    if (size < 1024) return `${size} B`;
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(0)} KB`;
    return `${(size / (1024 * 1024)).toFixed(2)} MB`;
}
