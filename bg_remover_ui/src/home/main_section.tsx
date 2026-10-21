import './main_section.css';
import {CircleCheck, Sparkles, UploadCloud,Target} from "lucide-react";
import {useRef, useState} from "react";
import before_dog from '../assets/before_dog.jpg';
import dog_checkerboard from '../assets/dog_checkerboard.png';
import { useSelectedImage } from "../context/SelectedImageContext";
import { createImageSlug } from "../utils/ImageUrl";
import {useNavigate} from "react-router-dom";

export default function  MainSection(){

    const navigate = useNavigate();
    const { setSelectedImage } = useSelectedImage(); //  for the context

    const [isDragging, setIsDragging] = useState(false);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [error, setError] = useState("");

    const fileInputRef = useRef<HTMLInputElement>(null);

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




        return(
        <>

            <main className={"main-section-container"}>


                <section className={"main-section-left"} >

                    <div className={"main-section-ai_badge"}>✧･ﾟ AI Powered Background Remover</div>

                    <div className={"main-section-title1"}>Remove Backgrounds</div>
                    <div className={"main-section-title2"}>
                        with
                        <span> AI Precision</span>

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

                    <div className={"main-section-upload-container"}>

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

                            <UploadCloud  strokeWidth={1.5} color = "#2563EB"  size ={32}  />

                            <p>Drag & Drop your image here</p>
                            <p>or</p>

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

                                Choose File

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
                                <p style={{color:"gray" , marginTop:"5px" , fontWeight:"normal"}} >Supports JPG, PNG, WEBP ● Max size 15 MB </p>
                            )}

                        </div>


                    </div>



                </section>



                <section className={"main-section-right-preview"}>

                    <div className="hero-preview-container">

                        <div className="hero-preview-circle-hallow">


                        </div>

                        <div className="hero-preview-before">
                            <span className="preview-label">Before</span>
                            <img
                                src={before_dog}
                                alt="Original image with background"
                            />
                        </div>

                        <div className="hero-preview-after">
                            <span className="preview-label">After</span>
                            <img
                                src={dog_checkerboard}
                                alt="Image with background removed"
                            />
                        </div>

                    </div>

                </section>


            </main>


        </>
    )


}