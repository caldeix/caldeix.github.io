<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { gradientText, iconButton } from '@/ds'
import { linkify } from '@/linkify'
import IconClose from './icons/IconClose.vue'
import IconSend from './icons/IconSend.vue'

// Chat fijo abajo: una barra tipo «pregúntame lo que quieras» que al usarla abre la
// conversación hacia arriba. Las preguntas van al Cloudflare Worker de chat-worker/
// (Gemini, con Workers AI de respaldo); su URL está en .env → VITE_CHAT_URL.

type Message = {
  id: number
  role: 'user' | 'assistant'
  text: string
  /** Aviso de la propia web (error, límite…): se muestra pero no se envía a la IA */
  local?: boolean
  /** No ha habido respuesta: se ofrece volver a intentarlo con la misma pregunta */
  retry?: boolean
}

type Counter = { used: number; limit: number }
/** Preguntas de hoy de este visitante y de todo el chat (las cuenta el Worker) */
type Usage = { user: Counter; global: Counter; resetsAt: string }

type ChatResponse = {
  reply?: string
  error?: 'rate_limit' | 'user_limit' | 'global_limit' | string
  usage?: Usage
}

const CHAT_URL = import.meta.env.VITE_CHAT_URL
const TIMEOUT_MS = 25_000
/** Máximo de caracteres por pregunta, el mismo que aplica el Worker (MAX_LENGTH) */
const MAX_LENGTH = 1000

const { t, tm, rt } = useI18n()

const avatarUrl = `${import.meta.env.BASE_URL}favicon.svg`

let nextId = 0
const messages = ref<Message[]>([
  { id: nextId++, role: 'assistant', text: t('chat.greeting'), local: true },
])
const suggestions = computed(() => (tm('chat.suggestions') as string[]).map((s) => rt(s)))

/** La página usa este valor para desactivar lo que queda detrás del chat */
const open = defineModel<boolean>('open', { default: false })
const draft = ref('')
const typing = ref(false)
const usage = ref<Usage | null>(null)
const input = ref<HTMLInputElement>()
const log = ref<HTMLElement>()
let pending: AbortController | undefined

/** Se ha gastado el cupo de hoy del visitante o el del chat entero */
const limitReached = computed(() => {
  const u = usage.value
  return !!u && (u.user.used >= u.user.limit || u.global.used >= u.global.limit)
})

/** Hora local a la que se reinician los contadores (medianoche del Pacífico) */
const resetTime = computed(() =>
  usage.value
    ? new Date(usage.value.resetsAt).toLocaleTimeString('es-ES', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : '',
)

// Al llegar la hora del reinicio, el límite deja de valer aunque el chat siga abierto
let resetTimer: ReturnType<typeof setTimeout> | undefined
watch(usage, (value) => {
  clearTimeout(resetTimer)
  if (!value || !limitReached.value) return
  const wait = Date.parse(value.resetsAt) - Date.now()
  resetTimer = setTimeout(expireLimit, Math.max(0, wait) + 1000)
})

function expireLimit() {
  usage.value = null
  loadUsage()
}

async function scrollToEnd() {
  await nextTick()
  log.value?.scrollTo({ top: log.value.scrollHeight })
}

/** Pide al Worker cuántas preguntas lleva el visitante y el chat hoy */
async function loadUsage() {
  if (!CHAT_URL) return
  try {
    const response = await fetch(`${CHAT_URL}/usage`)
    const data = (await response.json()) as ChatResponse
    if (data.usage) usage.value = data.usage
  } catch (error) {
    console.warn('No se ha podido leer el uso del chat:', error)
  }
}

function openChat() {
  if (open.value) return
  open.value = true
  loadUsage()
  scrollToEnd()
}

function closeChat() {
  open.value = false
  // El foco vuelve a la barra; en el móvil no, porque abriría el teclado
  if (!isMobile.value) input.value?.focus()
}

/** Mensaje para el visitante cuando se ha llegado a un límite */
function limitMessage(error: ChatResponse['error']): string {
  if (error === 'user_limit') {
    return t('chat.errors.userLimit', {
      limit: usage.value?.user.limit ?? '',
      time: resetTime.value,
    })
  }
  if (error === 'global_limit') return t('chat.errors.globalLimit', { time: resetTime.value })
  return t('chat.errors.rateLimit')
}

/** Pide la respuesta al Worker con la conversación (sin los avisos locales) */
async function ask(): Promise<Omit<Message, 'id'>> {
  if (!CHAT_URL) throw new Error('Falta VITE_CHAT_URL')

  pending = new AbortController()
  const timer = setTimeout(() => pending?.abort(), TIMEOUT_MS)
  try {
    const response = await fetch(CHAT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: messages.value
          .filter((message) => !message.local)
          .map(({ role, text }) => ({ role, text })),
      }),
      signal: pending.signal,
    })
    const data = (await response.json().catch(() => ({}))) as ChatResponse
    if (data.usage) usage.value = data.usage
    if (response.status === 429) {
      const retry = data.error === 'rate_limit'
      return { role: 'assistant', text: limitMessage(data.error), local: true, retry }
    }
    if (!response.ok || !data.reply) throw new Error(`HTTP ${response.status}`)
    return { role: 'assistant', text: data.reply }
  } finally {
    clearTimeout(timer)
  }
}

