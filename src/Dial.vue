<script setup lang="ts">
withDefaults(
  defineProps<{
    label: string
    value: number
    min?: number
    max?: number
    unit?: string
  }>(),
  { min: 0, max: 100, unit: '%' },
)
defineEmits<{ input: [v: number] }>()
</script>
<template>
  <label class="dial"
    ><span>{{ label }}</span
    ><output>{{ value }}{{ unit }}</output>
    <input
      type="range"
      :aria-label="label"
      :min="min"
      :max="max"
      :value="value"
      @input="$emit('input', ($event.target as HTMLInputElement).valueAsNumber)"
      :style="{ '--done': (100 * (value - min)) / (max - min) + '%' }"
    />
  </label>
</template>
