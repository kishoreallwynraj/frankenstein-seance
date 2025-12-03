<script setup lang="ts">
import { ref, onMounted, onUnmounted, defineProps, withDefaults } from 'vue';

interface Props {
  theme?: string;
}

const props = withDefaults(defineProps<Props>(), {
  theme: 'spooky'
});

const candles = ref([
  { id: 1, flickering: false },
  { id: 2, flickering: false },
  { id: 3, flickering: false }
]);

let flickerInterval: number | undefined;

const startFlickering = () => {
  flickerInterval = window.setInterval(() => {
    const randomCandle = Math.floor(Math.random() * candles.value.length);
    candles.value[randomCandle].flickering = true;
    
    setTimeout(() => {
      candles.value[randomCandle].flickering = false;
    }, 200);
  }, 2000);
};

onMounted(() => {
  startFlickering();
});

onUnmounted(() => {
  if (flickerInterval) {
    clearInterval(flickerInterval);
  }
});

const handleHistoryClick = (e: Event) => {
  e.preventDefault();
  // Dispatch custom event for React to listen to
  const event = new CustomEvent('open-history', {
    bubbles: true,
    composed: true
  });
  window.dispatchEvent(event);
};
</script>

<template>
  <header class="vue-header" :class="theme">
    <div class="header-content">
      <div class="branding">
        <div class="candles">
          <div 
            v-for="candle in candles" 
            :key="candle.id" 
            class="candle"
            :class="{ flickering: candle.flickering }"
          >
            <div class="flame">🕯️</div>
          </div>
        </div>
        <div class="title-section">
          <h1 class="title">Frankenstein's Séance</h1>
          <p class="subtitle">Where Legendary Programmers Review Your Code</p>
        </div>
      </div>
      
      <nav class="navigation">
        <a href="#history" class="nav-link" @click="handleHistoryClick">📜 History</a>
      </nav>
    </div>
    
    <div class="microfrontend-badge vue" title="This header is built with Vue.js 3 and compiled to a Web Component">
      <span class="framework-icon">V</span>
      <span class="framework-name">Vue.js</span>
    </div>
  </header>
</template>

<style>
.vue-header {
  position: relative;
  background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
  border-bottom: 2px solid #42b883;
  padding: 1.5rem 2rem;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.5);
}

.vue-header.spooky {
  background: linear-gradient(135deg, #0f0f1e 0%, #1a1a2e 100%);
  border-bottom: 2px solid #42b883;
}

.header-content {
  max-width: 1200px;
  margin: 0 auto;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 1rem;
}

.branding {
  display: flex;
  align-items: center;
  gap: 1rem;
  flex: 1;
}

.title-section {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.candles {
  display: flex;
  gap: 0.5rem;
}

.candle {
  font-size: 1.5rem;
  transition: all 0.2s ease;
}

.candle .flame {
  animation: gentle-flicker 3s ease-in-out infinite;
}

.candle.flickering .flame {
  animation: intense-flicker 0.2s ease-in-out;
  opacity: 0.5;
}

@keyframes gentle-flicker {
  0%, 100% {
    transform: scale(1) translateY(0);
    opacity: 1;
  }
  50% {
    transform: scale(0.95) translateY(-2px);
    opacity: 0.9;
  }
}

@keyframes intense-flicker {
  0%, 100% {
    transform: scale(1);
    opacity: 1;
  }
  50% {
    transform: scale(0.7);
    opacity: 0.3;
  }
}

.title {
  font-size: 1.8rem;
  font-weight: 700;
  color: #42b883;
  margin: 0;
  text-shadow: 0 0 10px rgba(66, 184, 131, 0.5);
  font-family: 'Georgia', serif;
  letter-spacing: 1px;
}

.subtitle {
  font-size: 0.9rem;
  color: #a0a0a0;
  margin: 0;
  font-style: italic;
}

.navigation {
  display: flex;
  gap: 1.5rem;
  align-items: center;
}

.nav-link {
  color: #42b883;
  text-decoration: none;
  font-size: 1rem;
  font-weight: 500;
  padding: 0.5rem 1rem;
  border-radius: 4px;
  transition: all 0.3s ease;
  border: 1px solid transparent;
}

.nav-link:hover {
  background: rgba(66, 184, 131, 0.1);
  border-color: #42b883;
  box-shadow: 0 0 10px rgba(66, 184, 131, 0.3);
}

.microfrontend-badge {
  position: absolute;
  top: 12px;
  right: 12px;
  background: rgba(66, 184, 131, 0.15);
  border: 1px solid rgba(66, 184, 131, 0.4);
  color: #42b883;
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 6px;
  backdrop-filter: blur(10px);
  cursor: help;
  transition: all 0.3s ease;
  z-index: 100;
}

.microfrontend-badge:hover {
  transform: scale(1.1);
  box-shadow: 0 4px 12px rgba(66, 184, 131, 0.4);
}

.framework-icon {
  font-size: 16px;
  font-weight: 900;
  font-family: 'Arial Black', sans-serif;
  color: #42b883;
  text-shadow: 0 0 8px rgba(66, 184, 131, 0.6);
  letter-spacing: -1px;
}

.framework-name {
  font-weight: 600;
}

/* Responsive design */
@media (max-width: 768px) {
  .vue-header {
    padding: 1rem;
  }
  
  .header-content {
    flex-direction: column;
    align-items: flex-start;
  }
  
  .branding {
    flex-direction: column;
    align-items: flex-start;
    gap: 0.5rem;
  }
  
  .title {
    font-size: 1.5rem;
  }
  
  .navigation {
    width: 100%;
    justify-content: space-around;
  }
  
  .microfrontend-badge {
    top: 8px;
    right: 8px;
    font-size: 10px;
    padding: 4px 8px;
  }
}
</style>
