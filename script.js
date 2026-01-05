document.addEventListener('DOMContentLoaded', () => {
    // Elements
    const imageUpload = document.getElementById('imageUpload');
    const fileName = document.getElementById('fileName');
    const subtitleHeightInput = document.getElementById('subtitleHeight');
    const fontSizeInput = document.getElementById('fontSize');
    const fontColorInput = document.getElementById('fontColor');
    const outlineColorInput = document.getElementById('outlineColor');
    const subtitleText = document.getElementById('subtitleText');
    const generateBtn = document.getElementById('generateBtn');
    const saveBtn = document.getElementById('saveBtn');
    const canvas = document.getElementById('previewCanvas');
    const ctx = canvas.getContext('2d');
    const canvasContainer = document.getElementById('canvasContainer');
    const placeholderText = canvasContainer.querySelector('.placeholder-text');

    let originalImage = null;

    // Event Listeners
    imageUpload.addEventListener('change', handleImageUpload);
    generateBtn.addEventListener('click', generateImage);
    saveBtn.addEventListener('click', saveImage);

    // Image Upload Handler
    function handleImageUpload(e) {
        const file = e.target.files[0];
        if (!file) return;

        fileName.textContent = file.name;

        const reader = new FileReader();
        reader.onload = (event) => {
            const img = new Image();
            img.onload = () => {
                originalImage = img;
                // Preview original image
                previewOriginalImage();
            };
            img.src = event.target.result;
        };
        reader.readAsDataURL(file);
    }

    // Preview Original Image
    function previewOriginalImage() {
        if (!originalImage) return;

        // Reset canvas size to image size
        canvas.width = originalImage.width;
        canvas.height = originalImage.height;

        // Draw image
        ctx.drawImage(originalImage, 0, 0);

        // UI updates
        canvas.style.display = 'block';
        if (placeholderText) placeholderText.style.display = 'none';
        saveBtn.disabled = true; // Need to generate first to save result
    }

    // Generate Subtitle Image
    function generateImage() {
        if (!originalImage) {
            alert('请先上传图片！');
            return;
        }

        const text = subtitleText.value;
        const lines = text.split('\n').filter(line => line.trim() !== ''); // Filter empty lines if desired, or keep them for spacing
        
        // Settings
        const subHeight = parseInt(subtitleHeightInput.value) || 40;
        const fSize = parseInt(fontSizeInput.value) || 20;
        const fColor = fontColorInput.value;
        const oColor = outlineColorInput.value;

        // Calculate dimensions
        const totalWidth = originalImage.width;
        // Total height = Original Image Height + (Number of lines * Subtitle Height)
        // Wait, logic check:
        // Usually these memes keep the full original image, then append slices below it.
        // OR does the first line overlay on the original image?
        // PRD says: "生成的图片将保留原图，并在底部根据文字行数，重复拼接原图底部的背景区域"
        // Interpretation: Original Image (full) + Line 1 Slice + Line 2 Slice...
        // Actually, often the LAST part of the original image is where the subtitle is.
        // If we want "movie subtitle splicing" effect:
        // Top part: Full original image.
        // Below parts: Slices of the bottom background for subsequent lines.
        // However, usually the first line of text is ON the original image bottom.
        // But the PRD says: "每一行文字对应生成图片底部的一条拼接区域" (Each line of text corresponds to a spliced area at the bottom).
        // Let's stick to the PRD's specific algorithm:
        // 1. Draw Original Image.
        // 2. For EACH line of text (loop i=0 to n):
        //    Draw background slice at `OriginalHeight + i*SubHeight`
        //    Draw text.
        // This means ALL text is BELOW the original image.
        
        // Wait, looking at the reference image provided by user:
        // The cat image is at the top.
        // Below it, there are multiple slices with text:
        // "别吵"
        // "我在给自己写钓鱼网站呢"
        // ...
        // It looks like the text is indeed in the appended slices.
        // BUT, usually in these memes, the first subtitle is often embedded in the main image.
        // Let's look at the PRD again carefully:
        // "Total Height = Original Height + (Text Lines * Subtitle Height)"
        // This implies strict appending.
        // "Loop ... for i=0...: Draw background at OriginalHeight + i*SubHeight"
        // This confirms we append ALL lines.
        
        // However, if the user wants the FIRST line to be "inside" the original image, they might be surprised.
        // But let's follow the PRD strictly as requested. The visual in the screenshot shows the text *below* the main scene typically, or the main scene *is* the first frame. 
        // Actually, looking at the provided screenshot in the prompt:
        // The first line "别吵" seems to be on a slice that looks identical to the bottom of the main image.
        // It looks like the main image ends, then the slices begin.
        
        const totalHeight = originalImage.height + (lines.length * subHeight);

        // Resize canvas
        canvas.width = totalWidth;
        canvas.height = totalHeight;

        // 1. Draw Original Image
        ctx.drawImage(originalImage, 0, 0);

        // 2. Prepare Context for Text
        ctx.font = `${fSize}px sans-serif`; // You can add font family selection later
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3; // Outline width
        ctx.lineJoin = 'round';

        // 3. Loop and Slice
        const sliceY = originalImage.height - subHeight; // Start Y of the slice in original image
        const sliceHeight = subHeight;

        lines.forEach((line, index) => {
            const destY = originalImage.height + (index * subHeight);

            // Draw Background Slice
            // drawImage(image, sx, sy, sWidth, sHeight, dx, dy, dWidth, dHeight)
            ctx.drawImage(
                originalImage,
                0, sliceY, totalWidth, sliceHeight, // Source
                0, destY, totalWidth, sliceHeight   // Destination
            );

            // Draw Text
            const textX = totalWidth / 2;
            const textY = destY + (sliceHeight / 2);

            // Outline
            ctx.strokeStyle = oColor;
            ctx.strokeText(line, textX, textY);

            // Fill
            ctx.fillStyle = fColor;
            ctx.fillText(line, textX, textY);
        });

        // Enable save button
        saveBtn.disabled = false;
        
        // Scroll to view result if needed
        canvas.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    // Save Image
    function saveImage() {
        if (!originalImage || canvas.width === 0) return;

        const link = document.createElement('a');
        link.download = 'subtitle-image.png';
        link.href = canvas.toDataURL('image/png');
        link.click();
    }
});
