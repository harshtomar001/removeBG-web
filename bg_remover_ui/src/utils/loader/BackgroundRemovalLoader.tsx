import "./BackgroundRemovalLoader.css";

interface BackgroundRemovalLoaderProps {
    visible: boolean;
}

export default function BackgroundRemovalLoader({
                                                    visible,
                                                }: BackgroundRemovalLoaderProps) {


    if (!visible) return null;



    return (
        <div
            className="bgr-overlay"
            role="status"
            aria-live="polite"
            aria-label="Removing image background"
        >
            <div className="bgr-loader">

                {/* Scanning preview */}
                <div className="bgr-stage">

                    {/* Original image scene */}
                    <div className="bgr-scene bgr-original">
                        <svg
                            viewBox="0 0 200 200"
                            preserveAspectRatio="xMidYMid slice"
                            aria-hidden="true"
                        >
                            <defs>
                                <linearGradient
                                    id="bgr-sky"
                                    x1="0"
                                    y1="0"
                                    x2="0"
                                    y2="1"
                                >
                                    <stop offset="0%" stopColor="#8EBBFF" />
                                    <stop offset="100%" stopColor="#D9DFFF" />
                                </linearGradient>

                                <linearGradient
                                    id="bgr-subject"
                                    x1="0"
                                    y1="0"
                                    x2="0"
                                    y2="1"
                                >
                                    <stop offset="0%" stopColor="#354C91" />
                                    <stop offset="100%" stopColor="#182B62" />
                                </linearGradient>
                            </defs>

                            <rect
                                width="200"
                                height="200"
                                fill="url(#bgr-sky)"
                            />

                            <circle
                                cx="158"
                                cy="44"
                                r="18"
                                fill="#FFFFFF"
                                opacity=".8"
                            />

                            <path
                                d="M0 150 Q50 105 100 140 T200 125 V200 H0Z"
                                fill="#76C9B0"
                            />

                            <path
                                d="M0 170 Q60 140 120 165 T200 155 V200 H0Z"
                                fill="#48A78F"
                            />

                            <g fill="url(#bgr-subject)">
                                <circle cx="100" cy="78" r="33" />

                                <path d="M38 200 C38 142 68 120 100 120 C132 120 162 142 162 200Z" />
                            </g>
                        </svg>
                    </div>

                    {/* Background-removed scene */}
                    <div className="bgr-scene bgr-removed">
                        <svg
                            viewBox="0 0 200 200"
                            preserveAspectRatio="xMidYMid slice"
                            aria-hidden="true"
                        >
                            <defs>
                                <linearGradient
                                    id="bgr-cutout-subject"
                                    x1="0"
                                    y1="0"
                                    x2="0"
                                    y2="1"
                                >
                                    <stop offset="0%" stopColor="#354C91" />
                                    <stop offset="100%" stopColor="#182B62" />
                                </linearGradient>
                            </defs>

                            <g fill="url(#bgr-cutout-subject)">
                                <circle cx="100" cy="78" r="33" />

                                <path d="M38 200 C38 142 68 120 100 120 C132 120 162 142 162 200Z" />
                            </g>
                        </svg>
                    </div>

                    {/* Scanning beam */}
                    <div className="bgr-beam" />

                    {/* Preview labels */}
                    {/*<span className="bgr-label bgr-label-before">*/}
                    {/*    Original*/}
                    {/*</span>*/}

                    {/*<span className="bgr-label bgr-label-after">*/}
                    {/*    Transparent*/}
                    {/*</span>*/}
                </div>

                {/* Status */}
                <div className="bgr-status">
                    <span>Detecting subject...</span>
                    <span>Removing background...</span>
                    <span>Refining edges...</span>
                </div>

                <p className="bgr-description">
                    AI is working its magic on your image.
                </p>

                {/* Animated progress indicator */}
                <div
                    className="bgr-bar"
                    aria-label="Background removal in progress"
                >
                    <div className="bgr-bar-fill" />
                </div>

                <div className="bgr-footer">
                    <span className="bgr-pulse" />
                    Please keep this page open
                </div>
            </div>
        </div>
    );
}