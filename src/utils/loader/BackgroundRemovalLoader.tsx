import { Sparkles } from "lucide-react";
import "./BackgroundRemovalLoader.css";

interface BackgroundRemovalLoaderProps {
    visible: boolean;
    imageUrl?: string | null;
}

export default function BackgroundRemovalLoader({ visible, imageUrl }: BackgroundRemovalLoaderProps) {
    if (!visible) return null;
    return <div className="bgr-overlay" role="status" aria-live="polite" aria-label="Removing image background">
        <div className="bgr-loader">
            <div className="bgr-stage bgr-real-stage">
                {imageUrl && <img src={imageUrl} alt="Image being processed" className="bgr-processing-image" />}
                <div className="bgr-beam" />
            </div>
            <div className="bgr-status"><span><Sparkles size={16} /> Processing image…</span></div>
            <p className="bgr-description">Your image is being processed. This may take a moment.</p>
            <div className="bgr-bar" aria-label="Processing in progress"><div className="bgr-bar-fill" /></div>
            <div className="bgr-footer"><span className="bgr-pulse" /> Please keep this page open</div>
        </div>
    </div>;
}
