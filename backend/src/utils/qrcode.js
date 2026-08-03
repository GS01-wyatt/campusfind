import QRCode from "qrcode";

export const generateItemQR = async (itemId, itemType) => {
  const url = `${process.env.CLIENT_URL}/items/${itemType}/${itemId}`;
  try {
    return await QRCode.toDataURL(url, { margin: 1, width: 300, color: { dark: "#14213D", light: "#FBF7F0" } });
  } catch (err) {
    console.error(`[qrcode] generation failed: ${err.message}`);
    return "";
  }
};
