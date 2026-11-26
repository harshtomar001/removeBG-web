import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Brush, Check, ChevronDown, Crop, Download, Eraser, FlipHorizontal, History, Image as ImageIcon, Pencil, Plus, Redo2, RotateCcw, Scissors, Sun, Undo2, ZoomIn, ZoomOut, Contrast, Droplet, X } from "lucide-react";
import Toolbar from "../home/toolbar";
import { useSelectedImage } from "../context/SelectedImageContext";
import { loadEditorImages } from "../utils/editorImageStorage";
import "./EditImagePage.css";

const BACKGROUNDS = [
    { name: "Transparent", value: "transparent" },
    { name: "Sky", value: "linear-gradient(145deg,#5bc0eb,#247ba0)" },
    { name: "Black", value: "#08090d" },
    { name: "Warm", value: "linear-gradient(145deg,#f6bd60,#f28482)" },
];

type BrushStroke = { points: Array<[number, number]>; mode: "erase" | "restore"; size: number };
type CropRect = { x: number; y: number; width: number; height: number } | null;
type EditState = { brightness: number; contrast: number; saturation: number; rotation: number; flipX: boolean; flipY: boolean; crop: CropRect; strokes: BrushStroke[]; effect: "none" | "mono" | "warm" | "cool"; background: string; customBackground: string | null };
const INITIAL_EDIT: EditState = { brightness: 0, contrast: 0, saturation: 0, rotation: 0, flipX: false, flipY: false, crop: null, strokes: [], effect: "none", background: "transparent", customBackground: null };

