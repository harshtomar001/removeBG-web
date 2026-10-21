import { useEffect, useState } from "react";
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
} from "lucide-react";
import { useSelectedImage } from "../context/SelectedImageContext";
import "./ResultPage.css";
import Toolbar from "../home/toolbar.tsx";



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
        value: "linear-gradient(135deg, #c4b5fd, #fbcfe8)",
    },
    {
        name: "Custom",
        value: "#dbeafe",
    },
];


export default function ResultPage({onLogin}: {onLogin: () => void}) {
    const navigate = useNavigate();

    const {
        selectedImage,
        processedImage,
    } = useSelectedImage();

    const [originalUrl, setOriginalUrl] = useState<string | null>(null);
    const [processedUrl, setProcessedUrl] = useState<string | null>(null);

    const [comparisonPosition, setComparisonPosition] = useState(50);
    const [showOriginal, setShowOriginal] = useState(false);

    const [selectedBackground, setSelectedBackground] =
        useState<BackgroundOption>(BACKGROUNDS[0]);

    const [customBackground, setCustomBackground] = useState("#dbeafe");

    const { imageName } = useParams<{ imageName: string }>();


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

    const outputFileName = "background_removed.png";

    const backgroundStyle =
        selectedBackground.value === "transparent"
            ? undefined
            : selectedBackground.name === "Custom"
                ? { background: customBackground }
                : { background: selectedBackground.value };


    const handleDownload = () => {
        const link = document.createElement("a");

        link.href = processedUrl;
        link.download = outputFileName;

        document.body.appendChild(link);
        link.click();
        link.remove();
    };


    const handleRemoveAnotherImage = () => {
        navigate("/");
    };


    const handleEditImage = () => {
        navigate("/editor");
    };


    return (

        <>
            <Toolbar onLogin={onLogin}></Toolbar>

        <main className="result-page">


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
                            className={!showOriginal ? "active" : ""}
                            onClick={() => setShowOriginal(false)}
                        >
                            After
                        </button>

                        <button
                            type="button"
                            className={showOriginal ? "active" : ""}
                            onClick={() => setShowOriginal(true)}
                        >
                            Before
                        </button>

                    </div>


                    <div
                        className={
                            selectedBackground.value === "transparent"
                                ? "result-image-frame result-transparent-background"
                                : "result-image-frame"
                        }
                        style={backgroundStyle}
                    >

                        {!showOriginal ? (
                            <img
                                src={processedUrl}
                                alt="Image with background removed"
                                className="result-preview-image"
                            />
                        ) : (
                            <img
                                src={originalUrl}
                                alt="Original image before background removal"
                                className="result-preview-image"
                            />
                        )}

                        <span className="result-image-label">
                            {showOriginal ? "Before" : "After"}
                        </span>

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
                                    setComparisonPosition(
                                        Number(event.target.value),
                                    );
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
                            Download PNG
                            <span>→</span>
                        </button>


                        <button
                            type="button"
                            className="result-action-button"
                            onClick={() => {
                                setSelectedBackground(BACKGROUNDS[1]);
                                setShowOriginal(false);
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
                            <strong>
                                {selectedImage.type || "Image"}
                            </strong>
                        </div>


                        <div className="result-detail-row">
                            <span>File size</span>
                            <strong>{imageSize}</strong>
                        </div>


                        <div className="result-detail-row">
                            <span>Format</span>
                            <strong>PNG (Transparent)</strong>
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
                                setShowOriginal(false);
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

                    </div>
                )}

            </section>


            {/* Editor promotion */}
            <section className="result-editor-banner">

                <div className="result-editor-icon">
                    <WandSparkles size={21} />
                </div>

                <div className="result-editor-copy">

                    <strong>
                        Want to make it even better?
                    </strong>

                    <p>
                        Use our image editor to add backgrounds, text,
                        filters, and more.
                    </p>

                </div>


                <button
                    type="button"
                    onClick={handleEditImage}
                >
                    Open Editor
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