// esbuild's `scoped` plugin (scripts/scoped.mjs): a page script from assets/player/
// wrapped in a function whose arguments replace the globals it reads; the
// first is the object it hangs its tables on.
declare module '*?scoped' {
	const load: (globalThis: Record<string, unknown>, ...rest: unknown[]) => unknown;
	export default load;
}

/** A file's text (scripts/scoped.mjs `rawEsbuildPlugin`; Vite natively). */
declare module '*?raw' {
	const text: string;
	export default text;
}
