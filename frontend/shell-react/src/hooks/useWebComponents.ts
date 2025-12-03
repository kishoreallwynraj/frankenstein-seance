import { useEffect, useState } from 'react';

interface WebComponentStatus {
  loaded: boolean;
  error: string | null;
}

interface WebComponentsState {
  'vue-header': WebComponentStatus;
  'svelte-uploader': WebComponentStatus;
  'angular-personas': WebComponentStatus;
  'solid-results': WebComponentStatus;
}

const COMPONENT_SCRIPTS = {
  'vue-header': '/microfrontends/vue-header.js',
  'svelte-uploader': '/microfrontends/svelte-uploader.js',
  'angular-personas': '/microfrontends/angular-personas.js',
  'solid-results': '/microfrontends/solid-results.js',
};

export function useWebComponents() {
  const [componentsState, setComponentsState] = useState<WebComponentsState>({
    'vue-header': { loaded: false, error: null },
    'svelte-uploader': { loaded: false, error: null },
    'angular-personas': { loaded: false, error: null },
    'solid-results': { loaded: false, error: null },
  });

  useEffect(() => {
    const loadComponent = async (
      name: keyof typeof COMPONENT_SCRIPTS,
      src: string
    ): Promise<void> => {
      return new Promise((resolve, reject) => {
        // Check if already defined
        if (customElements.get(name)) {
          setComponentsState((prev) => ({
            ...prev,
            [name]: { loaded: true, error: null },
          }));
          resolve();
          return;
        }

        // Check if script already exists
        const existingScript = document.querySelector(`script[data-component="${name}"]`);
        if (existingScript) {
          // Wait for custom element to be defined
          customElements.whenDefined(name).then(() => {
            setComponentsState((prev) => ({
              ...prev,
              [name]: { loaded: true, error: null },
            }));
            resolve();
          });
          return;
        }

        // Create and load script
        const script = document.createElement('script');
        script.src = src;
        script.type = 'module';
        script.setAttribute('data-component', name);

        script.onload = () => {
          // Wait for custom element to be defined
          customElements.whenDefined(name).then(() => {
            setComponentsState((prev) => ({
              ...prev,
              [name]: { loaded: true, error: null },
            }));
            resolve();
          }).catch((error) => {
            const errorMsg = `Failed to define ${name}: ${error.message}`;
            console.error(errorMsg);
            setComponentsState((prev) => ({
              ...prev,
              [name]: { loaded: false, error: errorMsg },
            }));
            reject(new Error(errorMsg));
          });
        };

        script.onerror = () => {
          const errorMsg = `Failed to load script for ${name}`;
          console.error(errorMsg);
          setComponentsState((prev) => ({
            ...prev,
            [name]: { loaded: false, error: errorMsg },
          }));
          reject(new Error(errorMsg));
        };

        document.head.appendChild(script);
      });
    };

    // Load all components sequentially for better visual effect
    const loadAllComponents = async () => {
      const components = Object.entries(COMPONENT_SCRIPTS) as [
        keyof typeof COMPONENT_SCRIPTS,
        string
      ][];

      for (const [name, src] of components) {
        try {
          await loadComponent(name, src);
          // Small delay between loads for sequential appearance
          await new Promise((resolve) => setTimeout(resolve, 100));
        } catch (error) {
          console.error(`Error loading ${name}:`, error);
        }
      }
    };

    loadAllComponents();

    // Cleanup function
    return () => {
      // Note: We don't remove scripts on unmount as they define global custom elements
      // This is intentional - custom elements should persist
    };
  }, []);

  const allLoaded = Object.values(componentsState).every((state) => state.loaded);
  const hasErrors = Object.values(componentsState).some((state) => state.error !== null);
  const errors = Object.entries(componentsState)
    .filter(([, state]) => state.error !== null)
    .map(([name, state]) => ({ component: name, error: state.error }));

  return {
    componentsState,
    allLoaded,
    hasErrors,
    errors,
  };
}
