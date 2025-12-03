import { defineCustomElement } from 'vue';
import HeaderComponent from './Header.ce.vue';

// Define the custom element
const VueHeader = defineCustomElement(HeaderComponent);

// Register the custom element
if (!customElements.get('vue-header')) {
  customElements.define('vue-header', VueHeader);
  console.log('vue-header custom element registered');
}

// Export for use in other applications
export { VueHeader };
