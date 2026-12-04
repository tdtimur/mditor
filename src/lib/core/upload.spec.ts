import { describe, expect, it, vi } from 'vitest';
import {
	createUploadPlaceholder,
	defaultAltFromFilename,
	formatUploadedImageMarkdown,
	insertPlaceholders,
	matchesAccept,
	normalizeImageUpload,
	replacePlaceholder
} from './upload.js';

describe('core/upload', () => {
	it('normalizes function and config object ImageUploadOption inputs', () => {
		expect(normalizeImageUpload(undefined)).toBeNull();

		const fn = vi.fn(async () => 'https://cdn.example.com/a.webp');
		expect(normalizeImageUpload(fn)).toEqual({
			upload: fn,
			accept: 'image/*',
			multiple: true
		});

		const onError = vi.fn();
		expect(
			normalizeImageUpload({
				upload: fn,
				accept: 'image/png, .webp',
				multiple: false,
				onError
			})
		).toEqual({
			upload: fn,
			accept: 'image/png, .webp',
			multiple: false,
			onError
		});
	});

	it('matches files against wildcard MIME, explicit MIME, and file extension accept rules', () => {
		const png = new File(['x'], 'diagram.png', { type: 'image/png' });
		const webp = new File(['x'], 'photo.webp', { type: 'image/webp' });
		const pdf = new File(['x'], 'manual.pdf', { type: 'application/pdf' });
		const untypedJpg = new File(['x'], 'camera.JPG', { type: '' });

		expect(matchesAccept(png, 'image/*')).toBe(true);
		expect(matchesAccept(webp, 'image/*')).toBe(true);
		expect(matchesAccept(pdf, 'image/*')).toBe(false);
		expect(matchesAccept(untypedJpg, 'image/*')).toBe(true);

		expect(matchesAccept(png, 'image/webp, .png')).toBe(true);
		expect(matchesAccept(webp, 'image/webp, .png')).toBe(true);
		expect(matchesAccept(pdf, 'image/webp, .png')).toBe(false);
	});

	it('derives clean default alt text and formats uploaded image Markdown', () => {
		expect(defaultAltFromFilename('my-diagram.v2.png')).toBe('my-diagram.v2');
		expect(defaultAltFromFilename('.png')).toBe('image');

		const file = new File(['x'], 'hero-banner.jpg', { type: 'image/jpeg' });
		expect(formatUploadedImageMarkdown(file, 'https://s3.example.com/hero.webp')).toBe(
			'![hero-banner](https://s3.example.com/hero.webp)'
		);

		expect(
			formatUploadedImageMarkdown(file, {
				url: 'https://s3.example.com/my image (1).webp',
				alt: 'Banner [1]',
				title: 'Hero "Banner"'
			})
		).toBe('![Banner \\[1\\]](<https://s3.example.com/my image (1).webp> "Hero \\"Banner\\"")');

		expect(() => formatUploadedImageMarkdown(file, '   ')).toThrow(/empty URL/i);
	});

	it('generates collision-free static placeholders for duplicate filenames', () => {
		const reserved = new Set<string>();
		const p1 = createUploadPlaceholder('image.png', 'Intro text', reserved);
		reserved.add(p1);
		const p2 = createUploadPlaceholder('image.png', 'Intro text', reserved);
		reserved.add(p2);
		const p3 = createUploadPlaceholder(
			'image.png',
			'Intro ![Uploading image.png (3)...]()',
			reserved
		);

		expect(p1).toBe('![Uploading image.png...]()');
		expect(p2).toBe('![Uploading image.png (2)...]()');
		expect(p3).toBe('![Uploading image.png (4)...]()');
	});

	it('inserts placeholders and replaces them while preserving cursor position', () => {
		const initial = { value: 'Hello world', selectionStart: 6, selectionEnd: 6 };
		const inserted = insertPlaceholders(initial, ['![Uploading pic.png...]()']);
		expect(inserted).toEqual({
			value: 'Hello ![Uploading pic.png...]()world',
			selectionStart: 31,
			selectionEnd: 31
		});

		// Simulate user typing ' nice ' right after the placeholder while uploading
		const whileTyping = {
			value: 'Hello ![Uploading pic.png...]() nice world',
			selectionStart: 37,
			selectionEnd: 37
		};
		const resolved = replacePlaceholder(
			whileTyping,
			'![Uploading pic.png...]()',
			'![pic](https://cdn.example.com/pic.webp)'
		);
		expect(resolved).toEqual({
			value: 'Hello ![pic](https://cdn.example.com/pic.webp) nice world',
			selectionStart: 52,
			selectionEnd: 52
		});

		// Cursor placed before placeholder should remain untouched
		const cursorBefore = replacePlaceholder(
			{
				value: '# Heading\n![Uploading pic.png...]()',
				selectionStart: 9,
				selectionEnd: 9
			},
			'![Uploading pic.png...]()',
			'![pic](https://cdn.example.com/pic.webp)'
		);
		expect(cursorBefore?.selectionStart).toBe(9);

		// Returns null if user manually deleted placeholder
		expect(
			replacePlaceholder(
				{ value: 'User cleared it', selectionStart: 4, selectionEnd: 4 },
				'![Uploading pic.png...]()',
				'![pic](url)'
			)
		).toBeNull();
	});
});
