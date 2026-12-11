import { useEffect, useRef, useState } from "react";
import {
    Image as ImageIcon,
    RefreshCw,
    Upload,
    FileImage,
    ShieldCheck,
    Sparkles,
    Pencil,
    WandSparkles,
    ZoomIn,
    ZoomOut,
    Maximize,
    LoaderCircle,
    X,
} from "lucide-react";
import BackgroundRemovalLoader from "../utils/loader/BackgroundRemovalLoader";
import "./ImagePreview.css";
import { useNavigate } from "react-router-dom";
import { useSelectedImage } from "../context/SelectedImageContext";
import { removeBackground, type BackgroundRemovalJobStatus } from "../api/backgroundRemoval";
import WorkspaceStatus from "./WorkspaceStatus";

interface ImagePreviewProps {
    image?: File | null;
    onReplaceImage?: (file: File) => void;
    onRemoveBackground?: () => void;
    onEditImage?: () => void;
}

export default function ImagePreview({
                                         image,
                                         onReplaceImage,
                                         onEditImage,
                                     }: ImagePreviewProps) {
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const [jobStatus, setJobStatus] = useState<BackgroundRemovalJobStatus | null>(null);
    const [zoom, setZoom] = useState(1);
    const [processingError, setProcessingError] = useState("");
    const [dimensions, setDimensions] = useState("Reading image…");
    const [fullscreen, setFullscreen] = useState(false);
    const frameRef = useRef<HTMLDivElement>(null);
    const abortControllerRef = useRef<AbortController | null>(null);

    const navigate = useNavigate();

    const { setProcessedImage, setProcessedImageId } = useSelectedImage();

    // Create and clean up the preview URL when the selected image changes.
    useEffect(() => {

        if (!image) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setPreviewUrl(null);
            return;
        }

        const url = URL.createObjectURL(image);
        setPreviewUrl(url);

        return () => URL.revokeObjectURL(url);
    }, [image]);

    const imageUrl = previewUrl;

    useEffect(() => {
        if (!previewUrl) return;
        const probe = new Image();
        probe.onload = () => setDimensions(`${probe.naturalWidth} × ${probe.naturalHeight} px`);
        probe.onerror = () => setDimensions("Unavailable");
        probe.src = previewUrl;
    }, [previewUrl]);

    useEffect(() => {
        const update = () => setFullscreen(document.fullscreenElement === frameRef.current);
        document.addEventListener("fullscreenchange", update);
        return () => document.removeEventListener("fullscreenchange", update);
    }, []);

    useEffect(() => {
        return () => {
            abortControllerRef.current?.abort();
        };
    }, []);

    const imageName = image?.name || "No image selected";

    const imageSize = image
        ? `${(image.size / (1024 * 1024)).toFixed(2)} MB`
        : "—";

    const handleReplaceImage = () => {
        fileInputRef.current?.click();
    };

    const handleFileChange = (
        event: React.ChangeEvent<HTMLInputElement>,
    ) => {
        const file = event.target.files?.[0];

        if (!file || !file.type.startsWith("image/")) {
            event.target.value = "";
            return;
        }

        setIsProcessing(false);
        onReplaceImage?.(file);

        // Allow the same file to be selected again.
        event.target.value = "";
    };

    const handleRemoveBackground = async () => {
        if (!image || isProcessing) return;

        abortControllerRef.current?.abort();
        const controller = new AbortController();
        abortControllerRef.current = controller;

        setIsProcessing(true);
        setJobStatus("pending");
        setProcessingError("");
        setProcessedImage(null);
        setProcessedImageId(null);

        try {
            const { blob: resultBlob, imageId } = await removeBackground(image, {
                signal: controller.signal,
                onStatusChange: setJobStatus,
            });

            if (!resultBlob.type.startsWith("image/")) {
                throw new Error(
                    "The server did not return a valid image."
                );
            }

            setProcessedImage(resultBlob);
            setProcessedImageId(imageId);

            const imageName = encodeURIComponent(image.name);

            navigate(`/result/${imageName}`);

        } catch (error) {
            if (error instanceof DOMException && error.name === "AbortError") {
                return;
            }
            console.error("Background removal failed:", error);

            const message = error instanceof Error
                ? error.message
                : "Background removal failed. Please try again.";

            setProcessingError(message);

        } finally {
            if (abortControllerRef.current === controller) {
                abortControllerRef.current = null;
            }
            setIsProcessing(false);
            setJobStatus(null);
        }
    };

    return (
        <main className="preview-workspace">
            <WorkspaceStatus view="workspace" processing={isProcessing} />

            {/* Page heading */}
            <header className="preview-heading">
                <span className="preview-eyebrow">
                    <WandSparkles size={15} />
                    AI Background Remover
                </span>

                <h1>Your image is ready to process</h1>

                <p>
                    Remove the background and make your subject stand out.
                </p>
            </header>

            {/* Main workspace */}
            <div className="preview-layout">

                {/* Original image */}
                <article className="original-image-card" onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); const file = event.dataTransfer.files[0]; if (file?.type.startsWith('image/')) onReplaceImage?.(file); }}>

                    <div className="original-image-frame" ref={frameRef}>
                        {imageUrl ? (
                            <img
                                src={imageUrl}
                                key={imageUrl}
                                alt={`Original image: ${imageName}`}
                                className="original-image"
                                style={{ transform: `scale(${zoom})` }}
                            />
                        ) : (
                            <div className="preview-empty-state">
                                <div className="preview-empty-icon">
                                    <FileImage size={34} />
                                </div>

                                <h3>No image selected</h3>

                                <p>
                                    Upload an image to preview it here.
                                </p>

                                <button
                                    type="button"
                                    className="preview-upload-button"
                                    onClick={handleReplaceImage}
                                >
                                    <Upload size={16} />
                                    Upload Image
                                </button>
                            </div>
                        )}

                        {imageUrl && (
                            <span className="original-image-badge">
                                <ImageIcon size={14} />
                                Original Image
                            </span>
                        )}
                    </div>

                    <div className="workspace-image-tools" aria-label="Image zoom controls">
                        <span>Preview</span>
                        <button type="button" title="Zoom out" aria-label="Zoom out" onClick={() => setZoom((value) => Math.max(.5, value - .1))}><ZoomOut size={16}/></button>
                        <span>{Math.round(zoom * 100)}%</span>
                        <button type="button" title="Zoom in" aria-label="Zoom in" onClick={() => setZoom((value) => Math.min(2, value + .1))}><ZoomIn size={16}/></button>
                        <button type="button" title={fullscreen ? "Exit fullscreen" : "Fullscreen preview"} aria-label={fullscreen ? "Exit fullscreen" : "Fullscreen preview"} onClick={() => { if (!frameRef.current) return; if (document.fullscreenElement) void document.exitFullscreen(); else void frameRef.current.requestFullscreen(); }}><Maximize size={16}/></button>
                        {fullscreen && <button type="button" title="Fit image" aria-label="Fit image" onClick={() => setZoom(1)}><X size={16}/></button>}
                    </div>

                    <button
                        type="button"
                        className="replace-image-button"
                        onClick={handleReplaceImage}
                    >
                        <RefreshCw size={17} />
                        Replace Image
                    </button>

                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        className="preview-file-input"
                        onChange={handleFileChange}
                    />
                </article>

                {/* Image details and actions */}
                <aside className="preview-sidebar">

                    {/* Image details */}
                    <div className="image-details-card">
                        <div className="details-heading">
                            <span className="details-icon">
                                <FileImage size={18} />
                            </span>

                            <h2>Image Details</h2>
                        </div>

                        <div className="detail-item">
                            <span>File name</span>
                            <strong title={imageName}>
                                {imageName}
                            </strong>
                        </div>

                        <div className="detail-item">
                            <span>Dimensions</span>
                            <strong>
                                {dimensions}
                            </strong>
                        </div>

                        <div className="detail-item">
                            <span>File size</span>
                            <strong>{imageSize}</strong>
                        </div>
                        <div className="detail-item">
                            <span>Format</span>
                            <strong>{image?.type.replace("image/", "").toUpperCase() || "—"}</strong>
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="preview-actions">
                        <button
                            type="button"
                            className="preview-primary-button"
                            onClick={handleRemoveBackground}
                            disabled={!imageUrl || isProcessing}
                        >
                            {isProcessing ? <LoaderCircle size={17} className="processing-spinner" /> : <Sparkles size={17} />}

                            {isProcessing
                                ? (jobStatus === "queued" || jobStatus === "pending" ? "Queued..." : "Processing...")
                                : "Remove Background"}

                            <span className="button-arrow">›</span>
                        </button>

                        <button
                            type="button"
                            className="preview-secondary-button"
                            onClick={onEditImage}
                            disabled={!imageUrl || !onEditImage}
                        >
                            <Pencil size={17} />
                            Edit Image
                        </button>
                    </div>
                    {processingError && <p className="processing-error" role="alert">{processingError}</p>}

                    {/* Privacy notice */}
                    <div className="preview-privacy-notice">
                        <span className="privacy-icon">
                            <ShieldCheck size={19} />
                        </span>

                        <div>
                            <strong>Your images are safe</strong>
                            <p>
                                Your image stays yours. We respect your privacy.
                            </p>
                        </div>
                    </div>

                    {/* Small workspace tip */}
                    <div className="preview-tip">
                        <Sparkles size={19} />

                        <div>
                            <strong>Ready for a clean cutout?</strong>
                            <p>
                                Click Remove Background to get started.
                            </p>
                        </div>
                    </div>

                </aside>
            </div>

            <BackgroundRemovalLoader visible={isProcessing} imageUrl={previewUrl} status={jobStatus} />

        </main>
    );
}
