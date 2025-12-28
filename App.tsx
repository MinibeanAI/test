
import React, { useState, useCallback, useRef } from 'react';
import { Button } from './components/Button';
import { editImage } from './services/geminiService';
import { ImageData, EditAction } from './types';

const App: React.FC = () => {
  const [originalImage, setOriginalImage] = useState<ImageData | null>(null);
  const [editedImage, setEditedImage] = useState<ImageData | null>(null);
  const [instruction, setInstruction] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        setOriginalImage({
          base64: base64,
          mimeType: file.type,
          url: base64
        });
        setEditedImage(null);
        setError(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleEdit = async (prompt?: string) => {
    const finalInstruction = prompt || instruction;
    if (!originalImage || !finalInstruction.trim()) return;

    setIsProcessing(true);
    setError(null);
    try {
      const result = await editImage(originalImage, finalInstruction);
      setEditedImage(result);
    } catch (err: any) {
      setError(err.message || "Something went wrong during image processing.");
      console.error(err);
    } finally {
      setIsProcessing(false);
    }
  };

  const downloadImage = () => {
    if (!editedImage) return;
    const link = document.createElement('a');
    link.href = editedImage.url;
    link.download = 'snapclean-product-photo.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const reset = () => {
    setOriginalImage(null);
    setEditedImage(null);
    setInstruction('');
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="min-h-screen pb-24 md:pb-12 bg-gray-50 flex flex-col items-center">
      {/* Header */}
      <header className="w-full bg-white border-b border-gray-200 py-4 px-6 flex justify-between items-center sticky top-0 z-50 shadow-sm">
        <div className="flex items-center gap-2">
          <div className="bg-indigo-600 p-2 rounded-lg">
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
            </svg>
          </div>
          <h1 className="text-xl font-bold text-gray-900 tracking-tight">SnapClean AI</h1>
        </div>
        {originalImage && (
          <Button variant="secondary" onClick={reset} className="text-sm">
            Start Over
          </Button>
        )}
      </header>

      <main className="max-w-6xl w-full p-4 md:p-8 flex flex-col gap-8 flex-1">
        {!originalImage ? (
          <div className="flex-1 flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
            <div className="bg-indigo-50 p-8 rounded-3xl border-2 border-dashed border-indigo-200 max-w-lg w-full transition-all hover:border-indigo-400">
              <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-sm">
                <svg className="w-8 h-8 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"></path>
                </svg>
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Clean your product photos</h2>
              <p className="text-gray-500 mb-8">Upload a photo to remove background, fix lighting, or add artistic filters with AI.</p>
              
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileUpload}
                accept="image/*"
                className="hidden"
              />
              <Button 
                onClick={() => fileInputRef.current?.click()} 
                className="w-full py-4 text-lg"
              >
                Upload Image
              </Button>
              <p className="mt-4 text-xs text-gray-400">Supported formats: PNG, JPG, WEBP</p>
            </div>

            <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-4 opacity-50 grayscale hover:grayscale-0 hover:opacity-100 transition-all duration-700">
               {[1,2,3,4].map(i => (
                 <img key={i} src={`https://picsum.photos/seed/product-${i}/200/200`} alt="sample" className="w-32 h-32 object-cover rounded-xl" />
               ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-col lg:flex-row gap-8">
            {/* Viewport Side */}
            <div className="flex-1 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Original</span>
                  </div>
                  <div className="aspect-square bg-gray-100 rounded-xl overflow-hidden flex items-center justify-center border border-gray-50">
                    <img src={originalImage.url} alt="Original" className="max-h-full object-contain" />
                  </div>
                </div>

                <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 relative min-h-[300px]">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">AI Result</span>
                    {editedImage && (
                      <Button variant="secondary" onClick={downloadImage} className="py-1 px-3 text-xs">
                        Download
                      </Button>
                    )}
                  </div>
                  <div className="aspect-square bg-gray-100 rounded-xl overflow-hidden flex items-center justify-center border border-gray-50 relative">
                    {editedImage ? (
                      <img src={editedImage.url} alt="Result" className="max-h-full object-contain" />
                    ) : isProcessing ? (
                      <div className="absolute inset-0 bg-white/50 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
                         <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-4"></div>
                         <p className="text-sm font-medium text-gray-700">AI is polishing your photo...</p>
                         <p className="text-xs text-gray-400 mt-1">This usually takes 10-20 seconds</p>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center p-8 text-center text-gray-400">
                        <svg className="w-12 h-12 mb-2 opacity-20" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"></path>
                        </svg>
                        <p className="text-sm">Select an action or type instructions below</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {error && (
                <div className="bg-red-50 border border-red-100 text-red-600 p-4 rounded-xl text-sm flex items-start gap-3">
                  <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                  </svg>
                  {error}
                </div>
              )}
            </div>

            {/* Controls Side */}
            <div className="lg:w-80 space-y-6">
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                <h3 className="text-sm font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-indigo-600 rounded-full"></span>
                  Quick Actions
                </h3>
                <div className="space-y-2">
                  <Button 
                    variant="secondary" 
                    className="w-full text-left justify-start text-xs h-auto py-2 px-3 border-gray-200" 
                    onClick={() => handleEdit(EditAction.REMOVE_BG)}
                    isLoading={isProcessing && instruction === ''}
                  >
                    ✨ Remove Background
                  </Button>
                  <Button 
                    variant="secondary" 
                    className="w-full text-left justify-start text-xs h-auto py-2 px-3 border-gray-200"
                    onClick={() => handleEdit(EditAction.STUDIO_LIGHT)}
                    isLoading={isProcessing && instruction === ''}
                  >
                    💡 Studio Lighting
                  </Button>
                  <Button 
                    variant="secondary" 
                    className="w-full text-left justify-start text-xs h-auto py-2 px-3 border-gray-200"
                    onClick={() => handleEdit(EditAction.MINIMALIST)}
                    isLoading={isProcessing && instruction === ''}
                  >
                    🖼️ Minimalist Aesthetic
                  </Button>
                  <Button 
                    variant="secondary" 
                    className="w-full text-left justify-start text-xs h-auto py-2 px-3 border-gray-200"
                    onClick={() => handleEdit(EditAction.RETRO_FILTER)}
                    isLoading={isProcessing && instruction === ''}
                  >
                    🎞️ Vintage Film Look
                  </Button>
                </div>
              </div>

              <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                <h3 className="text-sm font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-indigo-600 rounded-full"></span>
                  Custom Instruction
                </h3>
                <textarea
                  className="w-full h-32 p-3 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all resize-none mb-4"
                  placeholder="e.g., Change background to a beach, add more reflections, or remove the shadow..."
                  value={instruction}
                  onChange={(e) => setInstruction(e.target.value)}
                  disabled={isProcessing}
                />
                <Button 
                  className="w-full" 
                  onClick={() => handleEdit()}
                  isLoading={isProcessing}
                  disabled={!instruction.trim()}
                >
                  Apply Instruction
                </Button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Persistent Call-to-Action / Status Bar for Mobile */}
      <footer className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-md border-t border-gray-200 p-4 md:hidden flex justify-center z-50">
        {!originalImage ? (
           <Button onClick={() => fileInputRef.current?.click()} className="w-full max-w-sm">
             Select Image
           </Button>
        ) : (
          <div className="flex gap-2 w-full max-w-sm">
            <Button variant="secondary" onClick={reset} className="flex-1">
              Reset
            </Button>
            {editedImage && (
              <Button onClick={downloadImage} className="flex-1">
                Save
              </Button>
            )}
          </div>
        )}
      </footer>
    </div>
  );
};

export default App;
