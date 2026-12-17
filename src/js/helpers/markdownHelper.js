import { marked } from 'marked'
import DOMPurify from 'dompurify'

marked.setOptions({
  gfm: true,
  breaks: false
})

export function renderMarkdown(source) {
  if (!source) {
    return ''
  }
  const html = marked.parse(String(source))
  return DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true }
  })
}
