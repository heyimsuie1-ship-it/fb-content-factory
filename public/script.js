const promptInput = document.getElementById('prompt');
const generateBtn = document.getElementById('generateBtn');
const statusEl = document.getElementById('status');
const imageWrapper = document.getElementById('imageWrapper');

generateBtn.addEventListener('click', async () => {
  const prompt = promptInput.value.trim();
  if (!prompt) {
    statusEl.textContent = 'Please enter a prompt or quote first.';
    statusEl.className = 'status error';
    return;
  }

  statusEl.textContent = 'Generating image... this may take a few seconds.';
  statusEl.className = 'status';
  generateBtn.disabled = true;
  generateBtn.textContent = 'Generating...';

  try {
    const response = await fetch('/api/generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ prompt })
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      statusEl.textContent = error.error || 'Image generation failed.';
      statusEl.className = 'status error';
      return;
    }

    const data = await response.json();

    imageWrapper.innerHTML = '';
    const img = document.createElement('img');
    img.src = data.image;
    img.alt = 'Generated AI image';
    imageWrapper.appendChild(img);

    statusEl.textContent = 'Image generated successfully. You can generate another one.';
    statusEl.className = 'status success';
  } catch (e) {
    statusEl.textContent = 'Network error. Please try again.';
    statusEl.className = 'status error';
  } finally {
    generateBtn.disabled = false;
    generateBtn.textContent = 'Generate Image';
  }
});