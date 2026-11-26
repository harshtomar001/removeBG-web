import { useEffect, useRef, useState } from "react";
import {useNavigate, useParams} from "react-router-dom";
import {
    Check,
    Download,
    Image as ImageIcon,
    Pencil,
    RefreshCw,
    Sparkles,
    WandSparkles,
    Upload,
    SlidersHorizontal,
    Maximize,
} from "lucide-react";
import { useSelectedImage } from "../context/SelectedImageContext";
import "./ResultPage.css";
import Toolbar from "../home/toolbar.tsx";
import WorkspaceStatus from "../preview/WorkspaceStatus";



type BackgroundOption = {
    name: string;
    value: string;
};


const BACKGROUNDS: BackgroundOption[] = [
    {
        name: "Transparent",
        value: "transparent",
    },
    {
        name: "White",
        value: "#ffffff",
    },
    {
        name: "Black",
        value: "#000000",
    },
    {
        name: "Gradient",
        value: "linear-gradient(135deg, #eff6ff, #60a5fa)",
    },
    {
        name: "Custom",
        value: "#dbeafe",
    },
];


export default function ResultPage({onLogin, dark, onToggleTheme}: {onLogin: () => void; dark: boolean; onToggleTheme: () => void}) {
    const navigate = useNavigate();

    const {
        selectedImage,
        processedImage,
    } = useSelectedImage();

    const [originalUrl, setOriginalUrl] = useState<string | null>(null);
    const [processedUrl, setProcessedUrl] = useState<string | null>(null);

    const [comparisonPosition, setComparisonPosition] = useState(50);

    const [selectedBackground, setSelectedBackground] =
        useState<BackgroundOption>(BACKGROUNDS[0]);

    const [customBackground, setCustomBackground] = useState("#dbeafe");
    const [customBackgroundUrl, setCustomBackgroundUrl] = useState<string | null>(null);
    const [outputFormat, setOutputFormat] = useState<"image/png" | "image/jpeg" | "image/webp">("image/png");
    const [quality, setQuality] = useState(0.92);
    const [addShadow, setAddShadow] = useState(false);
    const [dimensions, setDimensions] = useState("—");
    const [showSuccess, setShowSuccess] = useState(true);
    const resultFrameRef = useRef<HTMLDivElement>(null);
    const [resultFullscreen, setResultFullscreen] = useState(false);

    const { imageName } = useParams<{ imageName: string }>();

    useEffect(() => {
        if (!originalUrl) return;
        const probe = new Image();
        probe.onload = () => setDimensions(`${probe.naturalWidth} × ${probe.naturalHeight} px`);
        probe.src = originalUrl;
    }, [originalUrl]);

    useEffect(() => {
        if (!showSuccess) return;
        const timer = window.setTimeout(() => setShowSuccess(false), 4200);
        return () => window.clearTimeout(timer);
    }, [showSuccess]);

    useEffect(() => {
        const update = () => setResultFullscreen(document.fullscreenElement === resultFrameRef.current);
        document.addEventListener("fullscreenchange", update);
        return () => document.removeEventListener("fullscreenchange", update);
    }, []);

    useEffect(() => () => { if (customBackgroundUrl) URL.revokeObjectURL(customBackgroundUrl); }, [customBackgroundUrl]);


    // Create and clean up the original image URL.
    useEffect(() => {
        if (!selectedImage) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setOriginalUrl(null);
            return;
        }

        const url = URL.createObjectURL(selectedImage);

        setOriginalUrl(url);

        return () => {
            URL.revokeObjectURL(url);
        };
    }, [selectedImage]);


    // Create and clean up the processed image URL.

    useEffect(() => {
        if (!processedImage) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setProcessedUrl(null);
            return;
        }

        const url = URL.createObjectURL(processedImage);

        setProcessedUrl(url);

        return () => {
            URL.revokeObjectURL(url);
        };
    }, [processedImage]);


    // Return to the workspace if no processed result is available.
    useEffect(() => {
        if (!selectedImage || !processedImage) {
            navigate("/", { replace: true });
        }
    }, [selectedImage, processedImage, navigate]);


    if (!selectedImage || !processedImage || !originalUrl || !processedUrl) {
        return null;
    }


    const imageSize = `${(processedImage.size / (1024 * 1024)).toFixed(2)} MB`;

    const extension = outputFormat.split("/")[1];
    const outputFileName = `${selectedImage.name.replace(/\.[^.]+$/, "")}_background_removed.${extension}`;

    const backgroundStyle =
        selectedBackground.value === "transparent"
            ? undefined
            : selectedBackground.name === "Custom"
                ? customBackgroundUrl ? { backgroundImage: `url(${customBackgroundUrl})`, backgroundSize: "cover", backgroundPosition: "center" } : { background: customBackground }
                : { background: selectedBackground.value };


    const handleDownload = async () => {
        if (outputFormat === "image/png" && selectedBackground.value === "transparent" && !addShadow && processedImage) {
            const downloadUrl = URL.createObjectURL(processedImage);
            const link = document.createElement("a");
            link.href = downloadUrl;
            link.download = outputFileName;
            document.body.appendChild(link);
            link.click();
            link.remove();
            URL.revokeObjectURL(downloadUrl);
            return;
        }

        const image = new Image();
        image.src = processedUrl;
        await new Promise<void>((resolve, reject) => { image.onload = () => resolve(); image.onerror = () => reject(new Error("Could not prepare the image download.")); });
        const canvas = document.createElement("canvas");
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Could not prepare the image download.");
        const opaque = outputFormat !== "image/png" || selectedBackground.value !== "transparent";
        if (opaque) {
            if (selectedBackground.name === "Gradient" && selectedBackground.value !== "transparent") {
                const gradient = context.createLinearGradient(0, 0, canvas.width, canvas.height);
                gradient.addColorStop(0, "#eff6ff"); gradient.addColorStop(1, "#60a5fa"); context.fillStyle = gradient;
            } else if (selectedBackground.name === "Custom" && customBackgroundUrl) {
                const bg = new Image(); bg.src = customBackgroundUrl;
                await new Promise<void>((resolve, reject) => { bg.onload = () => resolve(); bg.onerror = () => reject(new Error("Could not load the custom background.")); });
                context.drawImage(bg, 0, 0, canvas.width, canvas.height);
            } else {
                context.fillStyle = selectedBackground.value === "transparent" ? "#ffffff" : selectedBackground.name === "Custom" ? customBackground : selectedBackground.value;
                context.fillRect(0, 0, canvas.width, canvas.height);
            }
        }
        if (addShadow) {
            const shadow = document.createElement("canvas"); shadow.width = canvas.width; shadow.height = canvas.height;
            const shadowContext = shadow.getContext("2d");
            if (shadowContext) { shadowContext.filter = "blur(12px)"; shadowContext.globalAlpha = 0.28; shadowContext.drawImage(image, 0, 4); context.drawImage(shadow, 0, 0); }
        }
        context.drawImage(image, 0, 0);
        const composited = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, outputFormat, quality));
        if (!composited) throw new Error("This format could not be exported by your browser.");
        const downloadUrl = URL.createObjectURL(composited);
        const link = document.createElement("a");
        link.href = downloadUrl;
        link.download = outputFileName;
        document.body.appendChild(link);
        link.click();
        link.remove();
        if (downloadUrl !== processedUrl) URL.revokeObjectURL(downloadUrl);
    };


    const handleRemoveAnotherImage = () => {
        navigate("/");
    };


    const handleEditImage = () => {
        navigate(`/edit/${encodeURIComponent(imageName || selectedImage.name)}`);
    };


    return (

        <>
            <Toolbar onLogin={onLogin} dark={dark} onToggleTheme={onToggleTheme}></Toolbar>

        <main className="result-page">
            <WorkspaceStatus view="result" />

            {showSuccess && <div className="result-success-toast" role="status"><span><Check size={16} /></span> Background removed successfully</div>}


            {/* Success heading */}
            <header className="result-heading">

                <div className="result-success-icon">
                    <Check size={23} strokeWidth={3} />
                </div>

                <h1>
                    Your background is removed! <span>✨</span>
                </h1>

                <p>
                    Your image {imageName ? `"${imageName}"` : ""} is ready to download.
                </p>


            </header>


            {/* Main result workspace */}
            <section className="result-workspace">

                {/* Image comparison */}
                <article className="result-image-card">

                    <div className="result-comparison-tabs">

                        <button
                            type="button"
                            className={comparisonPosition <= 5 ? "active" : ""}
                            onClick={() => {
                                setComparisonPosition(0);
                            }}
                        >
                            Before
                        </button>

                        <button
                            type="button"
                            className={comparisonPosition > 5 && comparisonPosition < 95 ? "active" : ""}
                            onClick={() => {
                                setComparisonPosition(50);
                            }}
                        >
                            Split
                        </button>

                        <button
                            type="button"
                            className={comparisonPosition >= 95 ? "active" : ""}
                            onClick={() => {
                                setComparisonPosition(100);
                            }}
                        >
                            After
                        </button>

                    </div>


                    <div
                        className={
                            selectedBackground.value === "transparent"
                                ? "result-image-frame result-transparent-background"
                                : "result-image-frame"
                        }
                        style={backgroundStyle}
                        ref={resultFrameRef}
                    >
                        <button type="button" className="result-fullscreen-button" title={resultFullscreen ? "Exit fullscreen" : "Fullscreen preview"} aria-label={resultFullscreen ? "Exit fullscreen" : "Fullscreen preview"} onClick={() => { if (!resultFrameRef.current) return; if (document.fullscreenElement) void document.exitFullscreen(); else void resultFrameRef.current.requestFullscreen(); }}><Maximize size={16} /></button>

                        <div
                            className="result-comparison-stage"
                            style={{ '--comparison': `${comparisonPosition}%` } as React.CSSProperties}
                        >
                            {/* Base Layer: Processed transparent cutout (After) on the left */}
                            <img
                                src={processedUrl}
                                alt="Image with background removed"
                                className="result-preview-image result-comparison-processed"
                                draggable={false}
                            />

                            {/* Overlay Layer: Original image (Before) with clipPath revealing on right */}
                            <div
                                className="result-comparison-clip"
                                style={{
                                    clipPath: `inset(0 0 0 ${comparisonPosition}%)`,
                                }}
                            >
                                <img
                                    src={originalUrl}
                                    alt="Original image before background removal"
                                    className="result-preview-image result-comparison-original"
                                    draggable={false}
                                />
                            </div>

                            {/* Vertical divider line ("door-like vertical line / stick") */}
                            <div
                                className="result-comparison-divider"
                                style={{ left: `${comparisonPosition}%` }}
                                aria-hidden="true"
                            >
                                <div className="result-comparison-handle" title="Drag to compare">
                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                        <polyline points="15 18 9 12 15 6" />
                                    </svg>
                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                        <polyline points="9 18 15 12 9 6" />
                                    </svg>
                                </div>
                            </div>

                            {/* Overlay transparent range slider allowing direct drag on the image */}
                            <input
                                type="range"
                                min="0"
                                max="100"
                                value={comparisonPosition}
                                onChange={(event) => {
                                    setComparisonPosition(Number(event.target.value));
                                }}
                                className="result-comparison-range"
                                aria-label="Compare before and after on image"
                            />

                            {/* Real-time floating badges */}
                            {comparisonPosition > 12 && (
                                <span className="result-image-label result-comparison-after-label">
                                    After
                                </span>
                            )}
                            {comparisonPosition < 88 && (
                                <span className="result-image-label result-comparison-before-label">
                                    Before
                                </span>
                            )}
                        </div>

                    </div>


                    {/* Before and after comparison slider */}
                    <div className="result-comparison-control">

                        <span>Before</span>

                        <div className="result-slider-container">

                            <SlidersHorizontal size={16} />

                            <input
                                type="range"
                                min="0"
                                max="100"
                                value={comparisonPosition}
                                onChange={(event) => {
                                    setComparisonPosition(Number(event.target.value));
                                }}
                                aria-label="Before and after comparison position"
                            />

                        </div>

                        <span>After</span>

                    </div>

                </article>


                {/* Actions and image information */}
                <aside className="result-sidebar">

                    <div className="result-actions">

                        <button
                            type="button"
                            className="result-download-button"
                            onClick={handleDownload}
                        >
                            <Download size={18} />
                            Download {extension.toUpperCase()}
                            <span>→</span>
                        </button>


                        <button
                            type="button"
                            className="result-action-button"
                            onClick={() => {
                                setSelectedBackground(BACKGROUNDS[1]);
                                setComparisonPosition(100);
                            }}
                        >
                            <ImageIcon size={17} />
                            Change Background
                        </button>


                        <button
                            type="button"
                            className="result-action-button"
                            onClick={handleEditImage}
                        >
                            <Pencil size={17} />
                        Edit Image
                        </button>


                        <button
                            type="button"
                            className="result-action-button"
                            onClick={handleRemoveAnotherImage}
                        >
                            <RefreshCw size={17} />
                            Remove Another Image
                        </button>

                    </div>


                    {/* Output details */}
                    <div className="result-details-card">

                        <div className="result-details-title">
                            <ImageIcon size={17} />
                            <strong>Image Details</strong>
                        </div>


                        <div className="result-detail-row">
                            <span>File name</span>
                            <strong>{outputFileName}</strong>
                        </div>


                        <div className="result-detail-row">
                            <span>Dimensions</span>
                            <strong>{dimensions}</strong>
                        </div>


                        <div className="result-detail-row">
                            <span>File size</span>
                            <strong>{imageSize}</strong>
                        </div>


                        <div className="result-detail-row">
                            <span>Format</span>
                            <strong>{selectedImage.type.replace("image/", "").toUpperCase()}</strong>
                        </div>

                    </div>

                </aside>

            </section>


            {/* Quick background selection */}
            <section className="result-background-section">

                <h2>Quick Backgrounds</h2>

                <div className="result-background-options">

                    {BACKGROUNDS.map((background) => (
                        <button
                            type="button"
                            key={background.name}
                            className={
                                selectedBackground.name === background.name
                                    ? "result-background-option selected"
                                    : "result-background-option"
                            }
                            onClick={() => {
                                setSelectedBackground(background);
                                setComparisonPosition(100);
                            }}
                        >

                            <span
                                className={
                                    background.value === "transparent"
                                        ? "result-background-swatch result-transparent-swatch"
                                        : "result-background-swatch"
                                }
                                style={
                                    background.name === "Custom"
                                        ? { background: customBackground }
                                        : background.value === "transparent"
                                            ? undefined
                                            : { background: background.value }
                                }
                            />

                            <span>{background.name}</span>

                        </button>
                    ))}

                </div>


                {selectedBackground.name === "Custom" && (
                    <div className="result-custom-background">

                        <label htmlFor="custom-background-color">
                            Choose background color
                        </label>

                        <input
                            id="custom-background-color"
                            type="color"
                            value={customBackground}
                            onChange={(event) => {
                                setCustomBackground(event.target.value);
                            }}
                        />
                        <label htmlFor="custom-background-image">Or use an image</label>
                        <input id="custom-background-image" type="file" accept="image/*" onChange={(event) => {
                            const file = event.target.files?.[0];
                            if (file?.type.startsWith("image/")) setCustomBackgroundUrl(URL.createObjectURL(file));
                        }} />

                    </div>
                )}

                <div className="result-export-controls">
                    <label htmlFor="output-format">Output format</label>
                    <select id="output-format" value={outputFormat} onChange={(event) => setOutputFormat(event.target.value as typeof outputFormat)}>
                        <option value="image/png">PNG {selectedBackground.value === "transparent" ? "(transparency)" : ""}</option><option value="image/jpeg">JPEG</option><option value="image/webp">WebP</option>
                    </select>
                    {outputFormat !== "image/png" && <label className="quality-control">Quality <input type="range" min="0.5" max="1" step="0.01" value={quality} onChange={(event) => setQuality(Number(event.target.value))} /> {Math.round(quality * 100)}%</label>}
                    <label className="shadow-control"><input type="checkbox" checked={addShadow} onChange={(event) => setAddShadow(event.target.checked)} /> Add subtle shadow</label>
                </div>

            </section>


            {/* Editor promotion */}
            <section className="result-editor-banner">

                <div className="result-editor-icon">
                    <WandSparkles size={21} />
                </div>

                <div className="result-editor-copy">

                    <strong>Ready to process another image?</strong>

                    <p>
                        Start again with a different image using the background removal workspace.
                    </p>

                </div>


                <button
                    type="button"
                    onClick={handleEditImage}
                >
                    Edit Image
                    <span>→</span>
                </button>

            </section>


            {/* Start another image */}
            <div className="result-another-image">

                <button
                    type="button"
                    onClick={handleRemoveAnotherImage}
                >
                    <Upload size={17} />
                    Upload Another Image
                </button>

                <span>
                    <Sparkles size={15} />
                    Powered by AI
                </span>

            </div>

        </main>

        </>
    );
}
