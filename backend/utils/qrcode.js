const QRCode = require('qrcode');
const path = require('path');
const fs = require('fs');

// Create qrcodes directory if it doesn't exist
const qrCodesDir = path.join(__dirname, '..', 'qrcodes');
if (!fs.existsSync(qrCodesDir)) {
  fs.mkdirSync(qrCodesDir, { recursive: true });
}

// Generate QR code for prescription
const generateQRCode = async (prescriptionId, qrCodeData) => {
  try {
    const fileName = `${prescriptionId}.png`;
    const filePath = path.join(qrCodesDir, fileName);

    // Generate QR code
    await QRCode.toFile(filePath, qrCodeData, {
      errorCorrectionLevel: 'H',
      type: 'png',
      width: 300,
      margin: 1
    });

    return `/qrcodes/${fileName}`;
  } catch (error) {
    console.error('Error generating QR code:', error);
    throw error;
  }
};

// Generate QR code as data URL (base64)
const generateQRCodeDataURL = async (qrCodeData) => {
  try {
    const dataUrl = await QRCode.toDataURL(qrCodeData, {
      errorCorrectionLevel: 'H',
      width: 300,
      margin: 1
    });
    return dataUrl;
  } catch (error) {
    console.error('Error generating QR code data URL:', error);
    throw error;
  }
};

module.exports = {
  generateQRCode,
  generateQRCodeDataURL
};