async function send(text = draft.value) {
  const question = text.trim()
  openChat()
  input.value?.focus()
  if (!question || typing.value) return

  // Con el equipo suspendido el temporizador del reinicio puede ir con retraso
  if (limitReached.value && Date.now() >= Date.parse(usage.value!.resetsAt)) usage.value = null

  // Con el cupo gastado no hace falta preguntar al Worker
  if (limitReached.value) {
    const reason =
      usage.value!.global.used >= usage.value!.global.limit ? 'global_limit' : 'user_limit'
    messages.value.push({
      id: nextId++,
      role: 'assistant',
      text: limitMessage(reason),
      local: true,
    })
    draft.value = ''
    scrollToEnd()
    return
  }

  messages.value.push({ id: nextId++, role: 'user', text: question })
  draft.value = ''
  await answer()
}

/** Quita el aviso de error y vuelve a pedir la respuesta a la última pregunta */
function retry() {
  if (typing.value) return
  messages.value.pop()
  input.value?.focus()
  answer()
}

/** Pide la respuesta a lo último que se ha preguntado y la añade a la conversación */
async function answer() {
  typing.value = true
  scrollToEnd()

  let reply: Message
  try {
    reply = { id: nextId++, ...(await ask()) }
  } catch (error) {
    console.warn('Chat sin respuesta:', error)
    reply = {
      id: nextId++,
      role: 'assistant',
      text: t('chat.errors.unavailable'),
      local: true,
      retry: true,
    }
  }
  typing.value = false
  messages.value.push(reply)
  scrollToEnd()
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && open.value) closeChat()
}

// En el móvil, en vertical o girado, el chat abierto ocupa la pantalla entera, como una conversación
// de WhatsApp, y se ajusta al hueco que deja el teclado (visualViewport): cabecera arriba, barra de
// escribir abajo.
const mobileQuery = window.matchMedia('(max-width: 639px), (max-height: 480px)')
const isMobile = ref(mobileQuery.matches)
const fullscreen = computed(() => open.value && isMobile.value)
const viewport = ref<{ top: number; height: number } | null>(null)

const fullscreenStyle = computed(() =>
  fullscreen.value && viewport.value
    ? { top: `${viewport.value.top}px`, height: `${viewport.value.height}px`, bottom: 'auto' }
    : undefined,
)

function updateViewport() {
  const vv = window.visualViewport
  if (!vv) return
  viewport.value = { top: vv.offsetTop, height: vv.height }
  if (fullscreen.value) scrollToEnd()
}

function onMobileChange(event: MediaQueryListEvent) {
  isMobile.value = event.matches
}

// Con el chat a pantalla completa, la página de detrás no se desplaza y el botón «atrás» del
// móvil cierra el chat en vez de salir de la web
watch(fullscreen, (value) => {
  document.documentElement.style.overflow = value ? 'hidden' : ''
  if (!value) return
  updateViewport()
  if (!history.state?.chat) history.pushState({ chat: true }, '')
})

// La entrada del historial se quita al cerrar el chat, no al salir de pantalla completa: si no,
// girar el móvil lo cerraría
watch(open, (value) => {
  if (!value && history.state?.chat) history.back()
})

function onPopState() {
  if (open.value) open.value = false
}

onMounted(() => {
  document.addEventListener('keydown', onKeydown)
  mobileQuery.addEventListener('change', onMobileChange)
  window.visualViewport?.addEventListener('resize', updateViewport)
  window.visualViewport?.addEventListener('scroll', updateViewport)
  window.addEventListener('popstate', onPopState)
  // Se ha recargado la página con el chat abierto: sobra su entrada en el historial
  if (history.state?.chat) history.back()
})
onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKeydown)
  mobileQuery.removeEventListener('change', onMobileChange)
  window.visualViewport?.removeEventListener('resize', updateViewport)
  window.visualViewport?.removeEventListener('scroll', updateViewport)
  window.removeEventListener('popstate', onPopState)
  document.documentElement.style.overflow = ''
  clearTimeout(resetTimer)
  pending?.abort()
})
</script>

