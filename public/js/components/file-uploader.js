/**
 * ExpertHub Drag-and-Drop File Uploader (components/file-uploader.js)
 * Validates MIME types & file size client-side, tracks XHR upload progress,
 * and renders previews/remove controls.
 */
(function (global) {
  'use strict';

  class FileUploader {
    constructor(container, options = {}) {
      this.container = typeof container === 'string' ? document.querySelector(container) : container;
      this.endpoint = options.endpoint || '/api/uploads';
      this.accept = options.accept || ['image/png', 'image/jpeg', 'image/webp', 'application/pdf'];
      this.maxSizeBytes = options.maxSizeBytes || 10 * 1024 * 1024; // 10 MB
      this.multiple = Boolean(options.multiple);
      this.onUploaded = typeof options.onUploaded === 'function' ? options.onUploaded : () => {};
      this.onError = typeof options.onError === 'function' ? options.onError : (msg) => global.EHToast && global.EHToast.error(msg);
      this.uploadedFiles = [];
    }

    render() {
      if (!this.container) return;
      const acceptAttr = this.accept.join(',');
      const maxMb = (this.maxSizeBytes / (1024 * 1024)).toFixed(1);

      this.container.innerHTML = `
        <div class="eh-uploader">
          <div class="eh-dropzone" tabindex="0" role="button" aria-label="Upload files"
            style="border:2px dashed var(--eh-border, #94a3b8);border-radius:10px;padding:24px;text-align:center;cursor:pointer;transition:border-color .15s;">
            <div style="font-weight:600;margin-bottom:4px;">Drag & drop files here or click to browse</div>
            <div style="font-size:12.5px;opacity:.75;">Allowed: ${acceptAttr} (Max ${maxMb} MB)</div>
            <input type="file" class="eh-file-input" accept="${acceptAttr}" ${this.multiple ? 'multiple' : ''} style="display:none;" />
          </div>
          <div class="eh-upload-progress" style="display:none;margin-top:10px;">
            <div style="height:6px;background:#e2e8f0;border-radius:999px;overflow:hidden;">
              <div class="eh-upload-bar" style="height:100%;width:0%;background:#2563eb;transition:width .15s;"></div>
            </div>
            <div class="eh-upload-status" style="font-size:12px;margin-top:4px;opacity:.8;">Uploading...</div>
          </div>
          <ul class="eh-upload-list" style="list-style:none;padding:0;margin:10px 0 0;display:flex;flex-direction:column;gap:6px;"></ul>
        </div>
      `;

      const dropzone = this.container.querySelector('.eh-dropzone');
      const input = this.container.querySelector('.eh-file-input');

      dropzone.addEventListener('click', () => input.click());
      dropzone.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          input.click();
        }
      });

      dropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropzone.style.borderColor = '#2563eb';
      });
      dropzone.addEventListener('dragleave', () => {
        dropzone.style.borderColor = '';
      });
      dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.style.borderColor = '';
        if (e.dataTransfer && e.dataTransfer.files) {
          this._handleFiles(e.dataTransfer.files);
        }
      });

      input.addEventListener('change', () => {
        if (input.files) this._handleFiles(input.files);
        input.value = '';
      });
    }

    _handleFiles(fileList) {
      const files = Array.from(fileList);
      for (const file of files) {
        if (this.accept.length > 0 && !this.accept.includes(file.type)) {
          this.onError(`Unsupported file type: ${file.name} (${file.type || 'unknown'})`);
          continue;
        }
        if (file.size > this.maxSizeBytes) {
          this.onError(`File "${file.name}" exceeds maximum allowed size.`);
          continue;
        }
        this._uploadSingle(file);
      }
    }

    _uploadSingle(file) {
      const progressWrap = this.container.querySelector('.eh-upload-progress');
      const bar = this.container.querySelector('.eh-upload-bar');
      const status = this.container.querySelector('.eh-upload-status');
      progressWrap.style.display = 'block';
      bar.style.width = '0%';
      status.textContent = `Uploading ${file.name}...`;

      const formData = new FormData();
      formData.append('file', file);

      const xhr = new XMLHttpRequest();
      xhr.open('POST', this.endpoint, true);
      const token = localStorage.getItem('eh_token') || sessionStorage.getItem('eh_token');
      if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);

      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) {
          const pct = Math.round((e.loaded / e.total) * 100);
          bar.style.width = `${pct}%`;
          status.textContent = `Uploading ${file.name} (${pct}%)...`;
        }
      };

      xhr.onload = () => {
        progressWrap.style.display = 'none';
        if (xhr.status >= 200 && xhr.status < 300) {
          let data = {};
          try {
            data = JSON.parse(xhr.responseText);
          } catch (_) {}
          const record = Object.assign({ name: file.name, size: file.size, type: file.type }, data);
          if (!this.multiple) this.uploadedFiles = [record];
          else this.uploadedFiles.push(record);
          this._renderList();
          this.onUploaded(record, this.uploadedFiles);
        } else {
          this.onError(`Upload failed for "${file.name}" (HTTP ${xhr.status})`);
        }
      };

      xhr.onerror = () => {
        progressWrap.style.display = 'none';
        this.onError(`Network error uploading "${file.name}"`);
      };

      xhr.send(formData);
    }

    _renderList() {
      const list = this.container.querySelector('.eh-upload-list');
      list.innerHTML = this.uploadedFiles
        .map(
          (f, idx) => `
          <li style="display:flex;justify-content:space-between;align-items:center;padding:8px 12px;border:1px solid #e2e8f0;border-radius:8px;font-size:13px;">
            <span>📄 ${f.name} (${Math.round((f.size || 0) / 1024)} KB)</span>
            <button type="button" data-remove-idx="${idx}" style="background:none;border:none;color:#dc2626;cursor:pointer;font-weight:600;">Remove</button>
          </li>`
        )
        .join('');

      list.querySelectorAll('[data-remove-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.uploadedFiles.splice(Number(btn.dataset.removeIdx), 1);
          this._renderList();
        });
      });
    }
  }

  global.EHFileUploader = FileUploader;
})(window);
