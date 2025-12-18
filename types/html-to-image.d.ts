declare module "html-to-image" {
  export function toPng(node: HTMLElement, options?: {
    cacheBust?: boolean
    backgroundColor?: string
    pixelRatio?: number
    quality?: number
    style?: {
      transform?: string
      transformOrigin?: string
    }
    fontEmbedCSS?: string
  }): Promise<string>
}
