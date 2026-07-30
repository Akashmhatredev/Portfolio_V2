import { ref, onMounted, onBeforeUnmount } from 'vue'

// Reactive prefers-reduced-motion flag, shared app-wide.
export function useReducedMotion() {
  const reduced = ref(false)
  let mql

  const update = () => {
    reduced.value = mql ? mql.matches : false
  }

  onMounted(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    mql = window.matchMedia('(prefers-reduced-motion: reduce)')
    update()
    mql.addEventListener?.('change', update)
  })

  onBeforeUnmount(() => {
    mql?.removeEventListener?.('change', update)
  })

  return { reduced }
}
