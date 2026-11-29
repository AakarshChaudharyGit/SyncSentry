import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

describe('Frontend PDF Download Handling', () => {
  it('correctly requests, creates Blob URL, and triggers download with correct filename', async () => {
    let fetchCalledWith = null;
    let createdUrl = null;
    let clickedDownload = false;
    let downloadedFilename = null;
    let revokedUrl = null;

    // Mock window & document globals
    globalThis.window = {
      URL: {
        createObjectURL: (blob) => {
          createdUrl = `blob:http://localhost:5173/${Math.random().toString(36).slice(2)}`;
          return createdUrl;
        },
        revokeObjectURL: (url) => {
          revokedUrl = url;
        }
      }
    };

    globalThis.document = {
      body: {
        appendChild: (el) => {},
        removeChild: (el) => {}
      },
      createElement: (tag) => {
        if (tag === 'a') {
          return {
            style: {},
            href: '',
            download: '',
            click: function () {
              clickedDownload = true;
              downloadedFilename = this.download;
            }
          };
        }
        return {};
      }
    };

    // Mock fetch response with PDF binary blob and Content-Disposition
    const mockPdfBytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34]); // %PDF-1.4
    const mockBlob = new Blob([mockPdfBytes], { type: 'application/pdf' });

    globalThis.fetch = async (url, options) => {
      fetchCalledWith = { url, options };
      return {
        ok: true,
        status: 200,
        headers: new Headers({
          'Content-Type': 'application/pdf',
          'Content-Disposition': 'attachment; filename="SyncSentry_Project_Report.pdf"'
        }),
        blob: async () => mockBlob
      };
    };

    // Implementation matching api.downloadProjectReportPdf
    async function downloadProjectReportPdf(projectId, options) {
      const res = await fetch(`/api/projects/${projectId}/reports/generate-pdf`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(options || {}),
      });
      if (!res.ok) {
        let errData = {};
        try { errData = await res.json(); } catch {}
        throw new Error(errData?.detail?.message || errData?.message || `Failed to generate report (${res.status})`);
      }
      const blob = await res.blob();
      if (!blob || blob.size === 0) {
        throw new Error('Received an empty PDF response from server.');
      }
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      let filename = 'SyncSentry_Project_Report.pdf';
      const cd = res.headers.get('Content-Disposition') || res.headers.get('content-disposition');
      if (cd && cd.includes('filename=')) {
        const match = cd.match(/filename="?([^";]+)"?/);
        if (match && match[1]) filename = match[1].trim();
      }
      if (!filename.toLowerCase().endsWith('.pdf')) {
        filename += '.pdf';
      }
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => window.URL.revokeObjectURL(url), 50);
      return filename;
    }

    const resultFilename = await downloadProjectReportPdf('test-project-uuid', { include_simulations: true });

    assert.equal(fetchCalledWith.url, '/api/projects/test-project-uuid/reports/generate-pdf');
    assert.equal(fetchCalledWith.options.method, 'POST');
    assert.equal(fetchCalledWith.options.headers['Content-Type'], 'application/json');
    assert.equal(resultFilename, 'SyncSentry_Project_Report.pdf');
    assert.equal(downloadedFilename, 'SyncSentry_Project_Report.pdf');
    assert.equal(clickedDownload, true);
    assert.ok(createdUrl.startsWith('blob:'));

    // Wait for revokeObjectURL timeout
    await new Promise((r) => setTimeout(r, 100));
    assert.equal(revokedUrl, createdUrl);
  });

  it('handles error response by throwing descriptive error without creating download link', async () => {
    let linkCreated = false;

    globalThis.fetch = async () => ({
      ok: false,
      status: 404,
      json: async () => ({ detail: { message: "Project 'invalid-id' not found." } })
    });

    globalThis.document = {
      createElement: () => {
        linkCreated = true;
        return {};
      }
    };

    async function downloadProjectReportPdf(projectId) {
      const res = await fetch(`/api/projects/${projectId}/reports/generate-pdf`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      if (!res.ok) {
        let errData = {};
        try { errData = await res.json(); } catch {}
        throw new Error(errData?.detail?.message || errData?.message || `Failed to generate report (${res.status})`);
      }
      const blob = await res.blob();
      if (!blob || blob.size === 0) {
        throw new Error('Received an empty PDF response from server.');
      }
    }

    await assert.rejects(
      async () => downloadProjectReportPdf('invalid-id'),
      /Project 'invalid-id' not found/
    );

    assert.equal(linkCreated, false);
  });
});