export default function EditImagePage({ dark, onToggleTheme }: { dark: boolean; onToggleTheme: () => void }) {
    const navigate = useNavigate();
    const { imageName } = useParams();
    const { selectedImage, processedImage } = useSelectedImage();
    const [recoveredImages, setRecoveredImages] = useState<{ selected: File | null; processed: Blob | null } | null>(null);
    const [recovering, setRecovering] = useState(true);
    const currentSelectedImage = selectedImage ?? recoveredImages?.selected ?? null;
    const sourceImage = processedImage ?? recoveredImages?.processed ?? currentSelectedImage;
    const [imageUrl, setImageUrl] = useState<string | null>(null);
    const [edit, setEdit] = useState<EditState>(INITIAL_EDIT);
    const [zoom, setZoom] = useState(100);
    const [activeTool, setActiveTool] = useState("Basic Tools");
    const [brushMode, setBrushMode] = useState<"erase" | "restore" | null>(null);
    const [brushSize, setBrushSize] = useState(6);
    const [cropDraft, setCropDraft] = useState<CropRect>(null);
    const [dragStart, setDragStart] = useState<[number, number] | null>(null);
    const [notice, setNotice] = useState("");
    const [historyOpen, setHistoryOpen] = useState(false);
    const fileRef = useRef<HTMLInputElement>(null);
    const customBackgroundUrls = useRef<string[]>([]);
    const canvasRef = useRef<HTMLDivElement>(null);
    const imageRef = useRef<HTMLImageElement>(null);
    const strokeRef = useRef<BrushStroke | null>(null);
    const undoStack = useRef<EditState[]>([]);
    const redoStack = useRef<EditState[]>([]);

    useEffect(() => {
        if (selectedImage) { setRecovering(false); return; }
        let cancelled = false;
        void loadEditorImages().then((images) => {
            if (cancelled) return;
            setRecoveredImages(images);
            setRecovering(false);
            if (!images.selected) navigate("/", { replace: true });
        }).catch(() => {
            if (cancelled) return;
            setRecovering(false);
            navigate("/", { replace: true });
        });
        return () => { cancelled = true; };
    }, [selectedImage, navigate]);

    useEffect(() => {
        if (!currentSelectedImage || !sourceImage) return;
        const url = URL.createObjectURL(sourceImage);
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setImageUrl(url);
        return () => URL.revokeObjectURL(url);
    }, [currentSelectedImage, sourceImage]);

    useEffect(() => () => customBackgroundUrls.current.forEach((url) => URL.revokeObjectURL(url)), []);

    if (recovering) return <div className="editor-page"><Toolbar onLogin={() => navigate("/authentication")} dark={dark} onToggleTheme={onToggleTheme}/><main className="editor-recovery"><strong>Restoring your image…</strong><span>Your editing session is loading.</span><button onClick={() => navigate("/", { replace: true })}>Back to home</button></main></div>;
    if (!currentSelectedImage || !sourceImage || !imageUrl) return null;

    const updateEdit = (next: EditState) => { undoStack.current.push(edit); redoStack.current = []; setEdit(next); };
    const undo = () => { const previous = undoStack.current.pop(); if (!previous) { setNotice("Nothing to undo"); return; } redoStack.current.push(edit); setEdit(previous); };
    const redo = () => { const next = redoStack.current.pop(); if (!next) { setNotice("Nothing to redo"); return; } undoStack.current.push(edit); setEdit(next); };
    const reset = () => { updateEdit(INITIAL_EDIT); setZoom(100); setBrushMode(null); setCropDraft(null); setNotice("Edits reset"); };
    const { brightness, contrast, saturation, rotation, flipX, flipY, crop, strokes, effect, background, customBackground } = edit;
    const effectFilter = effect === "mono" ? "grayscale(1)" : effect === "warm" ? "sepia(.45) saturate(1.2)" : effect === "cool" ? "hue-rotate(25deg) saturate(1.15)" : "";
    const imageFilter = `brightness(${1 + brightness / 100}) contrast(${1 + contrast / 100}) saturate(${1 + saturation / 100}) ${effectFilter}`;
    const imageTransform = `rotate(${rotation}deg) scale(${flipX ? -1 : 1},${flipY ? -1 : 1})`;
    const maskPaths = strokes.map((stroke) => `<path d="${stroke.points.map(([x,y],i)=>`${i ? "L" : "M"}${x*10},${y*10}`).join(" ")}" fill="none" stroke="${stroke.mode === "erase" ? "black" : "white"}" stroke-width="${stroke.size*10}" stroke-linecap="round" stroke-linejoin="round"/>`).join("");
    const maskSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000"><defs><mask id="cutout" mask-type="luminance"><rect width="1000" height="1000" fill="white"/>${maskPaths}</mask></defs><rect width="1000" height="1000" fill="white" mask="url(#cutout)"/></svg>`;
    const maskUrl = strokes.length ? `url("data:image/svg+xml,${encodeURIComponent(maskSvg)}")` : undefined;

    const pointFromEvent = (event: ReactPointerEvent) => {
        const rect = imageRef.current?.getBoundingClientRect();
        if (!rect) return [50, 50] as [number, number];
        return [Math.max(0, Math.min(100, ((event.clientX - rect.left) / rect.width) * 100)), Math.max(0, Math.min(100, ((event.clientY - rect.top) / rect.height) * 100))] as [number, number];
    };
    const handlePointerDown = (event: ReactPointerEvent) => {
        if (brushMode) {
            event.preventDefault();
            const point = pointFromEvent(event);
            undoStack.current.push(edit); redoStack.current = [];
            strokeRef.current = { points: [point, [point[0] + 0.01, point[1] + 0.01]], mode: brushMode, size: brushSize };
            setEdit((value) => ({ ...value, strokes: [...value.strokes, strokeRef.current!] }));
            (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
        } else if (activeTool === "Crop") {
            const rect = imageRef.current?.getBoundingClientRect(); if (!rect) return;
            const x = ((event.clientX - rect.left) / rect.width) * 100; const y = ((event.clientY - rect.top) / rect.height) * 100;
            setDragStart([x,y]); setCropDraft({ x,y,width:0,height:0 });
            (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
        }
    };
    const handlePointerMove = (event: ReactPointerEvent) => {
        if (strokeRef.current) { const point = pointFromEvent(event); strokeRef.current.points.push(point); setEdit((value) => ({ ...value, strokes: [...value.strokes.slice(0,-1), strokeRef.current!] })); }
        if (dragStart && activeTool === "Crop") {
            const rect = imageRef.current?.getBoundingClientRect(); if (!rect) return;
            const x = ((event.clientX - rect.left) / rect.width) * 100; const y = ((event.clientY - rect.top) / rect.height) * 100;
            setCropDraft({ x: Math.min(dragStart[0],x), y: Math.min(dragStart[1],y), width: Math.abs(x-dragStart[0]), height: Math.abs(y-dragStart[1]) });
        }
    };
    const handlePointerUp = () => {
        if (strokeRef.current) { strokeRef.current = null; }
        if (dragStart && cropDraft && cropDraft.width > 3 && cropDraft.height > 3) setNotice("Crop selection ready — apply it in the tool panel");
        setDragStart(null);
    };

    const exportImage = async (copy = false) => {
        const image = new Image();
        image.src = imageUrl;
        await new Promise<void>((resolve, reject) => { image.onload = () => resolve(); image.onerror = () => reject(new Error("Unable to load image")); });
        const cropX = crop ? Math.round(crop.x / 100 * image.naturalWidth) : 0;
        const cropY = crop ? Math.round(crop.y / 100 * image.naturalHeight) : 0;
        const cropWidth = crop ? Math.max(1, Math.round(crop.width / 100 * image.naturalWidth)) : image.naturalWidth;
        const cropHeight = crop ? Math.max(1, Math.round(crop.height / 100 * image.naturalHeight)) : image.naturalHeight;
        const masked = document.createElement("canvas"); masked.width = image.naturalWidth; masked.height = image.naturalHeight;
        const maskedCtx = masked.getContext("2d"); if (!maskedCtx) return;
        maskedCtx.drawImage(image, 0, 0);
        if (strokes.length) {
            const mask = document.createElement("canvas"); mask.width = image.naturalWidth; mask.height = image.naturalHeight;
            const maskCtx = mask.getContext("2d"); if (!maskCtx) return;
            maskCtx.fillStyle = "white"; maskCtx.fillRect(0,0,mask.width,mask.height);
            for (const stroke of strokes) {
                if (!stroke.points.length) continue;
                maskCtx.beginPath(); stroke.points.forEach(([x,y],i) => i ? maskCtx.lineTo(x/100*mask.width,y/100*mask.height) : maskCtx.moveTo(x/100*mask.width,y/100*mask.height));
                maskCtx.lineCap = "round"; maskCtx.lineJoin = "round"; maskCtx.lineWidth = stroke.size / 100 * mask.width;
                maskCtx.globalCompositeOperation = stroke.mode === "erase" ? "destination-out" : "source-over";
                maskCtx.strokeStyle = "white"; maskCtx.stroke();
            }
            maskCtx.globalCompositeOperation = "source-over";
            maskedCtx.globalCompositeOperation = "destination-in"; maskedCtx.drawImage(mask,0,0); maskedCtx.globalCompositeOperation = "source-over";
        }
        const source = document.createElement("canvas"); source.width = cropWidth; source.height = cropHeight;
        const sourceCtx = source.getContext("2d"); if (!sourceCtx) return;
        sourceCtx.drawImage(masked,cropX,cropY,cropWidth,cropHeight,0,0,cropWidth,cropHeight);
        const swap = Math.abs(rotation % 180) === 90;
        const canvas = document.createElement("canvas");
        canvas.width = swap ? source.height : source.width;
        canvas.height = swap ? source.width : source.height;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        if (background !== "transparent") {
            if (customBackground) {
                const bg = new Image(); bg.src = customBackground;
                await new Promise<void>((resolve) => { bg.onload = () => resolve(); bg.onerror = () => resolve(); });
                if (bg.complete && bg.naturalWidth) ctx.drawImage(bg, 0, 0, canvas.width, canvas.height);
            } else if (background.startsWith("linear-gradient")) {
                const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
                if (background.includes("5bc0eb")) { gradient.addColorStop(0, "#5bc0eb"); gradient.addColorStop(1, "#247ba0"); }
                else { gradient.addColorStop(0, "#f6bd60"); gradient.addColorStop(1, "#f28482"); }
                ctx.fillStyle = gradient; ctx.fillRect(0, 0, canvas.width, canvas.height);
            } else { ctx.fillStyle = background; ctx.fillRect(0, 0, canvas.width, canvas.height); }
        }
        ctx.save();
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate(rotation * Math.PI / 180);
        ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
        ctx.filter = imageFilter;
        ctx.drawImage(source, -source.width / 2, -source.height / 2);
        ctx.restore();
        if (copy && navigator.clipboard && "write" in navigator.clipboard && "ClipboardItem" in window) {
            const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
            if (blob) { await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]); setNotice("Image copied to clipboard"); return; }
        }
        const link = document.createElement("a"); link.href = canvas.toDataURL("image/png");
        link.download = `${(imageName || currentSelectedImage.name).replace(/\.[^.]+$/, "")}_edited.png`;
        link.click(); setNotice("Image downloaded");
    };

    const toolButtons = [
        { name: "Basic Tools", icon: Scissors, primary: true }, { name: "Effects", icon: Sun }, { name: "Background", icon: ImageIcon },
        { name: "Crop", icon: Crop }, { name: "Rotate", icon: RotateCcw }, { name: "Flip", icon: FlipHorizontal },
        { name: "Erase", icon: Eraser }, { name: "Restore", icon: Brush }, { name: "Reset", icon: History },
    ];

    return <div className="editor-page">
        <Toolbar onLogin={() => navigate("/authentication")} dark={dark} onToggleTheme={onToggleTheme} />
        <div className="editor-layout">
            <main className="editor-main">
                <header className="editor-heading"><div><Pencil size={25}/><div><h1>Edit Your Image</h1><p>Fine-tune your image with powerful editing tools</p></div></div><button className="editor-back" onClick={() => navigate(processedImage || recoveredImages?.processed ? `/result/${encodeURIComponent(imageName || currentSelectedImage.name)}` : `/workspace/${encodeURIComponent(imageName || currentSelectedImage.name)}`)}><ArrowLeft size={16}/> Back</button></header>
                <div className="editor-workspace">
                    <section className="editor-canvas-column">
                        <div className="editor-canvas-toolbar"><div><button aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(50,z-10))}><ZoomOut size={17}/></button><span>{zoom}%</span><button aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(150,z+10))}><ZoomIn size={17}/></button></div><div><button aria-label="Undo" onClick={undo} disabled={!undoStack.current.length}><Undo2 size={18}/></button><button aria-label="Redo" onClick={redo} disabled={!redoStack.current.length}><Redo2 size={18}/></button></div></div>
                        <div ref={canvasRef} className={`editor-canvas ${background === "transparent" && !customBackground ? "editor-checker" : ""}`} style={background !== "transparent" ? customBackground ? { backgroundImage: `url(${customBackground})`, backgroundSize: "cover" } : { background } : undefined} onPointerDown={handlePointerDown} onPointerMove={handlePointerMove} onPointerUp={handlePointerUp} onPointerCancel={handlePointerUp}>
                            <div className={`editor-image-wrap ${brushMode ? "brush-active" : activeTool === "Crop" ? "crop-active" : ""}`}>
                            <img ref={imageRef} src={imageUrl} alt="Image being edited" style={{ filter: imageFilter, transform: `${imageTransform} scale(${zoom / 100})`, WebkitMaskImage: maskUrl, maskImage: maskUrl, WebkitMaskSize: "100% 100%", maskSize: "100% 100%", clipPath: crop ? `inset(${crop.y}% ${100-crop.x-crop.width}% ${100-crop.y-crop.height}% ${crop.x}%)` : undefined }} />
                            {(crop || cropDraft) && <span className="editor-crop-box" style={{ left: `${(cropDraft || crop)!.x}%`, top: `${(cropDraft || crop)!.y}%`, width: `${(cropDraft || crop)!.width}%`, height: `${(cropDraft || crop)!.height}%` }} />}
                            </div>
                        </div>
                        <div className="editor-background-strip">{BACKGROUNDS.slice(0,3).map((option) => <button className={background === option.value ? "chosen" : ""} key={option.name} title={option.name} onClick={() => updateEdit({ ...edit, background: option.value, customBackground: null })}><span className={option.name === "Transparent" ? "editor-checker" : ""} style={option.name !== "Transparent" ? { background: option.value } : undefined}>{option.name === "Transparent" && <img src={imageUrl} alt=""/>}</span></button>)}{customBackground && <button className={background === "custom" ? "chosen" : ""} title="Custom image" onClick={() => updateEdit({ ...edit, background: "custom" })}><span style={{backgroundImage:`url(${customBackground})`,backgroundSize:"cover"}}/></button>}<button className="editor-add-background" onClick={() => fileRef.current?.click()}><Plus/><span>Add<br/>Background</span></button><input ref={fileRef} type="file" accept="image/*" hidden onChange={(event) => { const file = event.target.files?.[0]; if (file) { const url = URL.createObjectURL(file); customBackgroundUrls.current.push(url); updateEdit({ ...edit, customBackground: url, background: "custom" }); } event.target.value = ""; }}/></div>
                    </section>

                    <aside className="editor-controls">
                        <div className="editor-tool-grid">{toolButtons.map(({name,icon:Icon,primary}) => <button key={name} className={`${activeTool === name ? "active" : ""} ${primary ? "wide-tool" : ""} ${brushMode === name.toLowerCase() ? "active" : ""}`} onClick={() => { setActiveTool(name); setNotice(""); if (name === "Reset") { reset(); return; } if (name === "Rotate") updateEdit({ ...edit, rotation: rotation + 90 }); else if (name === "Flip") updateEdit({ ...edit, flipX: !flipX }); else if (name === "Erase" || name === "Restore") { setBrushMode(name.toLowerCase() as "erase" | "restore"); } else { setBrushMode(null); if (name === "Crop") setNotice("Drag on the image to select a crop area"); } }}><Icon/><span>{name}</span></button>)}</div>
                        <div className="editor-adjustments"><h2>{activeTool === "Effects" ? "Effects & Adjustments" : activeTool === "Background" ? "Background" : activeTool === "Crop" ? "Crop selection" : "Adjustments"}</h2>{brushMode && <label className="editor-brush-size">Brush size <input type="range" min="2" max="18" value={brushSize} onChange={(event) => setBrushSize(Number(event.target.value))}/><output>{brushSize}</output></label>}{activeTool === "Crop" && <button className="editor-apply-crop" onClick={() => { if (cropDraft && cropDraft.width > 3 && cropDraft.height > 3) { updateEdit({ ...edit, crop: cropDraft }); setCropDraft(null); setNotice("Crop applied"); } else { setCropDraft(null); updateEdit({ ...edit, crop: null }); setNotice("Crop cleared"); } }}>{cropDraft ? "Apply Crop" : "Clear Crop"}</button>}{activeTool === "Effects" && <div className="editor-presets">{[{name:"Original",effect:"none"},{name:"Mono",effect:"mono"},{name:"Warm",effect:"warm"},{name:"Cool",effect:"cool"}].map((preset) => <button key={preset.name} className={effect === preset.effect ? "selected" : ""} onClick={() => { updateEdit({ ...edit, effect: preset.effect as EditState["effect"] }); setNotice(`${preset.name} effect selected`); }}>{preset.name}</button>)}</div>}{[["Brightness",brightness,"brightness",Sun],["Contrast",contrast,"contrast",Contrast],["Saturation",saturation,"saturation",Droplet]].map(([label,value,key,Icon]) => { const RangeIcon = Icon as typeof Sun; return <label className="editor-range" key={label as string}><span className="range-icon"><RangeIcon size={18}/></span><span className="range-label">{label as string}<input type="range" min={-50} max={50} value={value as number} onPointerDown={() => { undoStack.current.push(edit); redoStack.current = []; }} onKeyDown={() => { undoStack.current.push(edit); redoStack.current = []; }} onChange={(event) => setEdit((current) => ({ ...current, [key as string]: Number(event.target.value) }))}/></span><output>{value as number}</output></label>; })}{activeTool === "Background" && <div className="editor-background-picks">{BACKGROUNDS.map((option) => <button key={option.name} onClick={() => updateEdit({ ...edit, background: option.value, customBackground: null })}><span style={option.value === "transparent" ? undefined : { background: option.value }} className={option.value === "transparent" ? "editor-checker" : ""}/>{option.name}</button>)}</div>}</div>
                        <div className="editor-export"><button className="editor-download" onClick={() => void exportImage()}><Download size={19}/> Download Image</button><button className="editor-copy" onClick={() => void exportImage(true)}><Check size={18}/> Copy Image</button></div>
                    </aside>
                </div>
                {notice && <div className="editor-notice" role="status">{notice}<button onClick={() => setNotice("")}><ChevronDown size={15}/></button></div>}
            </main>
        </div>
        {historyOpen && <div className="editor-history-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setHistoryOpen(false); }}><section className="editor-history-dialog" role="dialog" aria-modal="true" aria-labelledby="editor-history-title"><header><div><History size={19}/><h2 id="editor-history-title">Edit history</h2></div><button aria-label="Close history" onClick={() => setHistoryOpen(false)}><X size={19}/></button></header><p>Restore a previous editing state from this session.</p><button className="editor-history-item current" onClick={() => setHistoryOpen(false)}><span>Current version</span><small>Latest edits</small></button>{[...undoStack.current].reverse().map((state,index) => <button className="editor-history-item" key={`${index}-${state.rotation}-${state.brightness}`} onClick={() => { updateEdit(state); setHistoryOpen(false); setNotice("Previous edit restored"); }}><span>Edit step {undoStack.current.length-index}</span><small>{state.crop ? "Crop applied" : state.strokes.length ? "Brush edit" : state.effect !== "none" ? `${state.effect} effect` : "Image adjustment"}</small></button>)}{!undoStack.current.length && <div className="editor-history-empty">Your edits will appear here as you work.</div>}</section></div>}
    </div>;
}
