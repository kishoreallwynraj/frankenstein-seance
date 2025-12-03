<svelte:options customElement="svelte-uploader" />

<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import type { SampleCode, FileUploadEvent, SampleSelectedEvent } from './types';

  export let samples: string = '[]';
  export let maxSize: number = 10 * 1024 * 1024; // 10MB

  const dispatch = createEventDispatcher();

  let parsedSamples: SampleCode[] = [];
  let selectedFile: File | null = null;
  let isDragging = false;
  let error = '';
  let mode: 'upload' | 'sample' = 'upload';
  let selectedSampleId = '';
  let detectedLanguage = '';

  // Parse samples prop
  $: {
    try {
      parsedSamples = typeof samples === 'string' ? JSON.parse(samples) : samples;
      console.log('Parsed samples:', parsedSamples);
    } catch {
      parsedSamples = [];
    }
  }

  // Language detection based on file extension
  const languageMap: Record<string, string> = {
    'py': 'python',
    'js': 'javascript',
    'ts': 'typescript',
    'java': 'java',
    'c': 'c',
    'cpp': 'cpp',
    'cc': 'cpp',
    'cxx': 'cpp',
    'rs': 'rust',
    'go': 'go'
  };

  function detectLanguage(filename: string): string {
    const ext = filename.split('.').pop()?.toLowerCase() || '';
    return languageMap[ext] || 'unknown';
  }

  function validateFile(file: File): string {
    if (file.size > maxSize) {
      return `File size exceeds ${(maxSize / 1024 / 1024).toFixed(0)}MB limit`;
    }

    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!Object.keys(languageMap).includes(ext)) {
      return 'Unsupported file type. Please upload a code file (.py, .js, .ts, .java, .c, .cpp, .rs, .go)';
    }

    return '';
  }

  function handleDragOver(event: DragEvent) {
    event.preventDefault();
    isDragging = true;
  }

  function handleDragLeave(event: DragEvent) {
    event.preventDefault();
    isDragging = false;
  }

  async function handleDrop(event: DragEvent) {
    event.preventDefault();
    isDragging = false;
    error = '';

    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      await processFile(files[0]);
    }
  }

  async function handleFileSelect(event: Event) {
    const input = event.target as HTMLInputElement;
    const files = input.files;
    
    if (files && files.length > 0) {
      await processFile(files[0]);
    }
  }

  async function processFile(file: File) {
    error = '';
    
    const validationError = validateFile(file);
    if (validationError) {
      error = validationError;
      return;
    }

    selectedFile = file;
    detectedLanguage = detectLanguage(file.name);

    try {
      const code = await file.text();
      
      const eventDetail: FileUploadEvent = {
        file,
        filename: file.name,
        language: detectedLanguage,
        code
      };

      // Dispatch Svelte event
      dispatch('code-uploaded', eventDetail);

      // Dispatch native custom event for cross-framework communication
      const customEvent = new CustomEvent('code-uploaded', {
        detail: eventDetail,
        bubbles: true,
        composed: true
      });
      window.dispatchEvent(customEvent);
    } catch (err) {
      error = 'Failed to read file';
      console.error('File read error:', err);
    }
  }

  // Reactive statement to handle sample selection changes
  $: if (selectedSampleId && parsedSamples.length > 0) {
    console.log('Selected sample ID changed:', selectedSampleId);
    
    const sample = parsedSamples.find(s => String(s.id) === String(selectedSampleId));
    if (sample) {
      console.log('Sample found:', sample);
      
      error = '';
      selectedFile = null;

      // Get code content from the sample
      if (sample.code_content) {
        const eventDetail = {
          filename: sample.title,
          language: sample.language,
          code: sample.code_content
        };

        console.log('Dispatching sample-selected event:', eventDetail);

        // Dispatch custom event
        const event = new CustomEvent('sample-selected', {
          detail: eventDetail,
          bubbles: true,
          composed: true
        });
        window.dispatchEvent(event);
      } else {
        error = 'Sample code content is missing';
        console.error('Sample missing code_content:', sample);
      }
    } else {
      console.error('Sample not found for id:', selectedSampleId, 'Available IDs:', parsedSamples.map(s => s.id));
    }
  }

  function switchMode(newMode: 'upload' | 'sample') {
    mode = newMode;
    error = '';
    selectedFile = null;
    selectedSampleId = '';
  }

  function formatSize(bytes: number): string {
    return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
  }
