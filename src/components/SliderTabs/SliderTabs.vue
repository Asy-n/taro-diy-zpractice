<template>
  <view class="muti-tab-0730">
    <view
      class="base-tab"
      v-for="(item, index) in tabs"
      :key="index"
      @click="changeTab(index, item)"
    >
      <!-- 上层 -->
      <view class="base-tab-inner upper-layer" :class="getUpperClass(index)">
        <slot name="tab" :tab="item" :index="index">
          {{ item }}
        </slot>
      </view>

      <!-- 底层 -->
      <view class="base-tab-inner bottom-layer" :class="getBottomClass(index)">
        <slot name="tab" :tab="item" :index="index">
          {{ item }}
        </slot>
      </view>
    </view>
  </view>
</template>
<script lang="ts" setup>
import { computed } from 'vue'

// Props 类型定义
const props = defineProps<{
  tabs: any[]
  modelValue: number
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: number): void
  (e: 'change', index: number): void
}>()

const changeTab = (index: number, item: any): void => {
  emit('update:modelValue', index)
  emit('change', item)
}

// 上层 class 判断
const getUpperClass = (index: number): string[] => {
  const classes: string[] = ['upper-layer']
  const active: boolean = props.modelValue === index
  const total: number = props.tabs.length

  if (active) {
    classes.push('activeColor')
    if (total === 2) {
      classes.push(index === 0 ? 'right-top' : 'left-top')
    } else {
      if (index === 0) {
        classes.push('right-top')
      } else if (index === total - 1) {
        classes.push('left-top')
      } else {
        classes.push('middle-top')
      }
    }
  } else {
    if (index === props.modelValue - 1) {
      classes.push('right-bottom')
    } else if (index === props.modelValue + 1) {
      classes.push('left-bottom')
    }
  }

  return classes
}

// 底层 class 判断
const getBottomClass = (index: number): string[] => {
  const classes: string[] = ['bottom-layer']
  const active: boolean = props.modelValue === index

  if (!active) {
    classes.push('activeColor')
  }

  return classes
}
</script>

<style lang="scss">
.muti-tab-0730 {
  display: flex;
  align-items: center;
  height: var(--muti-tab-height, 70rpx);
  font-size: 30rpx;
  --muti-tab-active-color: #fff0eb;
  --muti-tab-inactive-color: #ffffff;
  --muti-tab-border-radius: 40rpx;
  overflow: hidden;
  z-index: 0;
  position: relative;

  .base-tab {
    flex: 1;
    position: relative;
    text-align: center;
    height: 100%;

    .base-tab-inner {
      position: absolute;
      width: 100%;
      height: 100%;
      line-height: var(--muti-tab-height, 80rpx);
      background-color: var(--muti-tab-inactive-color);
      z-index: 1;
      transition: all 0.3s ease;
    }

    .upper-layer {
      z-index: 2;
    }

    .bottom-layer {
      z-index: 1;
    }

    .activeColor {
      background: var(--muti-tab-active-color);
    }

    .left-top {
      border-top-left-radius: var(--muti-tab-border-radius);
    }

    .right-top {
      border-top-right-radius: var(--muti-tab-border-radius);
    }

    .middle-top {
      border-top-left-radius: var(--muti-tab-border-radius);
      border-top-right-radius: var(--muti-tab-border-radius);
    }

    .left-bottom {
      border-bottom-left-radius: var(--muti-tab-border-radius);
    }

    .right-bottom {
      border-bottom-right-radius: var(--muti-tab-border-radius);
    }
  }
}
</style>
