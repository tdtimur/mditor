import type {
	ImageUploadConfig,
	ImageUploadHandler,
	ImageUploadOption,
	ImageUploadResult
} from '../types.js';
import type { EditorState } from './commands.js';

export interface NormalizedImageUpload {
	upload: ImageUploadHandler;
	accept: string;
	multiple: boolean;
	onError?: (error: unknown, file?: File) => void;
}

const COMMON_IMAGE_EXTENSIONS = new Set([
	'.png',
	'.jpg',
	'.jpeg',
	'.gif',
	'.webp',
	'.avif',
	'.svg',
	'.bmp',
	'.ico',
	'.tif',
	'.tiff',
	'.heic',
	'.heif'
]);

/**
 * Normalizes an `ImageUploadOption` (function or config object) into a complete config with defaults.
 */
export function normalizeImageUpload(option?: ImageUploadOption): NormalizedImageUpload | null {
	if (!option) {
		return null;
	}
	if (typeof option === 'function') {
		return {
			upload: option,
			accept: 'image/*',
			multiple: true
		};
	}
	const config: ImageUploadConfig = option;
	return {
		upload: config.upload,
		accept: config.accept?.trim() || 'image/*',
		multiple: config.multiple ?? true,
		onError: config.onError
	};
}

/**
 * Checks whether a `File` satisfies an HTML `accept` attribute string (e.g. `'image/*'`, `'image/png, .webp'`).
 */
export function matchesAccept(file: File, accept = 'image/*'): boolean {
	const spec = accept.trim() || 'image/*';
	const tokens = spec
		.split(',')
		.map((token) => token.trim().toLowerCase())
		.filter(Boolean);

	if (tokens.length === 0) {
		return true;
	}

	const mime = (file.type || '').toLowerCase();
	const name = (file.name || '').toLowerCase();
	const dotIdx = name.lastIndexOf('.');
	const ext = dotIdx >= 0 ? name.slice(dotIdx) : '';

	return tokens.some((token) => {
		if (token === '*' || token === '*/*') {
			return true;
		}
		if (token.startsWith('.')) {
			return ext === token || name.endsWith(token);
		}
		if (token.endsWith('/*')) {
			const prefix = token.slice(0, -1); // e.g. 'image/'
			if (mime) {
				return mime.startsWith(prefix);
			}
			if (token === 'image/*' && ext) {
				return COMMON_IMAGE_EXTENSIONS.has(ext);
			}
			return false;
		}
		return mime === token;
	});
}

/**
 * Derives a default Markdown `alt` label from a file's name (stripping path and extension).
 */
export function defaultAltFromFilename(filename: string): string {
	const base = filename.split(/[/\\]/).pop() ?? '';
	const dotIdx = base.lastIndexOf('.');
	const stem = dotIdx >= 0 ? base.slice(0, dotIdx) : base;
	const cleaned = stem.replace(/[\r\n]+/g, ' ').trim();
	return cleaned || 'image';
}

function escapeMarkdownAlt(alt: string): string {
	return alt.replace(/[\r\n]+/g, ' ').replace(/([[\]])/g, '\\$1');
}

/**
 * Formats an `ImageUploadResult` (or plain URL string) as Markdown image syntax.
 */
export function formatUploadedImageMarkdown(
	file: File,
	result: string | ImageUploadResult
): string {
	const resolved: ImageUploadResult = typeof result === 'string' ? { url: result } : result;
	const rawUrl = resolved.url?.trim() ?? '';
	if (!rawUrl) {
		throw new Error('Image upload handler returned an empty URL.');
	}

	const alt = escapeMarkdownAlt(resolved.alt ?? defaultAltFromFilename(file.name));
	const needsAngleBrackets = /[\s()]/.test(rawUrl);
	const formattedUrl = needsAngleBrackets ? `<${rawUrl}>` : rawUrl;

	if (resolved.title !== undefined && resolved.title !== '') {
		const escapedTitle = resolved.title.replace(/[\r\n]+/g, ' ').replace(/"/g, '\\"');
		return `![${alt}](${formattedUrl} "${escapedTitle}")`;
	}

	return `![${alt}](${formattedUrl})`;
}

/**
 * Generates a static, human-readable Markdown placeholder guaranteed not to collide
 * with existing editor text or other concurrently active upload placeholders.
 */
export function createUploadPlaceholder(
	filename: string,
	existingText: string,
	reservedPlaceholders?: ReadonlySet<string>
): string {
	const safeName = filename.replace(/[\r\n[\]]+/g, '').trim() || 'image';
	let candidate = `![Uploading ${safeName}...]()`;
	let counter = 2;

	while (existingText.includes(candidate) || reservedPlaceholders?.has(candidate)) {
		candidate = `![Uploading ${safeName} (${counter})...]()`;
		counter++;
	}

	return candidate;
}

/**
 * Inserts one or more upload placeholders at the current editor selection.
 */
export function insertPlaceholders(state: EditorState, placeholders: string[]): EditorState {
	if (placeholders.length === 0) {
		return state;
	}
	const { value, selectionStart, selectionEnd } = state;
	const block = placeholders.join('\n');
	const nextValue = value.slice(0, selectionStart) + block + value.slice(selectionEnd);
	const cursor = selectionStart + block.length;
	return {
		value: nextValue,
		selectionStart: cursor,
		selectionEnd: cursor
	};
}

function adjustOffsetForReplacement(
	offset: number,
	targetStart: number,
	targetEnd: number,
	replacementLength: number
): number {
	if (offset <= targetStart) {
		return offset;
	}
	if (offset >= targetEnd) {
		return offset + (replacementLength - (targetEnd - targetStart));
	}
	return targetStart + replacementLength;
}

/**
 * Replaces the first occurrence of `placeholder` in `state.value` with `replacement`,
 * shifting `selectionStart` and `selectionEnd` so concurrent user typing is undisturbed.
 * Returns `null` if `placeholder` is no longer present in `state.value`.
 */
export function replacePlaceholder(
	state: EditorState,
	placeholder: string,
	replacement: string
): EditorState | null {
	if (!placeholder) {
		return null;
	}
	const idx = state.value.indexOf(placeholder);
	if (idx === -1) {
		return null;
	}

	const end = idx + placeholder.length;
	const nextValue = state.value.slice(0, idx) + replacement + state.value.slice(end);
	return {
		value: nextValue,
		selectionStart: adjustOffsetForReplacement(state.selectionStart, idx, end, replacement.length),
		selectionEnd: adjustOffsetForReplacement(state.selectionEnd, idx, end, replacement.length)
	};
}
