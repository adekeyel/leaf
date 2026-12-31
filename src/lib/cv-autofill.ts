// Turns a picked CV file into the input the AI parser expects.
export async function readCvFile(file: File): Promise<{ pdfBase64?: string; text?: string }> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".pdf")) {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("Could not read the file."));
      reader.readAsDataURL(file);
    });
    return { pdfBase64: dataUrl.slice(dataUrl.indexOf(",") + 1) };
  }
  if (name.endsWith(".docx")) {
    const mammoth = await import("mammoth");
    const { value } = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
    return { text: value };
  }
  throw new Error("Auto-fill works with PDF and .docx files.");
}
