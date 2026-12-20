const uploadForm = document.getElementById('uploadForm') as HTMLFormElement;
const fileInput = document.getElementById('fileInput') as HTMLInputElement;
const responseContainer = document.getElementById('responseContainer') as HTMLDivElement;

uploadForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const file = fileInput.files?.[0];
  if (!file) {
    responseContainer.textContent = 'Please select a file first.';
    return;
  }

  const formData = new FormData();
  formData.append('file', file);
  responseContainer.textContent = 'Uploading and indexing...';

  const res = await fetch('http://localhost:3000/api/upload', {
    method: 'POST',
    body: formData,
  });

  const data = await res.json();
  responseContainer.textContent = res.ok ? data.message : data.error;
});

const chatForm = document.getElementById('chatForm') as HTMLFormElement;
const chatInput = document.getElementById('chatInput') as HTMLInputElement;
const chatMessages = document.getElementById('chatMessages') as HTMLDivElement;

chatForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const question = chatInput.value.trim();
  if (!question) return;

  chatMessages.innerHTML += `<p><strong>You:</strong> ${question}</p>`;
  chatInput.value = '';

  const res = await fetch('http://localhost:3000/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question }),
  });

  const data = await res.json();
  chatMessages.innerHTML += `<p><strong>AI:</strong> ${res.ok ? data.answer : data.error}</p>`;
});