import './main_section.css';
import {CircleCheck, Sparkles, UploadCloud, Target} from "lucide-react";
import {useEffect, useRef, useState, type CSSProperties} from "react";
import before_dog from '../assets/before_dog.jpg';
import dog_checkerboard from '../assets/dog_checkerboard.png';
import shoes_before from '../assets/shoes_before.webp';
import shoes_after from '../assets/shoes_after.png';
import wolf_before from '../assets/wolf_before.jpg';
import wolf_after from '../assets/wolf_after.png';
import { useSelectedImage } from "../context/SelectedImageContext";
import { createImageSlug } from "../utils/ImageUrl";
import {useNavigate} from "react-router-dom";

// ---- Moving red line settings ----
const TRAIL_SEGMENTS = 28;   // more = smoother fade
const TRAIL_LENGTH = 24;     // tail length, % of the perimeter
const LOOP_SECONDS = 4;      // time for one full lap
const SEG_LEN = TRAIL_LENGTH / TRAIL_SEGMENTS;
const HERO_CORE_PHRASES = ["AI precision", "Clean cutouts", "Fast results", "Ready to use"];
const HERO_SAMPLES = [
    { id: "dog", label: "puppy", before: before_dog, after: dog_checkerboard },
    { id: "shoes", label: "shoes", before: shoes_before, after: shoes_after },
    { id: "wolf", label: "wolf", before: wolf_before, after: wolf_after },
];

// ---- Slot-machine phrase settings ----
const SLOT_STEP_MS = 35;                       // time per "spin" step
const PHRASE_INTERVAL_MS = 3600;               // spin (~0.9s) + glow (1.3s) + time to read
const SLOT_RING = "abcdefghijklmnopqrstuvwxyz "; // space comes right after z

type SlotCell = { ch: string; rolling: boolean };

const isUpper = (c: string) => c !== c.toLowerCase();
const toCells = (s: string): SlotCell[] => Array.from(s, (ch) => ({ ch, rolling: false }));

/**
 * Slot-machine text: every position spins forward through a-z + space at the same
 * time and stops on its target letter. Letters closer to the target stop sooner,
 * positions whose character doesn't change stay untouched. `glow` turns true once
 * the whole word has formed.
 */
function useSlotText(text: string, stepMs: number = SLOT_STEP_MS) {
    const [cells, setCells] = useState<SlotCell[]>(() => toCells(text));
    const [glow, setGlow] = useState(false);
    const shown = useRef(text);

    useEffect(() => {
        setGlow(false);

        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            shown.current = text;
            setCells(toCells(text));
            return;
        }

        const len = Math.max(shown.current.length, text.length);
        const from = shown.current.padEnd(len, " ");
        const to = text.padEnd(len, " ");

        const start = Array.from(from, (c) => Math.max(0, SLOT_RING.indexOf(c.toLowerCase())));
        const dist = Array.from(to, (c, i) => {
            if (c === from[i]) return 0;                       // same char, same place: untouched
            const t = SLOT_RING.indexOf(c.toLowerCase());
            if (t === -1) return 8;                            // digits / punctuation: spin, then land
            const d = (t - start[i] + SLOT_RING.length) % SLOT_RING.length;
            return d === 0 ? 1 : d;                            // same letter, different case: quick flip
        });
        const maxD = Math.max(...dist);

        if (maxD === 0) {
            shown.current = text;
            setCells(toCells(text));
            return;
        }

        let step = 0;
        const frame = () => {
            const next: SlotCell[] = Array.from(to, (ch, i) => {
                if (dist[i] === 0) return { ch: from[i], rolling: false };
                if (step >= dist[i]) return { ch, rolling: false };
                const c = SLOT_RING[(start[i] + step) % SLOT_RING.length];
                return { ch: isUpper(ch) ? c.toUpperCase() : c, rolling: true };
            });
            shown.current = next.map((c) => c.ch).join("");
            setCells(next);
        };

        frame();
        const id = window.setInterval(() => {
            step++;
            if (step >= maxD) {
                window.clearInterval(id);
                shown.current = text;
                setCells(toCells(text));
                setGlow(true);
                return;
            }
            frame();
        }, stepMs);

        return () => window.clearInterval(id);
    }, [text, stepMs]);

    return { cells, glow };
}

