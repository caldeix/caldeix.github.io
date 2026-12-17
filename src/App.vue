<script setup lang="ts">
import { ref } from 'vue'
import AboutSection from './components/AboutSection.vue'
import ChatWidget from './components/ChatWidget.vue'
import EducationSection from './components/EducationSection.vue'
import ExperienceSection from './components/ExperienceSection.vue'
import HobbiesSection from './components/HobbiesSection.vue'
import ProjectsSection from './components/ProjectsSection.vue'
import SectionDivider from './components/SectionDivider.vue'
import SkillsSection from './components/SkillsSection.vue'
import TheHeader from './components/TheHeader.vue'

// Con el chat abierto, la página de detrás no recibe el foco ni la leen los lectores de pantalla
const chatOpen = ref(false)

// El HTML que se escribe al compilar va sin el chat: sin JavaScript no funciona
const prerendering = import.meta.env.SSR
</script>

<template>
  <TheHeader :inert="chatOpen" />
  <!-- Hueco abajo para que la barra fija del chat no tape el final de la página -->
  <main class="pb-28" :inert="chatOpen">
    <AboutSection />
    <SectionDivider />
    <SkillsSection />
    <SectionDivider />
    <ExperienceSection />
    <SectionDivider />
    <EducationSection />
    <SectionDivider />
    <HobbiesSection />
    <SectionDivider />
    <ProjectsSection />
  </main>
  <ChatWidget v-if="!prerendering" v-model:open="chatOpen" />
</template>