<template>
  <!-- Fondo que oscurece la página con el chat abierto; al pulsarlo se cierra -->
  <Transition
    enter-active-class="transition duration-200 motion-reduce:transition-none"
    enter-from-class="opacity-0"
    leave-active-class="transition duration-150 motion-reduce:transition-none"
    leave-to-class="opacity-0"
  >
    <div
      v-if="open && !fullscreen"
      class="fixed inset-0 z-50 bg-gray-900/40 backdrop-blur-[2px]"
      aria-hidden="true"
      @click="closeChat"
    />
  </Transition>

  <!-- Móvil con el chat abierto: pantalla completa (ver fullscreenStyle) -->
  <div
    class="fixed inset-x-0 bottom-0 z-50"
    :class="
      fullscreen
        ? 'top-0 flex flex-col bg-white dark:bg-gray-800'
        : 'pointer-events-none px-4 pb-4 sm:pb-6'
    "
    :style="fullscreenStyle"
  >
    <div
      class="pointer-events-auto mx-auto w-full max-w-2xl"
      :class="{ 'flex min-h-0 flex-1 flex-col': fullscreen }"
      :role="open ? 'dialog' : 'complementary'"
      :aria-modal="open || undefined"
      :aria-label="t('chat.title')"
    >
      <Transition
        enter-active-class="transition duration-200 ease-out motion-reduce:transition-none"
        enter-from-class="translate-y-4 opacity-0"
        leave-active-class="transition duration-150 ease-in motion-reduce:transition-none"
        leave-to-class="translate-y-4 opacity-0"
      >
        <div
          v-if="open"
          id="chat-panel"
          class="flex flex-col overflow-hidden bg-white dark:bg-gray-800"
          :class="
            fullscreen
              ? 'min-h-0 flex-1'
              : 'mb-3 max-h-[min(36rem,calc(100svh-9rem))] rounded-2xl border border-gray-200 shadow-2xl dark:border-gray-700'
          "
        >
          <header
            class="flex items-center gap-3 border-b border-gray-200 px-4 py-3 sm:px-5 dark:border-gray-700"
            :class="{ 'pt-[max(0.75rem,env(safe-area-inset-top))]': fullscreen }"
          >
            <img :src="avatarUrl" alt="" class="size-9 shrink-0 rounded-lg sm:size-10" />
            <div class="min-w-0 flex-1">
              <h2
                class="m-0 w-fit font-title text-2xl leading-tight font-semibold"
                :class="gradientText"
              >
                {{ t('chat.title') }}
              </h2>
              <p
                class="m-0 flex min-w-0 items-center gap-1.5 text-xs text-gray-600 dark:text-gray-400"
              >
                <span class="size-2 shrink-0 rounded-full bg-emerald-500" aria-hidden="true" />
                <span class="truncate">{{ t('chat.subtitle') }}</span>
              </p>
            </div>
            <button
              type="button"
              :class="iconButton"
              :aria-label="t('chat.close')"
              @click="closeChat"
            >
              <IconClose />
            </button>
          </header>

          <div
            ref="log"
            class="flex flex-1 flex-col overflow-y-auto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-600"
            role="log"
            aria-live="polite"
            :aria-label="t('chat.log')"
            tabindex="0"
          >
            <ol class="m-0 mt-auto flex list-none flex-col gap-4 px-5 py-4">
              <li
                v-for="(message, index) in messages"
                :key="message.id"
                class="flex items-end gap-2"
                :class="message.role === 'user' ? 'justify-end' : 'justify-start'"
              >
                <img
                  v-if="message.role === 'assistant'"
                  :src="avatarUrl"
                  alt=""
                  class="size-7 shrink-0 rounded-md"
                />
                <p
                  class="m-0 max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed wrap-anywhere whitespace-pre-line"
                  :class="
                    message.role === 'user'
                      ? 'rounded-br-sm bg-blue-600 text-white'
                      : 'rounded-bl-sm bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-white'
                  "
                >
                  <span class="sr-only">
                    {{ message.role === 'user' ? t('chat.you') : t('chat.assistantName') }}:
                  </span>
                  <template v-if="message.role === 'user'">{{ message.text }}</template>
                  <template v-for="(part, i) in linkify(message.text)" v-else :key="i">
                    <a
                      v-if="part.href"
                      :href="part.href"
                      :target="part.href.startsWith('https:') ? '_blank' : undefined"
                      rel="noopener noreferrer"
                      class="rounded-sm text-blue-600 underline underline-offset-2 transition hover:text-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:text-blue-400"
                      >{{ part.text }}</a><template v-else>{{ part.text }}</template>
                  </template>
                  <button
                    v-if="message.retry && index === messages.length - 1"
                    type="button"
                    class="mt-1 block min-h-6 cursor-pointer rounded-sm border-0 bg-transparent p-0 font-text text-sm font-bold text-blue-600 transition hover:text-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:text-blue-400"
                    @click="retry"
                  >
                    {{ t('chat.retry') }}
                  </button>
                </p>
              </li>

              <li v-if="typing" class="flex items-end gap-2">
                <img :src="avatarUrl" alt="" class="size-7 shrink-0 rounded-md" />
                <p
                  class="m-0 flex gap-1 rounded-2xl rounded-bl-sm bg-gray-100 px-4 py-3.5 dark:bg-gray-900"
                >
                  <span class="sr-only">{{ t('chat.typing') }}</span>
                  <span
                    v-for="dot in 3"
                    :key="dot"
                    class="size-1.5 animate-bounce rounded-full bg-gray-400 motion-reduce:animate-none"
                    :style="{ animationDelay: `${(dot - 1) * 150}ms` }"
                    aria-hidden="true"
                  />
                </p>
              </li>
            </ol>
          </div>

          <!-- Con el móvil girado se ocultan las sugerencias y el uso, para dejar sitio a los mensajes -->
          <ul
            class="m-0 flex list-none gap-2 overflow-x-auto px-5 pb-4 [scrollbar-width:none] sm:flex-wrap [@media(max-height:480px)]:hidden"
            :aria-label="t('chat.suggestionsLabel')"
          >
            <li v-for="suggestion in suggestions" :key="suggestion" class="shrink-0">
              <button
                type="button"
                class="cursor-pointer rounded-full whitespace-nowrap border border-gray-300 bg-transparent px-3 py-1.5 font-text text-xs text-gray-800 transition hover:border-blue-500 hover:text-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-default disabled:opacity-50 dark:border-gray-600 dark:text-white dark:hover:border-blue-500 dark:hover:text-blue-500"
                :disabled="typing"
                @click="send(suggestion)"
              >
                {{ suggestion }}
              </button>
            </li>
          </ul>

          <!-- Uso de hoy: preguntas de este visitante y del chat entero -->
          <p
            v-if="usage"
            class="m-0 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-gray-200 px-5 py-2 text-xs text-gray-600 tabular-nums dark:border-gray-700 dark:text-gray-400 [@media(max-height:480px)]:hidden"
          >
            <span
              :class="{
                'font-bold text-coral-700 dark:text-coral-500': usage.user.used >= usage.user.limit,
              }"
            >
              {{ t('chat.usage.user', { used: usage.user.used, limit: usage.user.limit }) }}
            </span>
            <span
              :class="{
                'font-bold text-coral-700 dark:text-coral-500':
                  usage.global.used >= usage.global.limit,
              }"
            >
              {{ t('chat.usage.global', { used: usage.global.used, limit: usage.global.limit }) }}
            </span>
          </p>

          <!-- Aviso de privacidad: lo importante a la vista y el resto al desplegarlo -->
          <details
            class="border-t border-gray-200 px-5 py-2 text-xs text-gray-600 dark:border-gray-700 dark:text-gray-400"
          >
            <summary
              class="min-h-6 cursor-pointer content-center rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              {{ t('chat.privacy.summary') }}
            </summary>
            <p class="m-0 pt-1 leading-relaxed">{{ t('chat.privacy.text') }}</p>
          </details>
        </div>
      </Transition>

      <form
        class="group relative"
        :class="{
          'border-t border-gray-200 px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] dark:border-gray-700':
            fullscreen,
        }"
        @submit.prevent="send()"
      >
        <!-- Halo con el degradado azul del DS, más intenso al escribir (no en pantalla completa) -->
        <div
          v-if="!fullscreen"
          class="absolute -inset-1 rounded-full bg-radial-blue opacity-30 blur-lg transition group-focus-within:opacity-60"
          aria-hidden="true"
        />
        <div
          class="relative flex items-center gap-2 rounded-full border border-gray-200 bg-white/90 pr-2 backdrop-blur-md transition focus-within:border-blue-500 dark:border-gray-700 dark:bg-gray-800/90 dark:focus-within:border-blue-500"
          :class="fullscreen ? 'py-1 pl-5' : 'py-2 pl-6 shadow-lg'"
        >
          <label for="chat-input" class="sr-only">{{ t('chat.inputLabel') }}</label>
          <input
            id="chat-input"
            ref="input"
            v-model="draft"
            type="text"
            autocomplete="off"
            :maxlength="MAX_LENGTH"
            enterkeyhint="send"
            class="h-11 min-w-0 flex-1 border-0 bg-transparent font-text text-base text-gray-800 outline-none placeholder:text-gray-500 dark:text-white dark:placeholder:text-gray-400"
            :placeholder="
              limitReached ? t('chat.placeholderLimit', { time: resetTime }) : t('chat.placeholder')
            "
            aria-haspopup="dialog"
            @click="openChat"
            @input="openChat"
          />
          <button
            type="submit"
            class="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-blue-600 text-white transition hover:bg-blue-700 hover:-translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 motion-reduce:hover:translate-y-0"
            :aria-label="t('chat.send')"
          >
            <IconSend />
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
