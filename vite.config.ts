import { defineConfig } from 'vite'
import { productName, productSlogan } from './brand'

export default defineConfig({
  plugins: [{
    name: 'page-brand',
    transformIndexHtml: html => html
      .replaceAll('__PRODUCT_NAME__', productName)
      .replaceAll('__PRODUCT_SLOGAN__', productSlogan)
  }]
})
