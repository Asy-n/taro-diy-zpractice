<template>
  <view :class="[style.VirtualContainer]">
    <text>Virtual</text>

    <scroll-view :class="[style.scrollView]" :scroll-y="true" :style="{ height: scrollHeight + 'px' }"
      @scroll="onScroll">
      <view :style="{ height: itemHight * startIndex + 'px' }"></view>

      <view v-for="item in vituralList" :key="item" :class="[style.VitualItem]">
        项目{{ item }}
      </view>
      <view :style="{ height: itemHight * endIndex + 'px' }"></view>
    </scroll-view>
  </view>

</template>
<script setup>
import style from './Virtual.module.scss'
import Taro from '@tarojs/taro'

import { ref } from 'vue'
const allList = ref([]);
const vituralList = ref([])
const scrollHeight = ref(800)
const itemNum = ref(10)
const itemHight = ref(50)
const startIndex = ref(0)
const endIndex = ref(10)

const changeVhtoPx = (vh) => {
  const systemInfo = Taro.getSystemInfoSync()
  const vhToPx = systemInfo.screenHeight * (vh / 100)
  return vhToPx
}
const changeRpxToPx = (rpx) => {
  const systemInfo = Taro.getSystemInfoSync()
  const rpxToPx = systemInfo.screenWidth * (rpx / 750)
  return rpxToPx
}
const BufferItemNum = 8
const init = () => {
  allList.value = [...Array(1000).keys()]
  scrollHeight.value = changeVhtoPx(80)
  itemNum.value = Math.ceil(scrollHeight.value / itemHight.value) + BufferItemNum
  endIndex.value = itemNum.value
  needUpdateDistance.value = itemHight.value
  vituralList.value = allList.value.slice(startIndex.value, endIndex.value)
}
const lastUpdateScrollTop = ref(0)
const needUpdateDistance = ref(200)
const onScroll = (e) => {
  const scrollTop = e.detail.scrollTop
  if (Math.abs(scrollTop - lastUpdateScrollTop.value) < needUpdateDistance.value) {
    return
  }
  lastUpdateScrollTop.value = scrollTop
  updateShowItems()
}
// 虚拟列表实践测试
const updateShowItems = () => {
  const newStartIndex = Math.floor(lastUpdateScrollTop.value / itemHight.value)
  const newEndIndex = newStartIndex + itemNum.value
  console.log('newStartIndex', newStartIndex)
  if (newStartIndex === startIndex.value && newEndIndex === endIndex.value) {
    return
  }
  vituralList.value = allList.value.slice(newStartIndex, newEndIndex)
  startIndex.value = newStartIndex
  endIndex.value = newEndIndex
}
init()
</script>