export default function MainSection(){

    const navigate = useNavigate();
    const { setSelectedImage } = useSelectedImage(); //  for the context

    const [isDragging, setIsDragging] = useState(false);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [error, setError] = useState("");
    const [comparison, setComparison] = useState(52);
    const [activeCore, setActiveCore] = useState(0);
    const [activeSample, setActiveSample] = useState(0);

    const fileInputRef = useRef<HTMLInputElement>(null);
    const perimeterRef = useRef<SVGSVGElement>(null);
    const [box, setBox] = useState({ w: 0, h: 0 });

    const corePhrase = HERO_CORE_PHRASES[activeCore];
    const { cells: coreCells, glow: coreGlow } = useSlotText(corePhrase);

    // Keep the SVG rect the same pixel size as the upload box
    useEffect(() => {
        const svg = perimeterRef.current;
        if (!svg) return;
        const update = () => setBox({ w: svg.clientWidth, h: svg.clientHeight });
        update();
        const observer = new ResizeObserver(update);
        observer.observe(svg);
        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        const interval = window.setInterval(() => {
            setActiveCore((current) => (current + 1) % HERO_CORE_PHRASES.length);
        }, PHRASE_INTERVAL_MS);
        return () => window.clearInterval(interval);
    }, []);

    useEffect(() => {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const interval = window.setInterval(() => {
            setActiveSample((current) => (current + 1) % HERO_SAMPLES.length);
        }, 5000);
        return () => window.clearInterval(interval);
    }, []);

    const rectProps = {
        x: 0.75,
        y: 0.75,
        width: Math.max(0, box.w - 1.5),
        height: Math.max(0, box.h - 1.5),
        rx: 11.25,          // upload area border-radius (12px) minus 0.75
        pathLength: 100,    // every dash length is a % of the perimeter
        fill: "none",
    };

    const handleFile = (file?: File) => {
        if (!file) return;

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.type)) {
            setError("Please select a JPG, PNG, or WebP image.");
            setSelectedFile(null);
            return;
        }

        setError("");
        setSelectedFile(file);

        setSelectedImage(file);

        const slug = createImageSlug(file.name);

        navigate(`/workspace/${encodeURIComponent(slug)}`);

    }

    const sample = HERO_SAMPLES[activeSample];

    return(
        <>

            <main className={"main-section-container"}>


                <section className={"main-section-left"} >

                    <div className={"main-section-ai_badge"}><Sparkles size={15}/> AI background remover</div>

                    <h1 className={"main-section-title1"}>Remove Backgrounds <span className="hero-title-break">with AI. Instantly.</span></h1>
                    <div className={"main-section-title2"}>
                        <span className={`rotating-hero-core${coreGlow ? " glow" : ""}`} aria-live="off">
                            <span className="slot-sr-only">{corePhrase}</span>
                            <span aria-hidden="true">
                                {coreCells.map((cell, i) => (
                                    <span key={i} className={`slot-char${cell.rolling ? " rolling" : ""}`}>
                                        {cell.ch}
                                    </span>
                                ))}
                            </span>
                        </span>

                    </div>

                    <div className={"main-section-description"}>

                        Remove image backgrounds automatically with AI.
                        Get clean, professional, transparent backgrounds in seconds.

                    </div>

                    <div className={"main-section-features"}>

                        <div className="feature-item">
                            <CircleCheck className="feature-icon"  />
                            <span>No Sign Up Required</span>
                        </div>

                        <div className="feature-item">
                            <Sparkles className="feature-icon" />
                            <span>High Resolution</span>
                        </div>

                        <div className="feature-item">
                            <Target className="feature-icon" />
                            <span>AI Precision</span>
                        </div>

                    </div>

                    <div className={"main-section-upload-container"} id="upload">

                        <div
                            className={`main-section-upload-area ${
                                isDragging ? "dragging" : ""
                            }`}
                            onDragOver={(event) => {
                                event.preventDefault();
                                setIsDragging(true);
                            }}
                            onDragLeave={(event) => {
                                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                                    setIsDragging(false);
                                }
                            }}
                            onDrop={(event) => {
                                event.preventDefault();
                                setIsDragging(false);

                                const file = event.dataTransfer.files[0];
                                handleFile(file);
                            }}>

                            {/* Moving red line: faded tail + glowing head */}
                            <svg ref={perimeterRef} className="upload-perimeter" aria-hidden="true">
                                <g>
                                    {Array.from({ length: TRAIL_SEGMENTS }, (_, j) => (
                                        <rect
                                            key={j}
                                            {...rectProps}
                                            className="upload-perimeter-seg"
                                            style={{
                                                strokeDasharray: `${SEG_LEN * 1.2} ${100 - SEG_LEN * 1.2}`,
                                                opacity: Math.pow((j + 1) / TRAIL_SEGMENTS, 2),
                                                animationDelay: `${-(j * SEG_LEN * LOOP_SECONDS) / 100}s`,
                                                animationDuration: `${LOOP_SECONDS}s`,
                                            } as CSSProperties}
                                        />
                                    ))}
                                </g>
                                <rect
                                    {...rectProps}
                                    className="upload-perimeter-head"
                                    style={{
                                        strokeDasharray: "0.5 99.5",
                                        animationDelay: `${-((TRAIL_LENGTH - 0.5) * LOOP_SECONDS) / 100}s`,
                                        animationDuration: `${LOOP_SECONDS}s`,
                                    } as CSSProperties}
                                />
                            </svg>

                            <UploadCloud  strokeWidth={1.5} color = "#2563EB"  size ={32}  />

                            <p className="upload-primary-copy">Drag and drop an image here</p>
                            <p className="upload-or">or</p>

                            <input
                                ref={fileInputRef}
                                type="file"
                                style={{display:"none"}}
                                accept="image/png,image/jpeg,image/webp"
                                hidden
                                onChange={(event) => {
                                    handleFile(event.target.files?.[0]);
                                    event.target.value = "";
                                }}
                            />

                            <button
                                onClick={() => fileInputRef.current?.click()}
                                className={"main-section-upload-button"}
                            >
                                <span className="upload-button-label">Upload image</span>
                            </button>

                            {selectedFile && (
                                <p className="selected-file">
                                    Selected: {selectedFile.name}
                                </p>
                            )}

                            {error && (
                                <p className="upload-error" role="alert">
                                    {error}
                                </p>
                            )}

                            {!selectedFile && (
                                <p className="upload-support" >PNG, JPG, WEBP · No signup required</p>
                            )}

                        </div>

                        <button className="try-demo-button" type="button" onClick={async () => {
                            try { const response = await fetch(before_dog); const blob = await response.blob(); handleFile(new File([blob], 'demo-dog.jpg', { type: blob.type || 'image/jpeg' })); }
                            catch { setError('The demo image could not be loaded. Please upload your own image.'); }
                        }}>Try a sample image</button>


                    </div>



                </section>



                <section className={"main-section-right-preview"}>

                    <div className="hero-preview-container">

                        <div className="hero-preview-circle-hallow">


                        </div>

                        <div className="hero-comparison-stage" style={{'--comparison': `${comparison}%`} as CSSProperties}>
                            <div className="hero-preview-before">
                                <img
                                    key={`${sample.id}-before`}
                                    className="hero-sample-image"
                                    src={sample.before}
                                    alt={`Original image of ${sample.label} with background`}
                                />
                            </div>

                            <div className="hero-preview-after">
                                <img
                                    key={`${sample.id}-after`}
                                    className="hero-sample-image"
                                    src={sample.after}
                                    alt={`Image of ${sample.label} with background removed`}
                                />
                            </div>
                            <span className="preview-label hero-before-label">Before</span>
                            <span className="preview-label hero-after-label">After</span>
                            <input aria-label="Before and after comparison" className="hero-comparison-range" type="range" min="0" max="100" value={comparison} onChange={(event) => setComparison(Number(event.target.value))}/>
                        </div>

                    </div>

                </section>


            </main>


        </>
    )


}