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
} from "lucide-react";
import BackgroundRemovalLoader from "../utils/loader/BackgroundRemovalLoader";
import "./ImagePreview.css";
import { useNavigate } from "react-router-dom";
import { useSelectedImage } from "../context/SelectedImageContext";
import { removeBackground } from "../api/backgroundRemoval";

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

    const navigate = useNavigate();

    const { setProcessedImage } = useSelectedImage();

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

        setIsProcessing(true);



        try {
            const resultBlob = await removeBackground(image);

            if (!resultBlob.type.startsWith("image/")) {
                throw new Error(
                    "The server did not return a valid image."
                );
            }

            setProcessedImage(resultBlob);

            const imageName = encodeURIComponent(image.name);

            navigate(`/result/${imageName}`);

        } catch (error) {
            console.error("Background removal failed:", error);

            const message = error instanceof Error
                ? error.message
                : "Background removal failed. Please try again.";

            window.alert(message);

        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <main className="preview-workspace">

            {/* Page heading */}
            <header className="preview-heading">
                <span className="preview-eyebrow">
                    <WandSparkles size={15} />
                    AI Background Remover
                </span>

                <h1>Your image is ready!</h1>

                <p>
                    Remove the background and make your subject stand out.
                </p>
            </header>

            {/* Main workspace */}
            <div className="preview-layout">

                {/* Original image */}
                <article className="original-image-card">

                    <div className="original-image-frame">
                        {imageUrl ? (
                            <img
                                src={imageUrl}
                                alt={`Original image: ${imageName}`}
                                className="original-image"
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
                                {imageUrl
                                    ? "Preview available"
                                    : "—"}
                            </strong>
                        </div>

                        <div className="detail-item">
                            <span>File size</span>
                            <strong>{imageSize}</strong>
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
                            <Sparkles size={17} />

                            {isProcessing
                                ? "Processing..."
                                : "Remove Background"}

                            <span className="button-arrow">›</span>
                        </button>

                        <button
                            type="button"
                            className="preview-secondary-button"
                            onClick={onEditImage}
                            disabled={!imageUrl}
                        >
                            <Pencil size={17} />
                            Edit Image
                        </button>
                    </div>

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

            <BackgroundRemovalLoader visible={isProcessing} />

        </main>
    );
}