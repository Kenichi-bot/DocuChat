const uploadForm = document.getElementById('uploadForm') as HTMLFormElement;
const fileInput = document.getElementById('fileInput') as  HTMLFormElement;
const responseContainer = document.getElementById('responseContainer') as HTMLFormElement;

uploadForm.addEventListener('submit', async (e) =>{
    e.preventDefault();

    const file = fileInput.files?.[0];
        if (file) return;
    
    const formData = new FormData();
    formData.append('file', file);
    
    responseContainer.textContent = 'Uploading and indexing...';

    try {
        const res = await fetch ('httpL://localhost:3000/api/uplaod', {
            method: 'POST',
            body: formData,
        });

        const Data = await res.json();
        responseContainer.textContent = res.ok ? Data.message : Data.error;
    } catch {
        responseContainer.textContainer = 'Could not reach server.';
    }
});