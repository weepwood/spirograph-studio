<script setup lang="ts">
const props = defineProps<{
  label: string
  symbol?: string
  unit?: string
  min: number
  max: number
  value: number
  step?: number
}>()
const emit = defineEmits<{ change: [number] }>()
function number(e: Event) {
  const input = e.target as HTMLInputElement
  if (input.value && Number.isFinite(input.valueAsNumber)) {
    const v = Math.min(
      props.max,
      Math.max(
        props.min,
        Math.round(input.valueAsNumber / (props.step || 1)) * (props.step || 1),
      ),
    )
    emit('change', +v.toFixed(3))
    input.value = String(+v.toFixed(3))
  } else input.value = String(props.value)
}
</script>
<template>
  <div class="knob">
    <div>
      <label :for="label"
        >{{ label }} <i>{{ symbol }}</i></label
      ><span
        ><input
          :aria-label="label + '数值'"
          type="number"
          :min="min"
          :max="max"
          :step="step || 1"
          :value="value"
          @change="number"
          @keydown.enter="($event.target as HTMLInputElement).blur()"
        />{{ unit }}</span
      >
    </div>
    <input
      :id="label"
      type="range"
      :min="min"
      :max="max"
      :step="step || 1"
      :value="value"
      :style="{ '--fill': ((value - min) * 100) / (max - min) + '%' }"
      @input="emit('change', ($event.target as HTMLInputElement).valueAsNumber)"
    />
  </div>
</template>
