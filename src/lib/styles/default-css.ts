export const MDITOR_DEFAULT_CSS = `
:root {
	--mditor-bg: #ffffff;
	--mditor-surface: #f8f9fa;
	--mditor-border: #dcdcde;
	--mditor-border-focus: #1f75cb;
	--mditor-text: #1f1e24;
	--mditor-text-muted: #626168;
	--mditor-accent: #1f75cb;
	--mditor-btn-hover-bg: #ececef;
	--mditor-btn-active-bg: #dcdcde;
	--mditor-code-bg: #f0f0f2;
	--mditor-blockquote-border: #dcdcde;
	--mditor-radius: 6px;
	--mditor-font-sans: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu,
		Cantarell, sans-serif;
	--mditor-font-mono: ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono',
		monospace;
	--mditor-min-height: 200px;
	--mditor-padding: 12px 16px;
}

@media (prefers-color-scheme: dark) {
	:root:not([data-mditor-theme='light']) {
		--mditor-bg: #18171d;
		--mditor-surface: #222129;
		--mditor-border: #3a3842;
		--mditor-border-focus: #428fdc;
		--mditor-text: #ececef;
		--mditor-text-muted: #9997a3;
		--mditor-accent: #428fdc;
		--mditor-btn-hover-bg: #2e2c36;
		--mditor-btn-active-bg: #3a3842;
		--mditor-code-bg: #282730;
		--mditor-blockquote-border: #4c4957;
	}
}

[data-mditor-theme='light'],
.mditor[data-mditor-theme='light'] {
	--mditor-bg: #ffffff;
	--mditor-surface: #f8f9fa;
	--mditor-border: #dcdcde;
	--mditor-border-focus: #1f75cb;
	--mditor-text: #1f1e24;
	--mditor-text-muted: #626168;
	--mditor-accent: #1f75cb;
	--mditor-btn-hover-bg: #ececef;
	--mditor-btn-active-bg: #dcdcde;
	--mditor-code-bg: #f0f0f2;
	--mditor-blockquote-border: #dcdcde;
}

[data-mditor-theme='dark'],
.mditor[data-mditor-theme='dark'] {
	--mditor-bg: #18171d;
	--mditor-surface: #222129;
	--mditor-border: #3a3842;
	--mditor-border-focus: #428fdc;
	--mditor-text: #ececef;
	--mditor-text-muted: #9997a3;
	--mditor-accent: #428fdc;
	--mditor-btn-hover-bg: #2e2c36;
	--mditor-btn-active-bg: #3a3842;
	--mditor-code-bg: #282730;
	--mditor-blockquote-border: #4c4957;
}

.mditor {
	box-sizing: border-box;
	display: flex;
	flex-direction: column;
	width: 100%;
	background-color: var(--mditor-bg);
	color: var(--mditor-text);
	border: 1px solid var(--mditor-border);
	border-radius: var(--mditor-radius);
	font-family: var(--mditor-font-sans);
	font-size: 14px;
	line-height: 1.5;
	overflow: hidden;
	transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.mditor *,
.mditor *::before,
.mditor *::after {
	box-sizing: border-box;
}

.mditor:focus-within {
	border-color: var(--mditor-border-focus);
	box-shadow: 0 0 0 2px color-mix(in srgb, var(--mditor-border-focus) 20%, transparent);
}

.mditor.mditor--fullscreen {
	position: fixed;
	inset: 0;
	z-index: 9999;
	width: 100vw;
	height: 100vh;
	border-radius: 0;
	border: none;
}

.mditor__header {
	display: flex;
	align-items: center;
	justify-content: space-between;
	flex-wrap: wrap;
	gap: 8px;
	padding: 0 10px;
	background-color: var(--mditor-surface);
	border-bottom: 1px solid var(--mditor-border);
	min-height: 42px;
}

.mditor__tabs {
	display: flex;
	align-items: stretch;
	gap: 4px;
	align-self: stretch;
}

.mditor__tab {
	appearance: none;
	background: transparent;
	border: none;
	border-bottom: 2px solid transparent;
	color: var(--mditor-text-muted);
	font-family: inherit;
	font-size: 14px;
	font-weight: 500;
	padding: 10px 12px 8px;
	cursor: pointer;
	transition: color 0.15s ease, border-color 0.15s ease;
}

.mditor__tab:hover:not(:disabled) {
	color: var(--mditor-text);
}

.mditor__tab--active {
	color: var(--mditor-text);
	border-bottom-color: var(--mditor-accent);
	font-weight: 600;
}

.mditor__toolbar {
	display: flex;
	align-items: center;
	flex-wrap: wrap;
	gap: 2px;
	padding: 4px 0;
}

.mditor__divider {
	width: 1px;
	height: 18px;
	background-color: var(--mditor-border);
	margin: 0 4px;
}

.mditor__btn {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	width: 28px;
	height: 28px;
	padding: 0;
	border: none;
	border-radius: 4px;
	background: transparent;
	color: var(--mditor-text-muted);
	cursor: pointer;
	transition: background-color 0.12s ease, color 0.12s ease;
}

.mditor__btn:hover:not(:disabled) {
	background-color: var(--mditor-btn-hover-bg);
	color: var(--mditor-text);
}

.mditor__btn:active:not(:disabled),
.mditor__btn--active {
	background-color: var(--mditor-btn-active-bg);
	color: var(--mditor-text);
}

.mditor__btn:disabled {
	opacity: 0.4;
	cursor: not-allowed;
}

.mditor__btn svg {
	width: 16px;
	height: 16px;
	fill: none;
	stroke: currentColor;
	stroke-width: 1.75;
	stroke-linecap: round;
	stroke-linejoin: round;
}

.mditor__file-input {
	display: none;
}

.mditor__body {
	display: flex;
	flex-direction: column;
	flex: 1;
	min-height: var(--mditor-min-height);
	background-color: var(--mditor-bg);
	transition: background-color 0.12s ease;
}

.mditor__body--dragover {
	background-color: color-mix(in srgb, var(--mditor-accent) 6%, var(--mditor-bg));
	outline: 2px dashed var(--mditor-accent);
	outline-offset: -4px;
}

.mditor__textarea {
	display: block;
	width: 100%;
	height: var(--mditor-min-height);
	min-height: var(--mditor-min-height);
	padding: var(--mditor-padding);
	border: none;
	outline: none;
	resize: vertical;
	background-color: transparent;
	color: var(--mditor-text);
	font-family: var(--mditor-font-mono);
	font-size: 14px;
	line-height: 1.6;
}

.mditor--fullscreen .mditor__textarea {
	flex: 1;
	height: auto;
	resize: none;
}

.mditor__textarea::placeholder {
	color: var(--mditor-text-muted);
}

.mditor__preview {
	flex: 1;
	min-height: var(--mditor-min-height);
	padding: var(--mditor-padding);
	color: var(--mditor-text);
	font-family: var(--mditor-font-sans);
	overflow-wrap: break-word;
	overflow-y: auto;
}

.mditor__preview-empty {
	color: var(--mditor-text-muted);
	font-style: italic;
	margin: 0;
}

.mditor__preview > :first-child {
	margin-top: 0;
}

.mditor__preview > :last-child {
	margin-bottom: 0;
}

.mditor__preview h1,
.mditor__preview h2,
.mditor__preview h3,
.mditor__preview h4,
.mditor__preview h5,
.mditor__preview h6 {
	margin-top: 1.25em;
	margin-bottom: 0.5em;
	font-weight: 600;
	line-height: 1.25;
}

.mditor__preview h1,
.mditor__preview h2 {
	padding-bottom: 0.3em;
	border-bottom: 1px solid var(--mditor-border);
}

.mditor__preview p,
.mditor__preview ul,
.mditor__preview ol,
.mditor__preview blockquote,
.mditor__preview table,
.mditor__preview pre {
	margin-top: 0;
	margin-bottom: 1em;
}

.mditor__preview a {
	color: var(--mditor-accent);
	text-decoration: underline;
}

.mditor__preview code {
	font-family: var(--mditor-font-mono);
	font-size: 0.875em;
	background-color: var(--mditor-code-bg);
	padding: 0.15em 0.35em;
	border-radius: 4px;
}

.mditor__preview pre {
	background-color: var(--mditor-code-bg);
	padding: 12px;
	border-radius: var(--mditor-radius);
	overflow-x: auto;
}

.mditor__preview pre code {
	background: none;
	padding: 0;
}

.mditor__preview blockquote {
	margin-left: 0;
	padding: 0 1em;
	color: var(--mditor-text-muted);
	border-left: 4px solid var(--mditor-blockquote-border);
}

.mditor__preview hr {
	border: none;
	border-top: 1px solid var(--mditor-border);
	margin: 1.5em 0;
}

.mditor__preview table {
	border-collapse: collapse;
	width: 100%;
}

.mditor__preview th,
.mditor__preview td {
	border: 1px solid var(--mditor-border);
	padding: 6px 12px;
	text-align: left;
}

.mditor__preview th {
	background-color: var(--mditor-surface);
	font-weight: 600;
}

.mditor__preview img {
	max-width: 100%;
	height: auto;
}

@media (max-width: 640px) {
	.mditor__header {
		padding: 4px 8px;
	}

	.mditor__toolbar {
		width: 100%;
		border-top: 1px solid var(--mditor-border);
		padding-top: 6px;
	}
}
`;
