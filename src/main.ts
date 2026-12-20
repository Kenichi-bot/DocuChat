const uploadForm = document.getElementById('uploadForm') as HTMLFormElement;
const fileInput = document.getElementById('fileInput') as HTMLInputElement;
const responseContainer = document.getElementById('responseContainer') as HTMLDivElement;
const uploadBtn = uploadForm.querySelector('button[type="submit"]') as HTMLButtonElement;

uploadForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const file = fileInput.files?.[0];
  if (!file) {
    responseContainer.textContent = 'Please select a file first.';
    return;
  }

  uploadBtn.disabled = true;
  uploadBtn.textContent = 'Uploading...';
  responseContainer.textContent = 'Uploading and indexing...';

  try {
    const formData = new FormData();
    formData.append('file', file);

    const res = await fetch('http://localhost:3000/api/upload', {
      method: 'POST',
      body: formData,
    });

    const data = await res.json();
    responseContainer.textContent = res.ok ? data.message : data.error;
    if (res.ok) {
      fileInput.value = '';
      await loadFiles();
    }
  } catch {
    responseContainer.textContent = 'Network error while uploading.';
  } finally {
    uploadBtn.disabled = false;
    uploadBtn.textContent = 'Upload';
  }
});

const fileList = document.getElementById('fileList') as HTMLDivElement;

async function loadFiles() {
  const res = await fetch('http://localhost:3000/api/files');
  const data = await res.json();

  if (!res.ok) {
    fileList.textContent = data.error || 'Failed to load files';
    return;
  }

  if (data.files.length === 0) {
    fileList.innerHTML = '<p>No files in store yet.</p>';
    return;
  }

  fileList.innerHTML = data.files
    .map(
      (f: { name: string; displayName: string }) => `
        <div>
          <span>${f.displayName}</span>
          <button type="button" data-name="${encodeURIComponent(f.name)}">Delete</button>
        </div>
      `
    )
    .join('');
}

fileList.addEventListener('click', async (e) => {
  const target = e.target as HTMLElement;
  if (target.tagName !== 'BUTTON') return;

  const encodedName = target.getAttribute('data-name');
  if (!encodedName) return;

  const res = await fetch(`http://localhost:3000/api/files?name=${encodedName}`, {
    method: 'DELETE',
  });

  if (res.ok) {
    await loadFiles();
  }
});

// Load existing files when the page opens
loadFiles();

const chatForm = document.getElementById('chatForm') as HTMLFormElement;
const chatInput = document.getElementById('chatInput') as HTMLInputElement;
const chatMessages = document.getElementById('chatMessages') as HTMLDivElement;
const sendBtn = chatForm.querySelector('button[type="submit"]') as HTMLButtonElement;

chatForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const question = chatInput.value.trim();
  if (!question) return;

  chatMessages.innerHTML += `<p><strong>You:</strong> ${question}</p>`;
  chatInput.value = '';

  sendBtn.disabled = true;
  sendBtn.textContent = 'Thinking...';
  chatInput.disabled = true;

  try {
    const res = await fetch('http://localhost:3000/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question }),
    });

    const data = await res.json();
    chatMessages.innerHTML += `<p><strong>AI:</strong> ${res.ok ? data.answer : data.error}</p>`;
  } catch {
    chatMessages.innerHTML += `<p><strong>AI:</strong> Network error while generating answer.</p>`;
  } finally {
    sendBtn.disabled = false;
    sendBtn.textContent = 'Send';
    chatInput.disabled = false;
    chatInput.focus();
  }
});