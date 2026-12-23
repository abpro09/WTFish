// These globals and the local link shim are supplied by bundle.cjs.
declare module 'next/link' {
 const Link: import('react').ComponentType<import('react').ComponentProps<'a'>>
 export default Link
}
declare const process:{env:Record<string,string|undefined>}
