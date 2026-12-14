<script setup lang="ts">
import AboutSection from './components/AboutSection.vue'
import ChatWidget from './components/ChatWidget.vue'
import EducationSection from './components/EducationSection.vue'
import ExperienceSection from './components/ExperienceSection.vue'
import HobbiesSection from './components/HobbiesSection.vue'
import ProjectsSection from './components/ProjectsSection.vue'
import SectionDivider from './components/SectionDivider.vue'
import SkillsSection from './components/SkillsSection.vue'
import TheHeader from './components/TheHeader.vue'
</script>

<template>
  <TheHeader />
  <!-- Hueco abajo para que la barra fija del chat no tape el final de la página -->
  <main class="pb-28">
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
  <ChatWidget />
</template>
