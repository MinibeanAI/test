
export interface ImageData {
  base64: string;
  mimeType: string;
  url: string;
}

export enum EditAction {
  REMOVE_BG = "Remove the background and make it pure white",
  STUDIO_LIGHT = "Apply professional studio lighting to this product",
  ADD_SHADOW = "Add a soft natural drop shadow beneath the product",
  RETRO_FILTER = "Add a warm retro vintage film filter",
  MINIMALIST = "Clean up the surroundings and place the product in a minimalist aesthetic setting",
}
