import {
    createContext,
    useContext,
    useState,
    type ReactNode,
} from "react";

interface SelectedImageContextType {
    selectedImage: File | null;
    setSelectedImage: (file: File | null) => void;
    processedImage: Blob | null;
    setProcessedImage: (image: Blob | null) => void;
}

const SelectedImageContext =
    createContext<SelectedImageContextType | undefined>(undefined);

export function SelectedImageProvider({
                                          children,
                                      }: {
    children: ReactNode;
}) {
    const [selectedImage, setSelectedImage] = useState<File | null>(null);
    const [processedImage, setProcessedImage] = useState<Blob | null>(null);

    return (
        <SelectedImageContext.Provider
            value={{
                selectedImage,
                setSelectedImage,
                processedImage,
                setProcessedImage,
            }}
        >
            {children}
        </SelectedImageContext.Provider>
    );
}

export function useSelectedImage() {
    const context = useContext(SelectedImageContext);

    if (!context) {
        throw new Error(
            "useSelectedImage must be used inside SelectedImageProvider"
        );
    }

    return context;
}