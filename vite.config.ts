import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

const libraries = ['react', 'react-dom', 'scheduler', '@fontsource-variable/nunito', '@fontsource/jersey-10']

export default defineConfig({
  base: './',
  plugins: [
    react(),
    viteSingleFile(),
    {
      name: 'notices',
      apply: 'build',
      transformIndexHtml(html) {
        const notices = libraries.map(name =>
          name + '\n' + readFileSync(`node_modules/${name}/LICENSE`, 'utf8')
        ).join('\n')
        return html.replace('</body>', `<template id="licences">${notices.replaceAll('&', '&amp;').replaceAll('<', '&lt;')}</template></body>`)
      },
    },
  ],
})
