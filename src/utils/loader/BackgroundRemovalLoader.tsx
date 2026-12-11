import { Sparkles } from "lucide-react";
import type { BackgroundRemovalJobStatus } from "../../api/backgroundRemoval";
import "./BackgroundRemovalLoader.css";

interface BackgroundRemovalLoaderProps {
    visible: boolean;
    imageUrl?: string | null;
    status?: BackgroundRemovalJobStatus | null;
}

export default function BackgroundRemovalLoader({ visible, imageUrl, status }: BackgroundRemovalLoaderProps) {
    if (!visible) return null;

    const isQueued = status === "pending" || status === "queued";
    const statusLabel = isQueued ? "Queued for processing…" : "Processing image…";
    const statusDescription = isQueued
        ? "Your image is queued and will begin processing shortly."
        : "Your image is being processed. This may take a moment.";

    return <div className="bgr-overlay" role="status" aria-live="polite" aria-label="Removing image background">
        <div className="bgr-loader">
            <div className="bgr-stage bgr-real-stage">
                {imageUrl && <img src={imageUrl} alt="Image being processed" className="bgr-processing-image" />}
                <div className="bgr-beam" />
            </div>
            <div className="bgr-status"><span><Sparkles size={16} /> {statusLabel}</span></div>
            <p className="bgr-description">{statusDescription}</p>
            <div className="bgr-bar" aria-label="Processing in progress"><div className="bgr-bar-fill" /></div>
            <div className="bgr-footer"><span className="bgr-pulse" /> Please keep this page open</div>
        </div>
    </div>;
}
