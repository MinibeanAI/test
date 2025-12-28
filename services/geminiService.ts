
import { GoogleGenAI } from "@google/genai";
import { ImageData } from "../types";

export const editImage = async (
  originalImage: ImageData,
  instruction: string
): Promise<ImageData> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  
  const imagePart = {
    inlineData: {
      mimeType: originalImage.mimeType,
      data: originalImage.base64.split(',')[1] || originalImage.base64,
    },
  };

  const textPart = {
    text: instruction
  };

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: { parts: [imagePart, textPart] },
  });

  if (!response.candidates?.[0]?.content?.parts) {
    throw new Error("No output generated from AI");
  }

  for (const part of response.candidates[0].content.parts) {
    if (part.inlineData) {
      const base64Data = part.inlineData.data;
      const mimeType = part.inlineData.mimeType || 'image/png';
      return {
        base64: base64Data,
        mimeType: mimeType,
        url: `data:${mimeType};base64,${base64Data}`
      };
    }
  }

  throw new Error("The AI didn't return an image part. Please try a different instruction.");
};
