import { page } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import MDitor from './MDitor.svelte';
import type { MDitorExtension } from './types.js';

describe('MDitor.svelte', () => {
	it('renders in write mode and switches to preview mode showing rendered HTML', async () => {
		render(MDitor, {
			value: '# Hello MDitor\n\nThis is **bold**.'
		});

		const textarea = page.getByRole('textbox', { name: 'Markdown editor' });
		await expect.element(textarea).toHaveValue('# Hello MDitor\n\nThis is **bold**.');

		const previewTab = page.getByRole('tab', { name: 'Preview' });
		await previewTab.click();

		await expect.element(page.getByRole('heading', { level: 1 })).toHaveTextContent('Hello MDitor');
	});

	it('applies toolbar formatting commands, supports undo/redo, and fires onchange', async () => {
		const onchange = vi.fn();
		render(MDitor, {
			value: '',
			onchange
		});

		const boldBtn = page.getByRole('button', { name: 'Add bold text' });
		await boldBtn.click();

		const textarea = page.getByRole('textbox', { name: 'Markdown editor' });
		await expect.element(textarea).toHaveValue('**bold text**');
		expect(onchange).toHaveBeenCalledWith(
			expect.objectContaining({
				value: '**bold text**',
				html: expect.stringContaining('<strong>bold text</strong>')
			})
		);

		const undoBtn = page.getByRole('button', { name: 'Undo' });
		await undoBtn.click();
		await expect.element(textarea).toHaveValue('');

		const redoBtn = page.getByRole('button', { name: 'Redo' });
		await redoBtn.click();
		await expect.element(textarea).toHaveValue('**bold text**');
	});

	it('preserves scroll position when inserting items or formatting with long content', async () => {
		const longText = Array.from({ length: 50 }, (_, i) => `Line ${i + 1}`).join('\n');
		const { container } = render(MDitor, {
			value: longText
		});

		const textarea = container.querySelector('textarea')!;
		expect(textarea.scrollHeight).toBeGreaterThan(textarea.clientHeight);

		// 1. Cursor at top (scrollTop = 0): should not scroll down to bottom on toolbar click
		textarea.focus();
		textarea.setSelectionRange(0, 0);
		textarea.scrollTop = 0;

		const linkBtn = page.getByRole('button', { name: 'Add a link' });
		await linkBtn.click();

		expect(textarea.scrollTop).toBe(0);

		// 2. Scrolled down (scrollTop = 300): should preserve scroll position
		textarea.scrollTop = 300;
		const codeBtn = page.getByRole('button', { name: 'Insert code', exact: true });
		await codeBtn.click();

		expect(textarea.scrollTop).toBe(300);
	});

	it('toggles fullscreen mode via the toolbar button', async () => {
		const { container } = render(MDitor, { value: 'Test' });
		const root = container.querySelector('.mditor');
		expect(root?.classList.contains('mditor--fullscreen')).toBe(false);

		const fsBtn = page.getByRole('button', { name: 'Go full screen' });
		await fsBtn.click();
		expect(root?.classList.contains('mditor--fullscreen')).toBe(true);

		const exitBtn = page.getByRole('button', { name: 'Exit full screen' });
		await exitBtn.click();
		expect(root?.classList.contains('mditor--fullscreen')).toBe(false);
	});

	it('executes extension transformHtml and afterRender hooks in preview mode', async () => {
		const afterRenderSpy = vi.fn();
		const testExt: MDitorExtension = {
			name: 'test-ext',
			transformHtml: (html) => html.replace('<p>', '<p data-transformed="yes">'),
			afterRender: (el) => {
				afterRenderSpy(el.querySelector('[data-transformed="yes"]')?.textContent);
			},
			sanitizeConfig: {
				addAttrs: ['data-transformed']
			}
		};

		render(MDitor, {
			value: 'Custom extension content',
			mode: 'preview',
			extensions: [testExt]
		});

		await expect.element(page.getByText('Custom extension content')).toBeInTheDocument();
		expect(afterRenderSpy).toHaveBeenCalledWith('Custom extension content');
	});

	it('falls back to inserting Markdown image snippet when imageUpload is not provided', async () => {
		render(MDitor, { value: '' });

		const imageBtn = page.getByRole('button', { name: 'Add an image' });
		await imageBtn.click();

		const textarea = page.getByRole('textbox', { name: 'Markdown editor' });
		await expect.element(textarea).toHaveValue('![alt text](image-url)');
	});

	it('opens file picker on toolbar image click, shows static placeholder, preserves typing, and resolves upload', async () => {
		let resolveUpload!: (result: { url: string; alt?: string }) => void;
		const uploadFn = vi.fn(
			() =>
				new Promise<{ url: string; alt?: string }>((resolve) => {
					resolveUpload = resolve;
				})
		);

		const { container } = render(MDitor, {
			value: 'Intro: ',
			imageUpload: uploadFn
		});

		const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
		expect(fileInput).not.toBeNull();
		const clickSpy = vi.spyOn(fileInput, 'click').mockImplementation(() => {});

		const imageBtn = page.getByRole('button', { name: 'Add an image' });
		await imageBtn.click();
		expect(clickSpy).toHaveBeenCalledOnce();

		// Simulate selecting a file from the picker
		const file = new File(['pixels'], 'architecture.png', { type: 'image/png' });
		const dt = new DataTransfer();
		dt.items.add(file);
		Object.defineProperty(fileInput, 'files', { value: dt.files, configurable: true });
		fileInput.dispatchEvent(new Event('change', { bubbles: true }));

		const textarea = container.querySelector('textarea')!;
		await expect
			.element(page.getByRole('textbox', { name: 'Markdown editor' }))
			.toHaveValue('Intro: ![Uploading architecture.png...]()');

		// User keeps typing after the static placeholder while S3 upload is in flight
		textarea.value = 'Intro: ![Uploading architecture.png...]() done!';
		textarea.setSelectionRange(textarea.value.length, textarea.value.length);
		textarea.dispatchEvent(new Event('input', { bubbles: true }));

		resolveUpload({ url: 'https://s3.example.com/arch.webp', alt: 'System Arch' });

		await expect
			.element(page.getByRole('textbox', { name: 'Markdown editor' }))
			.toHaveValue('Intro: ![System Arch](https://s3.example.com/arch.webp) done!');
		expect(textarea.selectionStart).toBe(
			'Intro: ![System Arch](https://s3.example.com/arch.webp) done!'.length
		);

		// Undo should revert typing first, then image upload, without leaving ![Uploading...]()
		const undoBtn = page.getByRole('button', { name: 'Undo' });
		await undoBtn.click();
		await expect
			.element(page.getByRole('textbox', { name: 'Markdown editor' }))
			.toHaveValue('Intro: ![System Arch](https://s3.example.com/arch.webp)');

		await undoBtn.click();
		await expect
			.element(page.getByRole('textbox', { name: 'Markdown editor' }))
			.toHaveValue('Intro: ');
	});

	it('supports drag-and-drop and clipboard paste uploads, handles errors cleanly, and aborts on unmount', async () => {
		const onError = vi.fn();
		let slowSignal: AbortSignal | undefined;

		const { container, unmount } = render(MDitor, {
			value: '',
			imageUpload: {
				accept: 'image/*',
				onError,
				upload: async (file, { signal }) => {
					if (file.name === 'fail.png') {
						throw new Error('S3 policy expired');
					}
					if (file.name === 'slow.png') {
						slowSignal = signal;
						return await new Promise<string>(() => {});
					}
					return `https://s3.example.com/${file.name}`;
				}
			}
		});

		const textarea = container.querySelector('textarea')!;
		const body = container.querySelector('.mditor__body')!;

		// 1. Dragover highlight + drop mixed valid/invalid files
		const dropDt = new DataTransfer();
		dropDt.items.add(new File(['img'], 'dropped.png', { type: 'image/png' }));
		dropDt.items.add(new File(['doc'], 'notes.pdf', { type: 'application/pdf' }));

		textarea.dispatchEvent(
			new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dropDt })
		);
		await vi.waitFor(() => {
			expect(body.classList.contains('mditor__body--dragover')).toBe(true);
		});

		textarea.dispatchEvent(
			new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dropDt })
		);

		await expect
			.element(page.getByRole('textbox', { name: 'Markdown editor' }))
			.toHaveValue('![dropped](https://s3.example.com/dropped.png)');
		expect(body.classList.contains('mditor__body--dragover')).toBe(false);
		expect(onError).toHaveBeenCalledTimes(1);

		// 2. Paste failed image -> placeholder stripped and onError invoked
		const pasteFailDt = new DataTransfer();
		pasteFailDt.items.add(new File(['bad'], 'fail.png', { type: 'image/png' }));
		textarea.setSelectionRange(textarea.value.length, textarea.value.length);
		textarea.dispatchEvent(
			new ClipboardEvent('paste', {
				bubbles: true,
				cancelable: true,
				clipboardData: pasteFailDt
			})
		);

		await vi.waitFor(() => {
			expect(onError).toHaveBeenCalledTimes(2);
		});
		await expect
			.element(page.getByRole('textbox', { name: 'Markdown editor' }))
			.toHaveValue('![dropped](https://s3.example.com/dropped.png)');

		// 3. In-flight upload aborts cleanly when component unmounts
		const slowDt = new DataTransfer();
		slowDt.items.add(new File(['slow'], 'slow.png', { type: 'image/png' }));
		textarea.dispatchEvent(
			new ClipboardEvent('paste', {
				bubbles: true,
				cancelable: true,
				clipboardData: slowDt
			})
		);

		await vi.waitFor(() => {
			expect(slowSignal).toBeDefined();
		});
		expect(slowSignal?.aborted).toBe(false);
		await unmount();
		expect(slowSignal?.aborted).toBe(true);
	});
});