</script>

<div class="uploader-container">
  <div class="microfrontend-badge svelte" title="This uploader is built with Svelte 4 and compiled to a Web Component">
    <svg class="framework-icon" viewBox="0 0 98.1 118" xmlns="http://www.w3.org/2000/svg">
      <path fill="#ff3e00" d="M91.8 15.6C80.9-.1 59.2-4.7 43.6 5.2L16.1 22.8C8.6 27.5 3.4 35.2 1.9 43.9c-1.3 7.3-.2 14.8 3.3 21.3-2.4 3.6-4 7.6-4.7 11.8-1.6 8.9.5 18.1 5.7 25.4 11 15.7 32.6 20.3 48.2 10.4l27.5-17.5c7.5-4.7 12.7-12.4 14.2-21.1 1.3-7.3.2-14.8-3.3-21.3 2.4-3.6 4-7.6 4.7-11.8 1.7-9-.4-18.2-5.7-25.5"/>
      <path fill="#fff" d="M40.9 103.9c-8.9 2.3-18.2-1.2-23.4-8.7-3.2-4.4-4.4-9.9-3.5-15.3.2-.9.4-1.7.6-2.6l.5-1.6 1.4 1c3.3 2.4 6.9 4.2 10.8 5.4l1 .3-.1 1c-.1 1.4.3 2.9 1.1 4.1 1.6 2.3 4.4 3.4 7.1 2.7.6-.2 1.2-.4 1.7-.7L65.5 72c1.4-.9 2.3-2.2 2.6-3.8.3-1.6-.1-3.3-1-4.6-1.6-2.3-4.4-3.3-7.1-2.6-.6.2-1.2.4-1.7.7l-10.5 6.7c-1.7 1.1-3.6 1.9-5.6 2.4-8.9 2.3-18.2-1.2-23.4-8.7-3.1-4.4-4.4-9.9-3.4-15.3.9-5.2 4.1-9.9 8.6-12.7l27.5-17.5c1.7-1.1 3.6-1.9 5.6-2.5 8.9-2.3 18.2 1.2 23.4 8.7 3.2 4.4 4.4 9.9 3.5 15.3-.2.9-.4 1.7-.7 2.6l-.5 1.6-1.4-1c-3.3-2.4-6.9-4.2-10.8-5.4l-1-.3.1-1c.1-1.4-.3-2.9-1.1-4.1-1.6-2.3-4.4-3.3-7.1-2.6-.6.2-1.2.4-1.7.7L32.4 46.1c-1.4.9-2.3 2.2-2.6 3.8s.1 3.3 1 4.6c1.6 2.3 4.4 3.3 7.1 2.6.6-.2 1.2-.4 1.7-.7l10.5-6.7c1.7-1.1 3.6-1.9 5.6-2.5 8.9-2.3 18.2 1.2 23.4 8.7 3.2 4.4 4.4 9.9 3.5 15.3-.9 5.2-4.1 9.9-8.6 12.7l-27.5 17.5c-1.7 1.1-3.6 1.9-5.6 2.5"/>
    </svg>
    <span class="framework-name">Svelte</span>
  </div>

  <div class="mode-selector">
    <button 
      class="mode-btn" 
      class:active={mode === 'upload'}
      on:click={() => switchMode('upload')}
    >
      Upload File
    </button>
    <button 
      class="mode-btn" 
      class:active={mode === 'sample'}
      on:click={() => switchMode('sample')}
    >
      Try Sample Code
    </button>
  </div>

  {#if mode === 'upload'}
    <div 
      class="drop-zone" 
      class:dragging={isDragging}
      role="button"
      tabindex="0"
      on:dragover={handleDragOver}
      on:dragleave={handleDragLeave}
      on:drop={handleDrop}
    >
      <input 
        type="file" 
        id="file-input"
        accept=".py,.js,.ts,.java,.c,.cpp,.cc,.cxx,.rs,.go"
        on:change={handleFileSelect}
      />
      
      {#if selectedFile}
        <div class="file-info">
          <span class="file-icon">📄</span>
          <div class="file-details">
            <div class="file-name">{selectedFile.name}</div>
            <div class="file-meta">
              {formatSize(selectedFile.size)} • {detectedLanguage}
            </div>
          </div>
          <button class="clear-btn" on:click={() => { selectedFile = null; }}>✕</button>
        </div>
      {:else}
        <div class="drop-prompt">
          <span class="upload-icon">📤</span>
          <p class="drop-text">Drag & drop your code file here</p>
          <p class="or-text">or</p>
          <label for="file-input" class="browse-btn">Browse Files</label>
          <p class="supported-text">
            Supported: Python, JavaScript, TypeScript, Java, C, C++, Rust, Go
          </p>
        </div>
      {/if}
    </div>
  {:else}
    <div class="sample-selector">
      <label for="sample-select" class="sample-label">
        Select a sample code to analyze:
      </label>
      <select 
        id="sample-select" 
        class="sample-dropdown"
        bind:value={selectedSampleId}
      >
        <option value="">-- Choose a sample --</option>
        {#each parsedSamples as sample}
          <option value={sample.id}>
            {sample.title} ({sample.language})
          </option>
        {/each}
      </select>

      {#if selectedSampleId}
        {@const sample = parsedSamples.find(s => s.id === selectedSampleId)}
        {#if sample}
          <div class="sample-preview">
            <h4>{sample.title}</h4>
            <p class="sample-description">{sample.description}</p>
            <div class="sample-meta">
              <span class="badge">{sample.language}</span>
              <span class="badge issue">{sample.issue_type}</span>
            </div>
          </div>
        {/if}
      {/if}
    </div>
  {/if}

  {#if error}
    <div class="error-message">
      <span class="error-icon">⚠️</span>
      {error}
    </div>
  {/if}
</div>

<style>
  :host {
    display: block;
    position: relative;
  }

  .uploader-container {
    background: rgba(20, 20, 30, 0.8);
    border: 2px solid rgba(139, 0, 139, 0.3);
    border-radius: 12px;
    padding: 24px;
    position: relative;
    backdrop-filter: blur(10px);
  }

  .microfrontend-badge {
    position: absolute;
    top: 12px;
    right: 12px;
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px 12px;
    border-radius: 6px;
    font-size: 11px;
    font-weight: 600;
    backdrop-filter: blur(10px);
    cursor: help;
    transition: all 0.3s ease;
    z-index: 100;
    background: rgba(255, 62, 0, 0.15);
    border: 1px solid rgba(255, 62, 0, 0.4);
    color: #ff3e00;
  }

  .microfrontend-badge:hover {
    transform: scale(1.1);
    box-shadow: 0 4px 12px rgba(255, 62, 0, 0.3);
  }

  .framework-icon {
    width: 16px;
    height: 16px;
    flex-shrink: 0;
  }

  .mode-selector {
    display: flex;
    gap: 12px;
    margin-bottom: 20px;
  }

  .mode-btn {
    flex: 1;
    padding: 12px 24px;
    background: rgba(139, 0, 139, 0.2);
    border: 2px solid rgba(139, 0, 139, 0.3);
    border-radius: 8px;
    color: #c8a2c8;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.3s ease;
  }

  .mode-btn:hover {
    background: rgba(139, 0, 139, 0.3);
    border-color: rgba(139, 0, 139, 0.5);
  }

  .mode-btn.active {
    background: rgba(139, 0, 139, 0.4);
    border-color: #8b008b;
    color: #fff;
  }

  .drop-zone {
    border: 3px dashed rgba(139, 0, 139, 0.3);
    border-radius: 12px;
    padding: 40px;
    text-align: center;
    transition: all 0.3s ease;
    background: rgba(0, 0, 0, 0.2);
    min-height: 200px;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .drop-zone.dragging {
    border-color: #8b008b;
    background: rgba(139, 0, 139, 0.1);
    transform: scale(1.02);
  }

  #file-input {
    display: none;
  }

  .drop-prompt {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
  }

  .upload-icon {
    font-size: 48px;
    opacity: 0.6;
  }

  .drop-text {
    font-size: 18px;
    color: #c8a2c8;
    margin: 0;
  }

  .or-text {
    font-size: 14px;
    color: #888;
    margin: 0;
  }

  .browse-btn {
    padding: 12px 32px;
    background: linear-gradient(135deg, #8b008b, #4b0082);
    border: none;
    border-radius: 8px;
    color: white;
    font-size: 16px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.3s ease;
  }

  .browse-btn:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 20px rgba(139, 0, 139, 0.4);
  }

  .supported-text {
    font-size: 12px;
    color: #888;
    margin: 8px 0 0 0;
  }

  .file-info {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 20px;
    background: rgba(139, 0, 139, 0.1);
    border-radius: 8px;
    width: 100%;
  }

  .file-icon {
    font-size: 32px;
  }

  .file-details {
    flex: 1;
    text-align: left;
  }

  .file-name {
    font-size: 16px;
    font-weight: 600;
    color: #fff;
    margin-bottom: 4px;
  }

  .file-meta {
    font-size: 14px;
    color: #888;
  }

  .clear-btn {
    padding: 8px 12px;
    background: rgba(255, 0, 0, 0.2);
    border: 1px solid rgba(255, 0, 0, 0.3);
    border-radius: 6px;
    color: #ff6b6b;
    cursor: pointer;
    transition: all 0.3s ease;
  }

  .clear-btn:hover {
    background: rgba(255, 0, 0, 0.3);
  }

  .sample-selector {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .sample-label {
    font-size: 16px;
    color: #c8a2c8;
    font-weight: 600;
  }

  .sample-dropdown {
    padding: 12px 16px;
    background: rgba(0, 0, 0, 0.4);
    border: 2px solid rgba(139, 0, 139, 0.3);
    border-radius: 8px;
    color: #fff;
    font-size: 14px;
    cursor: pointer;
    transition: all 0.3s ease;
  }

  .sample-dropdown:hover {
    border-color: rgba(139, 0, 139, 0.5);
  }

  .sample-dropdown:focus {
    outline: none;
    border-color: #8b008b;
  }

  .sample-preview {
    padding: 20px;
    background: rgba(139, 0, 139, 0.1);
    border: 1px solid rgba(139, 0, 139, 0.3);
    border-radius: 8px;
  }

  .sample-preview h4 {
    margin: 0 0 8px 0;
    color: #fff;
    font-size: 18px;
  }

  .sample-description {
    margin: 0 0 12px 0;
    color: #c8a2c8;
    font-size: 14px;
    line-height: 1.5;
  }

  .sample-meta {
    display: flex;
    gap: 8px;
  }

  .badge {
    padding: 4px 12px;
    background: rgba(139, 0, 139, 0.3);
    border: 1px solid rgba(139, 0, 139, 0.5);
    border-radius: 4px;
    font-size: 12px;
    color: #c8a2c8;
    font-weight: 600;
  }

  .badge.issue {
    background: rgba(255, 140, 0, 0.2);
    border-color: rgba(255, 140, 0, 0.4);
    color: #ffa500;
  }

  .error-message {
    margin-top: 16px;
    padding: 12px 16px;
    background: rgba(255, 0, 0, 0.1);
    border: 1px solid rgba(255, 0, 0, 0.3);
    border-radius: 8px;
    color: #ff6b6b;
    font-size: 14px;
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .error-icon {
    font-size: 18px;
  }
</style>
