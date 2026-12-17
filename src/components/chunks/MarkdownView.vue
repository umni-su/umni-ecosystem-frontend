<script>
import { renderMarkdown } from '../../js/helpers/markdownHelper.js'

export default {
  name: 'MarkdownView',
  props: {
    source: {
      type: String,
      default: ''
    }
  },
  computed: {
    html() {
      return renderMarkdown(this.source)
    }
  }
}
</script>

<template>
  <div class="markdown-body" v-html="html"/>
</template>

<style scoped>
.markdown-body {
  font-size: 0.92rem;
  line-height: 1.55;
  word-break: break-word;
}

.markdown-body :deep(h1),
.markdown-body :deep(h2),
.markdown-body :deep(h3),
.markdown-body :deep(h4) {
  margin: 1em 0 0.5em;
  font-weight: 600;
  line-height: 1.3;
}

.markdown-body :deep(h1) {
  font-size: 1.45rem;
}

.markdown-body :deep(h2) {
  font-size: 1.2rem;
}

.markdown-body :deep(h3) {
  font-size: 1.05rem;
}

.markdown-body :deep(p) {
  margin: 0.6em 0;
}

.markdown-body :deep(a) {
  color: rgb(var(--v-theme-primary));
}

.markdown-body :deep(ul),
.markdown-body :deep(ol) {
  margin: 0.6em 0;
  padding-left: 1.5em;
}

.markdown-body :deep(li) {
  margin: 0.2em 0;
}

.markdown-body :deep(code) {
  padding: 0.1em 0.35em;
  border-radius: 4px;
  background: rgba(128, 128, 128, 0.15);
  font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
  font-size: 0.88em;
}

.markdown-body :deep(pre) {
  margin: 0.8em 0;
  padding: 0.8em 1em;
  border-radius: 8px;
  overflow-x: auto;
  background: rgba(128, 128, 128, 0.14);
}

.markdown-body :deep(pre code) {
  padding: 0;
  background: transparent;
}

.markdown-body :deep(blockquote) {
  margin: 0.8em 0;
  padding: 0.2em 0.8em;
  border-left: 3px solid rgba(var(--v-theme-primary), 0.5);
  opacity: 0.85;
}

.markdown-body :deep(table) {
  display: block;
  max-width: 100%;
  overflow-x: auto;
  border-collapse: collapse;
  margin: 0.8em 0;
}

.markdown-body :deep(th),
.markdown-body :deep(td) {
  padding: 0.35em 0.6em;
  border: 1px solid rgba(128, 128, 128, 0.3);
  text-align: left;
}

.markdown-body :deep(th) {
  background: rgba(128, 128, 128, 0.12);
}

.markdown-body :deep(hr) {
  margin: 1em 0;
  border: 0;
  border-top: 1px solid rgba(128, 128, 128, 0.3);
}

.markdown-body :deep(img) {
  max-width: 100%;
  height: auto;
  border-radius: 6px;
}
</style>
